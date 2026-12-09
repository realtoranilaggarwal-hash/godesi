import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/format";
import { coins, UNLOCK_LEAD_POINTS } from "@/lib/rewards";
import {
  lockedPromoCoins,
  pointValues,
  referralStats,
  wallet,
} from "@/lib/rewardsQueries";
import { hasUsedPromoCode } from "@/lib/promoCodes";
import { PromoCodeRedeemForm } from "@/components/forms/PromoCodeRedeemForm";
import { ContributionScore } from "@/components/ContributionScore";
import { effectivePlan } from "@/lib/plans";
import { Badge, Card } from "@/components/ui";
import { ShareButtons } from "@/components/ShareButtons";
import { RedeemPanel } from "@/components/forms/RedeemPanel";
import { InviteFriends } from "@/components/forms/InviteFriends";
import { DashboardTabs } from "@/components/DashboardTabs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Referrals & rewards" };

export default async function RewardsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/rewards");
  if (!user.username) redirect("/dashboard/me?needsUsername=1");

  const [
    balance,
    stats,
    points,
    entries,
    redemptions,
    invites,
    invitesJoined,
    locked,
    usedPromo,
  ] = await Promise.all([
    wallet(user.id),
    referralStats(user.id),
    pointValues(),
    db.pointsEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    db.redemption.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    db.invite.count({ where: { inviterId: user.id } }),
    db.invite.count({
      where: { inviterId: user.id, joinedUserId: { not: null } },
    }),
    lockedPromoCoins(user.id),
    hasUsedPromoCode(user.id),
  ]);

  const link = `${siteUrl()}/ref/${user.username}`;
  const earningRows: [string, number][] = [
    ["A friend signs up with your link", points.REFERRAL_SIGNUP],
    ["Your referral completes their profile", points.REFERRAL_PROFILE],
    ["Your referral upgrades to a paid plan", points.REFERRAL_UPGRADE],
    ["Your referral posts a listing or event", points.REFERRAL_LISTING],
    [
      "Tier 2: a friend of your friend joins or earns (half your friend's bonus)",
      Math.floor(points.REFERRAL_SIGNUP / 2),
    ],
    ["You complete your business profile", points.PROFILE_CREATED],
    ["You post a listing or an event", points.LISTING_POSTED],
    ["You review a business", points.REVIEW_POSTED],
  ];

  return (
    <div className="flex gap-6">
      <div className="min-w-0 flex-1 space-y-5">
        <DashboardTabs />
        <div>
          <h1 className="text-2xl font-bold">Referrals & rewards 🎁</h1>
          <p className="text-sm text-slate-600">
            Invite desi businesses to Godesi and spend your GoDesi Coins on ads,
            featured listings, membership or unlocking a requirement&apos;s
            contact details.{" "}
            <Link href="/leaderboard" className="font-semibold underline">
              See the top contributors →
            </Link>{" "}
            <Link href="/scratch" className="font-semibold underline">
              🎟️ Scratch &amp; win with your coins →
            </Link>
          </p>
          <div className="mt-3 max-w-sm">
            <ContributionScore
              earned={balance.earned}
              plan={effectivePlan(user)}
            />
          </div>
        </div>

        <Card className="space-y-3 bg-gradient-to-r from-orange-50 via-rose-50 to-fuchsia-50">
          <p className="text-sm font-semibold text-slate-700">
            Your referral link
          </p>
          <p className="break-all rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-indigo-700">
            {link}
          </p>
          <ShareButtons url={link} title="Join me on Godesi" />
          <p className="text-xs text-slate-500">
            Share it on WhatsApp — you earn GoDesi Coins the moment someone
            signs up, and again when they upgrade. Two-tier: when people they
            invite join, you get half of what they earn.
            Friends can also type your username, {user.username}, in the
            &ldquo;Referred by&rdquo; box when they sign up.
          </p>
        </Card>

        <Card id="invite" className="space-y-3">
          <div>
            <h2 className="font-bold">Invite your friends by email</h2>
            <p className="text-sm text-slate-600">
              Type the addresses of friends who would want their own
              godesi.com/name. We send one plain email each with your link, and
              nothing more — we never read your contacts and never email an
              address twice.
              {invites
                ? ` You have invited ${invites} so far; ${invitesJoined} joined.`
                : ""}
            </p>
          </div>
          <InviteFriends signupPoints={points.REFERRAL_SIGNUP} />
        </Card>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {[
            ["Coins earned", balance.earned, "bg-emerald-50 text-emerald-700"],
            ["Coins used", balance.used, "bg-amber-50 text-amber-800"],
            ["Coin balance", balance.balance, "bg-indigo-50 text-indigo-700"],
            ["Referrals", stats.referrals, "bg-sky-50 text-sky-700"],
            [
              "Conversion",
              `${stats.conversionRate}%`,
              "bg-fuchsia-50 text-fuchsia-700",
            ],
            ["Under review", stats.pending, "bg-slate-100 text-slate-700"],
          ].map(([label, value, tone]) => (
            <div key={String(label)} className={`rounded-2xl p-4 ${tone}`}>
              <p className="text-2xl font-black">{value}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                {label}
              </p>
            </div>
          ))}
        </div>

        {locked ? (
          <Card className="border-amber-200 bg-amber-50 text-sm text-amber-900">
            🔒 {coins(locked)} from your promo code unlock when your profile is
            complete.{" "}
            <Link href="/start" className="font-semibold underline">
              Finish my profile →
            </Link>
          </Card>
        ) : null}

        {usedPromo ? null : (
          <Card className="space-y-2">
            <h2 className="font-bold">🎬 Have a promo code?</h2>
            <p className="text-sm text-slate-600">
              Heard a code in a GoDesi video? Enter it for bonus GoDesi Coins.
              Each member can use one code.
            </p>
            <PromoCodeRedeemForm />
          </Card>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="mb-2 font-bold">How to earn</h2>
            <ul className="space-y-2 text-sm">
              {earningRows.map(([label, value]) => (
                <li
                  key={label}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="text-slate-700">{label}</span>
                  <Badge tone="green">+{value}</Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="mb-2 font-bold">Spend your GoDesi Coins</h2>
            <RedeemPanel balance={Math.max(0, balance.balance - locked)} />
            <p className="mt-3 text-xs text-slate-500">
              You can also spend {UNLOCK_LEAD_POINTS} coins on any requirement
              to unlock the contact details, straight from the{" "}
              <Link href="/leads" className="font-semibold underline">
                requirements board
              </Link>
              . Every $1 you spend with Godesi earns 1 coin back. GoDesi Coins
              are promotional credit only: they have no cash value and
              can&apos;t be withdrawn.
            </p>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="mb-2 font-bold">Activity</h2>
            {entries.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="text-slate-600">
                      {entry.note ??
                        entry.reason.replaceAll("_", " ").toLowerCase()}
                      <span className="block text-xs text-slate-400">
                        {entry.createdAt.toLocaleDateString("en-IN")}
                      </span>
                    </span>
                    <span
                      className={`font-bold ${entry.points > 0 ? "text-emerald-700" : "text-rose-600"}`}
                    >
                      {entry.points > 0 ? "+" : ""}
                      {entry.points}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">
                No coins yet — share your link or{" "}
                <Link
                  href="/dashboard/profile"
                  className="font-semibold text-indigo-600"
                >
                  finish your profile
                </Link>{" "}
                for {coins(points.PROFILE_CREATED)}.
              </p>
            )}
          </Card>

          <Card>
            <h2 className="mb-2 font-bold">Redemptions</h2>
            {redemptions.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {redemptions.map((redemption) => (
                  <li
                    key={redemption.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="text-slate-700">{redemption.reward}</span>
                    <Badge
                      tone={
                        redemption.status === "FULFILLED" ? "green" : "amber"
                      }
                    >
                      {redemption.status.toLowerCase()}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Nothing redeemed yet.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
