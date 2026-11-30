import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/format";
import { cachedLiveDeals, dealDetails } from "@/lib/deals";
import { COUPON_CATEGORIES, couponCategory } from "@/lib/couponMarket";
import { CouponListingCard } from "@/components/CouponListingCard";
import { DealCard } from "@/components/DealCard";
import { EmptyState, LinkButton } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Coupons: buy, sell and get free codes",
  description:
    "Coupons and vouchers from desi businesses, gift cards and store coupons resold by members, and free promo codes — all on GoDesi.",
  alternates: { canonical: `${siteUrl()}/coupons` },
};

const TYPES = [
  { id: "", label: "All" },
  { id: "sale", label: "For sale" },
  { id: "free", label: "Free" },
  { id: "deals", label: "Business deals" },
];

export default async function CouponsPage({
  searchParams,
}: {
  searchParams: { type?: string; category?: string };
}) {
  const type = TYPES.some((t) => t.id === searchParams.type) ? searchParams.type ?? "" : "";
  const category = couponCategory(searchParams.category);
  const now = new Date();
  const where: Prisma.CouponListingWhereInput = {
    status: "ACTIVE",
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    ...(category ? { category: category.slug } : {}),
    ...(type === "sale" ? { priceMinor: { gt: 0 } } : type === "free" ? { priceMinor: 0 } : {}),
  };
  const [listings, deals] = await Promise.all([
    type === "deals" ? [] : db.couponListing.findMany({ where, orderBy: { createdAt: "desc" }, take: 120 }),
    type === "sale" || type === "free" || category ? [] : cachedLiveDeals({ take: 60 }),
  ]);
  const open = listings.filter((l) => l.sold < l.quantity);
  const href = (t: string, c?: string) => {
    const q = new URLSearchParams();
    if (t) q.set("type", t);
    if (c) q.set("category", c);
    const s = q.toString();
    return s ? `/coupons?${s}` : "/coupons";
  };
  const pill = (on: boolean) =>
    `rounded-full border px-3 py-1 font-semibold ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">🎟️ Coupons</h1>
          <p className="max-w-2xl text-sm text-slate-600">
            Vouchers from desi businesses, store coupons and gift cards that members sell, and free
            codes. Every paid coupon is covered: if a code doesn&apos;t work, report it within 7 days.
            GoDesi checks every report and refunds you when the code really doesn&apos;t work.
          </p>
        </div>
        <LinkButton href="/coupons/sell">Sell or share a coupon</LinkButton>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        {TYPES.map((t) => (
          <Link key={t.id} href={href(t.id, category?.slug)} className={pill(type === t.id)}>
            {t.label}
          </Link>
        ))}
      </div>
      {type !== "deals" ? (
        <div className="flex flex-wrap gap-1.5 text-xs">
          <Link href={href(type)} className={pill(!category)}>Every category</Link>
          {COUPON_CATEGORIES.map((c) => (
            <Link key={c.slug} href={href(type, c.slug)} className={pill(category?.slug === c.slug)}>
              {c.icon} {c.label}
            </Link>
          ))}
        </div>
      ) : null}

      {type !== "deals" ? (
        open.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {open.map((listing) => (
              <CouponListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No coupons here yet"
            body="Have a coupon or gift card you won't use, or want to sell vouchers for your business? Post the first one."
            action={<LinkButton href="/coupons/sell">Sell or share a coupon</LinkButton>}
          />
        )
      ) : null}

      {deals.length ? (
        <section className="space-y-3 border-t border-slate-200 pt-5">
          <div>
            <h2 className="text-lg font-bold">🏷️ Business deals and promo codes</h2>
            <p className="text-xs text-slate-600">
              Free offers posted by GoDesi businesses. Use the code on their website or mention GoDesi.{" "}
              <Link href="/dashboard/deals" className="font-semibold text-indigo-700 underline">
                Post a deal for your business
              </Link>
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {deals.map((deal) => (
              <DealCard
                key={deal.id}
                title={deal.title}
                details={dealDetails(deal)}
                code={deal.code}
                linkUrl={deal.linkUrl ?? deal.business.websiteUrl ?? null}
                expiresAt={deal.expiresAt}
                business={{
                  slug: deal.business.slug,
                  name: deal.business.name,
                  city: deal.business.city,
                  logoUrl: deal.business.logoUrl,
                  icon: deal.business.categoryRef?.icon,
                  categorySlug: deal.business.categorySlug,
                  line: deal.business.subcategoryRef?.name ?? deal.business.categoryRef?.name,
                }}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
