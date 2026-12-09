import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ElitePrompt } from "@/components/ElitePrompt";
import { FoundingFeatureOffer } from "@/components/FoundingFeatureOffer";
import { WeddingVendorPerks } from "@/components/WeddingVendorPerks";
import { MorningEmailSignup } from "@/components/MorningEmailSignup";
import { VdoEbookOffer } from "@/components/VdoEbookOffer";
import { Card, LinkButton } from "@/components/ui";
import { WEDDING_SLUG } from "@/lib/wedding";
import { weddingLaunchSpotsLeft } from "@/lib/weddingLaunch";
import { FOUNDING_FEATURE_DAYS, foundingFeatureActive } from "@/lib/founding";
import { offerInterest } from "@/lib/offerInterests";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Member perks" };

export default async function DashboardPerksPage({
  searchParams,
}: {
  searchParams: { wedding?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/perks");

  const business = await db.business.findUnique({
    where: { ownerId: user.id },
    select: { slug: true, categorySlug: true, verifiedProvider: true },
  });
  const weddingVendor = business?.categorySlug === WEDDING_SLUG;
  const [weddingSpots, weddingReferrals] = weddingVendor
    ? await Promise.all([
        weddingLaunchSpotsLeft(),
        db.referral.count({
          where: {
            referrerId: user.id,
            status: "APPROVED",
            user: { business: { categorySlug: WEDDING_SLUG } },
          },
        }),
      ])
    : [0, 0];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">🎉 Member perks</h1>
        <p className="text-sm text-slate-600">
          Member benefits, free ebooks and the morning briefing.
        </p>
      </div>

      {user.foundingNumber !== null ? (
        <FoundingFeatureOffer
          days={FOUNDING_FEATURE_DAYS}
          activeUntil={
            foundingFeatureActive(user) && user.foundingFeatureUntil
              ? user.foundingFeatureUntil.toDateString()
              : null
          }
        />
      ) : null}

      {weddingVendor && business ? (
        <WeddingVendorPerks
          launchUntil={
            user.weddingLaunchAt && user.planExpiresAt
              ? user.planExpiresAt.toDateString()
              : null
          }
          spotsLeft={weddingSpots}
          referralLink={user.username ? `${siteUrl()}/ref/${user.username}` : null}
          referredVendors={weddingReferrals}
          verified={business.verifiedProvider}
          slug={business.slug}
          notice={searchParams.wedding}
        />
      ) : null}

      {user.morningEmailAt ? null : <MorningEmailSignup />}

      <VdoEbookOffer userId={user.id} />

      {user.offerInterests.length ? (
        <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
          🎁 Your member benefits are set for{" "}
          <strong>
            {user.offerInterests
              .map((id) => offerInterest(id)?.label)
              .filter(Boolean)
              .join(" · ")}
          </strong>
          .{" "}
          <Link href="/dashboard/offers" className="font-semibold underline">
            See my benefits
          </Link>
        </p>
      ) : (
        <Card className="border-indigo-200 bg-indigo-50">
          <h2 className="text-lg font-bold text-indigo-900">
            🎁 Unlock your GoDesi member benefits
          </h2>
          <p className="mt-1 text-sm text-indigo-900/80">
            Member coupons, local business discounts, event deals and shopping
            offers — pick what you&apos;d like to save on, from buying a home
            and saving tax to flights to India. Nobody contacts you unless you
            say so.
          </p>
          <div className="mt-3">
            <LinkButton href="/dashboard/offers">See my benefits</LinkButton>
          </div>
        </Card>
      )}

      <ElitePrompt userId={user.id} answered={user.elitePrompt} />
    </div>
  );
}
