import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Badge, Card, EmptyState, LinkButton } from "@/components/ui";
import { DealForm } from "@/components/forms/DealForm";
import { GoldPriceForm } from "@/components/forms/GoldPriceForm";
import { GoldBarPrice } from "@/components/GoldBarPrice";
import { deleteDealAction, setDealPhotoAction, toggleDealAction } from "@/app/actions/deals";
import { expiryLabel, MAX_ACTIVE_DEALS } from "@/lib/deals";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Deals & offers" };

export default async function DashboardDealsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/deals");

  const business = await db.business.findUnique({
    where: { ownerId: user.id },
    include: { deals: { orderBy: { createdAt: "desc" } } },
  });
  const now = new Date();
  const goldDeal = business?.deals.find((d) => d.goldPriceCents);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Deals &amp; offers</h1>
        <p className="text-sm text-slate-600">
          Post an offer for GoDesi visitors — it shows on your card, on{" "}
          <a
            href="/deals"
            className="font-semibold text-indigo-700 hover:underline"
          >
            godesi.com/deals
          </a>{" "}
          and on the home page. Up to {MAX_ACTIVE_DEALS} running at once, free.
        </p>
      </div>

      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        🎁 Want new customers?{" "}
        <a href="/dashboard/gifts" className="font-bold underline">
          Offer a free gift on Scratch &amp; win
        </a>{" "}
        — winners visit your store, your website or review you.
      </p>

      {business ? (
        <>
          <Card className="space-y-3">
            <div>
              <h2 className="font-bold">🪙 Jewelers: gold price of the day</h2>
              <p className="text-sm text-slate-600">
                Type today&apos;s price for a 1 oz gold bar. It shows as a gold bar on your card, on
                godesi.com/deals and on partner sites like newyearevesparty.com, marked &quot;subject to
                change daily&quot;.
              </p>
            </div>
            {goldDeal?.goldPriceCents && goldDeal.active ? (
              <GoldBarPrice cents={goldDeal.goldPriceCents} updatedAt={goldDeal.goldPriceUpdatedAt} />
            ) : null}
            <GoldPriceForm />
          </Card>
          <Card>
            <DealForm />
          </Card>

          {business.deals.length ? (
            <Card className="space-y-2">
              {business.deals.map((deal) => {
                const expired = deal.expiresAt ? deal.expiresAt < now : false;
                return (
                  <div
                    key={deal.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">{deal.title}</p>
                      <p className="text-xs text-slate-500">
                        {[
                          deal.code ? `Code ${deal.code}` : null,
                          expiryLabel(deal.expiresAt),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {expired ? (
                        <Badge tone="slate">Ended</Badge>
                      ) : deal.active ? (
                        <Badge tone="green">Live</Badge>
                      ) : (
                        <Badge tone="amber">Paused</Badge>
                      )}
                      {!expired ? (
                        <form action={toggleDealAction}>
                          <input type="hidden" name="id" value={deal.id} />
                          <button
                            type="submit"
                            className="text-xs font-semibold text-indigo-700 hover:underline"
                          >
                            {deal.active ? "Pause" : "Resume"}
                          </button>
                        </form>
                      ) : null}
                      <form action={setDealPhotoAction} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={deal.id} />
                        <input
                          name="photo"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          aria-label="Deal photo"
                          className="max-w-[9rem] text-xs"
                        />
                        <button
                          type="submit"
                          className="text-xs font-semibold text-indigo-700 hover:underline"
                        >
                          {deal.imageUrl ? "Change photo" : "Add photo"}
                        </button>
                      </form>
                      <form action={deleteDealAction}>
                        <input type="hidden" name="id" value={deal.id} />
                        <button
                          type="submit"
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </form>
                    </div>
                  </div>
                );
              })}
            </Card>
          ) : (
            <EmptyState
              title="No deals yet"
              body="Try a first-visit discount, a festival offer or a free add-on for GoDesi members."
            />
          )}
        </>
      ) : (
        <Card className="space-y-3">
          <p className="text-sm text-slate-600">
            Create your business profile first, then you can post deals.
          </p>
          <LinkButton href="/dashboard/profile">
            Create business profile
          </LinkButton>
        </Card>
      )}
    </div>
  );
}
