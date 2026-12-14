import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Alert, Badge, Card } from "@/components/ui";
import {
  refreshConnectStatusAction,
  startConnectOnboardingAction,
} from "@/app/actions/connect";
import { ORDER_LABEL, ORDER_TONE, usd } from "@/lib/gigs";
import { canReceiveDirectPayouts } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gig payouts" };

const ERRORS: Record<string, string> = {
  stripe_unavailable:
    "Card payments are not configured yet — please try again later.",
  not_connected: "Connect your Stripe account first.",
};

export default async function GigPayoutsPage({
  searchParams,
}: {
  searchParams: { connected?: string; refresh?: string; error?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/gig-payouts");

  const [sales, gigCount, earnedAgg, owedAgg, pendingAgg] = await Promise.all([
    db.gigOrder.findMany({
      where: { sellerId: user.id, status: { not: "PENDING" } },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        gig: { select: { title: true } },
        buyer: { select: { name: true } },
      },
    }),
    db.gig.count({
      where: { sellerId: user.id, status: { not: "REMOVED" } },
    }),
    db.gigOrder.aggregate({
      where: { sellerId: user.id, status: "RELEASED" },
      _sum: { sellerMinor: true },
    }),
    db.gigOrder.aggregate({
      where: { sellerId: user.id, status: "RELEASED", stripeTransferId: null },
      _sum: { sellerMinor: true },
    }),
    db.gigOrder.aggregate({
      where: {
        sellerId: user.id,
        status: { in: ["PAID", "DELIVERED", "DISPUTED"] },
      },
      _sum: { sellerMinor: true },
    }),
  ]);
  const canConnect = canReceiveDirectPayouts(user) || gigCount > 0;

  const earnedMinor = earnedAgg._sum.sellerMinor ?? 0;
  const owedMinor = owedAgg._sum.sellerMinor ?? 0;
  const pendingMinor = pendingAgg._sum.sellerMinor ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Gig payouts</h1>
          <p className="text-sm text-slate-600">
            Track your released gig earnings, funds held in escrow while orders
            are in progress, and Stripe payouts.
          </p>
        </div>
        <Link
          href="/dashboard/gigs"
          className="text-sm font-semibold text-indigo-600 hover:underline"
        >
          Manage my gigs →
        </Link>
      </div>

      {searchParams.error ? (
        <Alert tone="error">
          {ERRORS[searchParams.error] ?? "Something went wrong."}
        </Alert>
      ) : null}
      {searchParams.connected ? (
        <Alert tone="success">
          Stripe returned you here — press “Refresh status” to confirm your
          account can receive gig payouts.
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total earned
          </p>
          <p className="text-2xl font-extrabold text-slate-900">
            {usd(earnedMinor)}
          </p>
        </Card>
        <Card className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Ready to transfer
          </p>
          <p className="text-2xl font-extrabold text-emerald-700">
            {usd(owedMinor)}
          </p>
        </Card>
        <Card className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            In progress (escrow)
          </p>
          <p className="text-2xl font-extrabold text-amber-700">
            {usd(pendingMinor)}
          </p>
        </Card>
      </div>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold">Stripe payout account</h2>
          {user.stripePayoutsEnabled ? (
            <Badge tone="green">Ready — payouts enabled</Badge>
          ) : user.stripeAccountId ? (
            <Badge tone="amber">Started, not finished</Badge>
          ) : (
            <Badge tone="slate">Not connected</Badge>
          )}
        </div>
        <p className="text-sm text-slate-600">
          {user.stripePayoutsEnabled
            ? "Released gig earnings transfer directly to your connected Stripe account."
            : "Connect Stripe to receive gig payouts automatically once buyers accept delivery."}
        </p>
        <div className="flex flex-wrap gap-2">
          {canConnect ? (
            <form action={startConnectOnboardingAction}>
              <input
                type="hidden"
                name="returnTo"
                value="/dashboard/gig-payouts"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {user.stripeAccountId ? "Continue on Stripe" : "Connect Stripe"}
              </button>
            </form>
          ) : (
            <Link
              href="/dashboard/gigs"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Create a gig first to connect Stripe →
            </Link>
          )}
          {user.stripeAccountId ? (
            <form action={refreshConnectStatusAction}>
              <input
                type="hidden"
                name="returnTo"
                value="/dashboard/gig-payouts"
              />
              <button
                type="submit"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Refresh status
              </button>
            </form>
          ) : null}
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Gig payout history</h2>
        {sales.length ? (
          <ul className="divide-y divide-slate-200 text-sm">
            {sales.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {order.gig.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Buyer: {order.buyer.name} ·{" "}
                    {order.createdAt.toLocaleDateString("en-US")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={ORDER_TONE[order.status]}>
                    {ORDER_LABEL[order.status]}
                  </Badge>
                  <span className="font-bold text-slate-900">
                    {usd(order.sellerMinor)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">
            No gig orders yet. Create a gig under{" "}
            <Link
              href="/dashboard/gigs"
              className="font-semibold text-indigo-600 hover:underline"
            >
              My gigs
            </Link>{" "}
            to start earning.
          </p>
        )}
      </Card>
    </div>
  );
}
