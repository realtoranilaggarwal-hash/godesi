import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { CONTENT_TTL, cachedQuery } from "@/lib/cache";
import { effectivePlan } from "@/lib/plans";
import { maskContactDetails } from "@/lib/moderation";

export { endOfDay, expiryLabel, MAX_ACTIVE_DEALS } from "@/lib/dealFormat";

/** Switched on and not past its last day. */
export function liveDealWhere(now = new Date()): Prisma.DealWhereInput {
  return {
    active: true,
    OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
  };
}

export const dealSelect = {
  id: true,
  title: true,
  details: true,
  code: true,
  linkUrl: true,
  expiresAt: true,
  goldPriceCents: true,
  goldPriceUpdatedAt: true,
  imageUrl: true,
  createdAt: true,
  business: {
    select: {
      slug: true,
      name: true,
      city: true,
      logoUrl: true,
      websiteUrl: true,
      categorySlug: true,
      categoryRef: { select: { name: true, icon: true } },
      subcategoryRef: { select: { name: true } },
      owner: { select: { plan: true, planExpiresAt: true } },
    },
  },
} satisfies Prisma.DealSelect;

export type PublicDeal = Prisma.DealGetPayload<{ select: typeof dealSelect }>;

/** Free cards agreed to WhatsApp-only contact, so numbers in the text are masked. */
export function dealDetails(deal: PublicDeal) {
  if (!deal.details) return null;
  const owner = deal.business.owner;
  return owner && effectivePlan(owner) !== "FREE"
    ? deal.details
    : maskContactDetails(deal.details);
}

export async function liveDeals({
  categorySlug,
  take = 60,
}: { categorySlug?: string; take?: number } = {}) {
  return db.deal.findMany({
    where: {
      ...liveDealWhere(),
      business: {
        status: "APPROVED",
        ...(categorySlug ? { categorySlug } : {}),
      },
    },
    orderBy: { createdAt: "desc" },
    take,
    select: dealSelect,
  });
}

const cachedDeals = cachedQuery(
  "live-deals",
  CONTENT_TTL,
  (take: number, categorySlug: string | null) =>
    liveDeals({ take, categorySlug: categorySlug ?? undefined }),
);

/** liveDeals for public pages, read from the database once a minute. */
export async function cachedLiveDeals({
  categorySlug,
  take = 60,
}: { categorySlug?: string; take?: number } = {}) {
  const rows = await cachedDeals(take, categorySlug ?? null);
  // Cached rows come back JSON-serialised, so dates are strings again.
  return rows.map((deal) => ({
    ...deal,
    expiresAt: deal.expiresAt ? new Date(deal.expiresAt) : null,
    goldPriceUpdatedAt: deal.goldPriceUpdatedAt
      ? new Date(deal.goldPriceUpdatedAt)
      : null,
    createdAt: new Date(deal.createdAt),
    business: {
      ...deal.business,
      owner: deal.business.owner && {
        ...deal.business.owner,
        planExpiresAt: deal.business.owner.planExpiresAt
          ? new Date(deal.business.owner.planExpiresAt)
          : null,
      },
    },
  }));
}

/** A business's live gold-price deal for network sites; null when it has none. */
export async function goldPriceForBusiness(slug: string) {
  const deal = await db.deal.findFirst({
    where: {
      ...liveDealWhere(),
      goldPriceCents: { not: null },
      business: { slug, status: "APPROVED" },
    },
    orderBy: { goldPriceUpdatedAt: "desc" },
    select: {
      goldPriceCents: true,
      goldPriceUpdatedAt: true,
      business: { select: { name: true, slug: true } },
    },
  });
  return deal?.goldPriceCents
    ? {
        business: deal.business.name,
        slug: deal.business.slug,
        priceCents: deal.goldPriceCents,
        updatedAt: deal.goldPriceUpdatedAt?.toISOString() ?? null,
      }
    : null;
}

/** Image URL path of the live gold-price banner (src/app/api/banners/gold-price). */
export const GOLD_BANNER_PATH = "/api/banners/gold-price?";

const bannerSlug = (imageUrl: string) =>
  new URLSearchParams(imageUrl.slice(imageUrl.indexOf("?"))).get("business")?.trim() ?? "";

/** Slugs named by live gold-price banners (may include a business's old slugs). */
async function goldBannerSlugs(now: Date) {
  const banners = await db.banner.findMany({
    where: {
      active: true,
      status: "ACTIVE",
      imageUrl: { contains: GOLD_BANNER_PATH },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    },
    select: { imageUrl: true },
  });
  return banners.map((banner) => bannerSlug(banner.imageUrl)).filter(Boolean);
}

/** Jewelers on the daily gold-price program: a live gold-price banner or a gold-price deal. */
export async function goldProgramSlugs(now = new Date()) {
  const [bannerSlugs, deals] = await Promise.all([
    goldBannerSlugs(now),
    db.deal.findMany({
      where: { ...liveDealWhere(now), goldPriceCents: { not: null } },
      select: { business: { select: { slug: true } } },
    }),
  ]);
  const bannerBusinesses = bannerSlugs.length
    ? await db.business.findMany({
        where: { OR: [{ slug: { in: bannerSlugs } }, { previousSlugs: { hasSome: bannerSlugs } }] },
        select: { slug: true },
      })
    : [];
  return Array.from(
    new Set([...bannerBusinesses, ...deals.map((deal) => deal.business)].map((b) => b.slug)),
  );
}

/** True when the business runs a live gold-price banner, under its current or an old slug. */
export async function hasGoldBanner(business: { slug: string; previousSlugs: string[] }, now = new Date()) {
  const slugs = new Set([business.slug, ...business.previousSlugs]);
  return (await goldBannerSlugs(now)).some((slug) => slugs.has(slug));
}
