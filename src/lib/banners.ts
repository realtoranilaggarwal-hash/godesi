import { cache } from "react";
import type { BannerSlot } from "@prisma/client";
import { db } from "@/lib/db";
import { cachedQuery } from "@/lib/cache";
import { optionalRead } from "@/lib/resilient";
import { AD_PLACEMENTS } from "@/lib/ads";

/** Sidebar rail holds 10 fixed 300x250 slots; the header holds 1; 4 skyscrapers. */
export const SIDEBAR_SLOTS = AD_PLACEMENTS.SIDEBAR.slots;
export const HEADER_SLOTS = AD_PLACEMENTS.HEADER.slots;
export const SKYSCRAPER_SLOTS = AD_PLACEMENTS.SKYSCRAPER.slots;
export const SIDEBAR_SIZE = AD_PLACEMENTS.SIDEBAR.size;
export const HEADER_SIZE = AD_PLACEMENTS.HEADER.size;
export const SKYSCRAPER_SIZE = AD_PLACEMENTS.SKYSCRAPER.size;

/**
 * How many creatives of a placement a page shows at once. It is not a limit on
 * how many advertisers can buy it: the extras rotate in on later page views.
 */
export function slotCapacity(slot: BannerSlot) {
  return AD_PLACEMENTS[slot].slots;
}

/**
 * The lowest unused ordering number in a slot. Positions order the rotation and
 * are unbounded, so a placement never sells out.
 */
export async function nextPosition(slot: BannerSlot, exceptId?: string) {
  const used = new Set(
    (
      await db.banner.findMany({
        where: {
          slot,
          position: { not: null },
          ...(exceptId ? { NOT: { id: exceptId } } : {}),
        },
        select: { position: true },
      })
    ).map((row) => row.position),
  );

  let candidate = 1;
  while (used.has(candidate)) candidate += 1;
  return candidate;
}

type RotatingBanner = {
  id: string;
  slot: BannerSlot;
  title: string;
  imageUrl: string;
  linkUrl: string;
  impressions: number;
  impressionCap: number | null;
  endsAt: Date | null;
};

/**
 * A page with the rail asked the database once per slot, per view. The whole
 * live inventory is small, so it is fetched in one cached query and each slot is
 * filtered in memory; rotation still runs per request, so ads keep taking turns.
 */
const liveInventory = cachedQuery("banners-live", 30, async () => {
  const now = new Date();
  return db.banner.findMany({
    where: {
      active: true,
      status: "ACTIVE",
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: { position: "asc" },
    select: {
      id: true,
      slot: true,
      title: true,
      imageUrl: true,
      linkUrl: true,
      impressions: true,
      impressionCap: true,
      endsAt: true,
    },
  });
});

// Advertising decorates the page; an unreachable database means no ads, not an
// error page.
const inventory = cache(async () => optionalRead(() => liveInventory(), []));

/**
 * Picks which of the eligible creatives to show. Banners shown least so far get
 * the heaviest weight, and an impression pack is weighted by the views it still
 * has owing, so everyone sharing a slot gets a turn instead of one banner
 * winning every page view.
 */
function rotate(banners: RotatingBanner[], take: number) {
  const mostShown = banners.reduce(
    (max, banner) => Math.max(max, banner.impressions),
    0,
  );

  const weighted = banners.map((banner) => ({
    banner,
    // +1 keeps a brand new banner (0 impressions) from being the only pick.
    weight:
      (mostShown - banner.impressions + 1) *
      (banner.impressionCap === null
        ? 1
        : Math.max(1, banner.impressionCap - banner.impressions)),
  }));

  const picked: RotatingBanner[] = [];
  while (picked.length < take && weighted.length) {
    const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
    let target = Math.random() * total;
    let index = weighted.length - 1;
    for (let i = 0; i < weighted.length; i += 1) {
      target -= weighted[i].weight;
      if (target <= 0) {
        index = i;
        break;
      }
    }
    picked.push(weighted[index].banner);
    weighted.splice(index, 1);
  }
  return picked;
}

/**
 * Live creatives for a slot: approved, not paused, inside their booked window and
 * with impressions left on an impression pack. More advertisers than there are
 * slots is fine — the extras rotate in on later page views.
 */
function isGoldPriceBanner(imageUrl: string | null | undefined) {
  return Boolean(imageUrl && imageUrl.includes("/api/banners/gold-price"));
}

export async function activeBanners(
  slot: BannerSlot | BannerSlot[],
  limit?: number,
) {
  const slots = Array.isArray(slot) ? slot : [slot];
  const eligible = (await inventory()).filter(
    (banner) =>
      slots.includes(banner.slot) &&
      !isGoldPriceBanner(banner.imageUrl) &&
      (banner.impressionCap === null ||
        banner.impressions < banner.impressionCap),
  );

  return rotate(eligible, limit ?? slotCapacity(slots[0]));
}

/**
 * Paid term bookings in a slot (they have an end date), in booked position
 * order, for placements that show every paying advertiser before rotation.
 */
export async function bookedBanners(slot: BannerSlot) {
  return (await inventory()).filter(
    (banner) =>
      banner.slot === slot &&
      !isGoldPriceBanner(banner.imageUrl) &&
      banner.endsAt !== null &&
      (banner.impressionCap === null ||
        banner.impressions < banner.impressionCap),
  );
}

/**
 * Paid term bookings first, in booked order, then rotating creatives to fill
 * `take` — every booking shows even when there are more of them than `take`.
 */
export async function bookedFirst(slot: BannerSlot, take: number) {
  const [booked, rotating] = await Promise.all([
    bookedBanners(slot),
    activeBanners(slot, take),
  ]);
  const ids = new Set(booked.map((banner) => banner.id));
  return [...booked, ...rotating.filter((banner) => !ids.has(banner.id))].slice(
    0,
    Math.max(take, booked.length),
  );
}

const slotTotals = cachedQuery(
  "banner-slot-stats",
  300,
  async (slot: BannerSlot) => {
    const totals = await db.banner.aggregate({
      where: { slot },
      _sum: { impressions: true, clicks: true },
      _min: { createdAt: true },
    });
    return {
      impressions: totals._sum.impressions ?? 0,
      clicks: totals._sum.clicks ?? 0,
      since: totals._min.createdAt?.toISOString() ?? null,
    };
  },
);

/**
 * Lifetime views and clicks of every banner that has run in a slot, shown
 * publicly so a buyer can see what the spot delivers. Totals only — no
 * advertiser's own numbers are exposed.
 */
export async function slotStats(slot: BannerSlot) {
  const totals = await optionalRead(() => slotTotals(slot), null);
  if (!totals) return null;
  const since = totals.since ? new Date(totals.since) : null;
  const days = since
    ? Math.max(1, Math.ceil((Date.now() - since.getTime()) / 86_400_000))
    : 0;
  return { ...totals, since, days };
}

/** How many advertisers currently share a slot, used to show unsold inventory. */
export async function slotSoldCount(slot: BannerSlot) {
  return (await inventory()).filter((banner) => banner.slot === slot).length;
}

/**
 * Every live GoDesi Wall tile — the wall shows them all in booking order
 * (inventory is already ordered by position), no rotation.
 */
export async function wallBanners() {
  return (await inventory()).filter((banner) => banner.slot === "WALL");
}

const wallAll = cachedQuery("banners-wall-all", 30, async () =>
  db.banner.findMany({
    where: { slot: "WALL", status: { in: ["DRAFT", "PENDING", "ACTIVE"] } },
    select: {
      id: true,
      position: true,
      title: true,
      imageUrl: true,
      linkUrl: true,
      status: true,
      advertiserId: true,
      advertiser: { select: { name: true } },
    },
  }),
);

/**
 * Every wall brick — live, reserved (paid, awaiting creative approval) and
 * drafts awaiting payment — so the board can mark booked cells and rank the
 * vendor list, not just show the live ones.
 */
export async function wallAvailability() {
  return optionalRead(() => wallAll(), []);
}

const pixelWall = cachedQuery("wall-blocks", 30, async () =>
  db.wallBlock.findMany({
    where: { status: { in: ["DRAFT", "PENDING", "ACTIVE"] } },
    select: {
      id: true,
      x: true,
      y: true,
      w: true,
      h: true,
      title: true,
      imageUrl: true,
      linkUrl: true,
      description: true,
      status: true,
      advertiserId: true,
      advertiser: { select: { name: true } },
    },
  }),
);

/** All claimed rectangles on the million-pixel wall, any live-ish status. */
export async function pixelWallBlocks() {
  return optionalRead(() => pixelWall(), []);
}

/**
 * Counts one view and retires an impression-pack banner as soon as its quota is
 * used up, so a sold pack stops serving without an admin step.
 */
export async function countImpression(bannerId: string) {
  const now = new Date();

  // A single conditional statement, so parallel page views can never push a
  // booking past the quota it paid for.
  const counted = await db.$executeRaw`
    UPDATE "Banner"
    SET impressions = impressions + 1
    WHERE id = ${bannerId}
      AND active = true
      AND status = 'ACTIVE'
      AND ("startsAt" IS NULL OR "startsAt" <= ${now})
      AND ("endsAt" IS NULL OR "endsAt" >= ${now})
      AND ("impressionCap" IS NULL OR impressions < "impressionCap")
  `;

  if (!counted) return false;

  // The view that consumed the last impression also retires the booking.
  await db.$executeRaw`
    UPDATE "Banner"
    SET status = 'EXPIRED', active = false
    WHERE id = ${bannerId}
      AND status = 'ACTIVE'
      AND "impressionCap" IS NOT NULL
      AND impressions >= "impressionCap"
  `;

  return true;
}
