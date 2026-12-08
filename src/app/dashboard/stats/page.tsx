import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { EarnStrip } from "@/components/EarnStrip";
import { pointValues, wallet } from "@/lib/rewardsQueries";
import {
  PageStatsCard,
  businessPageStats,
  profilePageStats,
} from "@/components/PageStatsCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Page stats" };

export default async function DashboardStatsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/stats");

  const business = await db.business.findUnique({
    where: { ownerId: user.id },
    select: { id: true, slug: true },
  });
  const [pageStats, profileStats, balance, pointTable] = await Promise.all([
    business ? businessPageStats(business.id) : null,
    user.username ? profilePageStats(user.id) : null,
    wallet(user.id),
    pointValues(),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">📊 Page stats</h1>
        <p className="text-sm text-slate-600">
          Last 30 days of visits to your pages, and your {balance.balance}{" "}
          GoDesi reward points.
        </p>
      </div>

      {business && pageStats ? (
        <PageStatsCard stats={pageStats} href={`/business/${business.slug}`} />
      ) : null}

      {user.username && profileStats ? (
        <PageStatsCard
          stats={profileStats}
          href={`/${user.username}`}
          title="📊 Your personal profile stats"
          personal
        />
      ) : null}

      {!pageStats && !profileStats ? (
        <p className="rounded-xl bg-indigo-50 p-4 text-sm text-indigo-900">
          Stats appear once you have a business card or a personal profile
          name.
        </p>
      ) : null}

      <EarnStrip
        user={user}
        balance={balance.balance}
        signupPoints={pointTable.REFERRAL_SIGNUP}
        profilePoints={pointTable.PROFILE_CREATED}
      />
    </div>
  );
}
