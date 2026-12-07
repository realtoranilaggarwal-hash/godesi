import type { Plan, User } from "@prisma/client";
import type { Currency } from "@/lib/currency";

export type TermId = "MONTH" | "YEAR" | "FIVE_YEAR";

export type Price = { inr: number; usd: number };

export type PlanInfo = {
  id: Plan;
  name: string;
  priceInr: number;
  /** PayPal cannot settle INR, so paid plans are also priced in USD. */
  priceUsd: number;
  /** What each term costs; a term the plan does not sell is absent. */
  terms: Partial<Record<TermId, Price>>;
  mediaLimit: number;
  /** Local news reports a member may publish in a rolling week. */
  newsPostsPerWeek: number;
  features: string[];
};

/** The five-year price is a founding offer, and it stops on this date. */
export const FOUNDING_OFFER_ENDS = new Date("2026-12-31T23:59:59Z");

export function foundingOfferOpen(now: Date = new Date()) {
  return now.getTime() <= FOUNDING_OFFER_ENDS.getTime();
}

export const FOUNDING_OFFER_ENDS_LABEL = "31 December 2026";

export const PLAN_TERMS: Record<
  TermId,
  { id: TermId; months: number; label: string; founding: boolean }
> = {
  MONTH: { id: "MONTH", months: 1, label: "a month", founding: false },
  YEAR: { id: "YEAR", months: 12, label: "a year", founding: false },
  FIVE_YEAR: {
    id: "FIVE_YEAR",
    months: 60,
    label: "5 years",
    founding: false,
  },
};

/** A term posted by a form, or nothing — a tampered field is not an exception. */
export function termOrNull(value: string): TermId | null {
  return value === "MONTH" || value === "YEAR" || value === "FIVE_YEAR"
    ? value
    : null;
}

export function termOrThrow(value: string): TermId {
  if (value === "MONTH" || value === "YEAR" || value === "FIVE_YEAR")
    return value;
  throw new Error("Unknown term");
}

/** Terms a plan can actually be bought for, cheapest first. */
export function planTerms(plan: PlanInfo, now: Date = new Date()): TermId[] {
  return (Object.keys(PLAN_TERMS) as TermId[]).filter(
    (id) =>
      Boolean(plan.terms[id]) &&
      (!PLAN_TERMS[id].founding || foundingOfferOpen(now)),
  );
}

export function planTermPrice(
  plan: PlanInfo,
  term: TermId,
  currency: Currency,
  inrPerUsd?: number,
): number | null {
  const price = plan.terms[term];
  if (!price) return null;
  if (currency === "USD") return price.usd;
  return inrPerUsd ? Math.round(price.usd * inrPerUsd) : price.inr;
}

export const PLANS: Record<Plan, PlanInfo> = {
  FREE: {
    id: "FREE",
    name: "Free",
    priceInr: 0,
    priceUsd: 0,
    terms: {},
    mediaLimit: 1,
    newsPostsPerWeek: 1,
    features: [
      "Digital business card profile",
      "Unique QR code + download",
      "WhatsApp click-to-chat button",
      "1 uploaded photo",
      "1 YouTube video",
      "6 photos from your Google Photos album and the 3 newest videos from your YouTube playlist",
      "1 category",
      "Phone, email and links hidden in your description",
      "Post events and sell tickets (Godesi keeps a 2% service fee)",
      "1 news story a week",
    ],
  },
  PRO: {
    id: "PRO",
    name: "Pro",
    priceInr: 499,
    priceUsd: 5.99,
    terms: {
      MONTH: { inr: 499, usd: 5.99 },
      YEAR: { inr: 2_999, usd: 59 },
    },
    mediaLimit: 3,
    newsPostsPerWeek: 2,
    features: [
      "Everything in Free",
      "Listed above free cards in your category",
      "Up to 3 uploaded photos",
      "2 YouTube videos, your whole YouTube playlist and 15 photos from your Google Photos album",
      "Phone and email shown on your listing (you can hide them)",
      "3 categories in all — your main one plus 2 more",
      "No Godesi service fee on ticket sales",
      "2 news stories a week",
      "Higher search ranking than Free",
    ],
  },
  PREMIUM: {
    id: "PREMIUM",
    name: "Featured",
    priceInr: 999,
    priceUsd: 20,
    terms: {
      MONTH: { inr: 999, usd: 20 },
      YEAR: { inr: 4_999, usd: 100 },
      FIVE_YEAR: { inr: 4_999, usd: 500 },
    },
    mediaLimit: 5,
    newsPostsPerWeek: 10,
    features: [
      "Everything in Pro",
      "Gold ring and Featured ribbon on your card for the whole term",
      "On the Godesi home page inside your own category, taking turns with the other featured members in your trade",
      "Top of your category, above Pro and free cards",
      "Phone and email shown to everyone (a switch you can turn off)",
      "Up to 5 uploaded photos",
      "3 YouTube videos, your whole YouTube playlist and every photo in your Google Photos album",
      "5 categories in all — your main one plus 4 more",
      "10 news stories a week",
      "Create deals and coupon codes for your customers",
      "Event comp tickets: email a guest a one-use code for exact tickets (e.g. 1 Couple + 1 Kid free), limit any coupon to set ticket types, and see who booked with each code",
      "Unlock lead contact details",
      "Get ticket money paid straight into your own Stripe account",
      "Analytics dashboard",
    ],
  },
};

export const PLAN_ORDER: Plan[] = ["FREE", "PRO", "PREMIUM"];

export function planRank(plan: Plan) {
  return PLAN_ORDER.indexOf(plan);
}

export function isPlanActive(user: Pick<User, "plan" | "planExpiresAt">) {
  if (user.plan === "FREE") return true;
  if (!user.planExpiresAt) return false;
  return user.planExpiresAt.getTime() > Date.now();
}

export function effectivePlan(
  user: Pick<User, "plan" | "planExpiresAt">,
): Plan {
  return isPlanActive(user) ? user.plan : "FREE";
}

export function canUnlockLeads(user: Pick<User, "plan" | "planExpiresAt">) {
  return effectivePlan(user) === "PREMIUM";
}

export function mediaLimit(user: Pick<User, "plan" | "planExpiresAt">) {
  return PLANS[effectivePlan(user)].mediaLimit;
}

/**
 * Photos allowed on a single listing. A free listing gets one — the cover shot
 * — and is pointed at a Google Photos album for the rest, which costs us no
 * storage and lets a seller show a whole house.
 */
export function listingImageLimit(user: Pick<User, "plan" | "planExpiresAt">) {
  return effectivePlan(user) === "FREE"
    ? 1
    : PLANS[effectivePlan(user)].mediaLimit;
}

const VIDEO_LIMITS: Record<Plan, number> = { FREE: 1, PRO: 2, PREMIUM: 3 };

/** The ceiling, used when staff edit a card on the owner's behalf. */
export const MAX_VIDEO_LIMIT = VIDEO_LIMITS.PREMIUM;

/**
 * Showcase videos a card may embed. One is free — a DJ's set or a photographer's
 * reel — and paid plans turn the page into a proper showreel. Founding members
 * keep the paid allowance as part of their seat.
 */
export function videoLimit(
  user: Pick<User, "plan" | "planExpiresAt" | "foundingNumber">,
) {
  if (user.foundingNumber !== null) return VIDEO_LIMITS.PREMIUM;
  return VIDEO_LIMITS[effectivePlan(user)];
}

const ALBUM_PHOTO_LIMITS: Record<Plan, number> = {
  FREE: 6,
  PRO: 15,
  PREMIUM: Number.POSITIVE_INFINITY,
};

/** Videos a free card or profile shows from its YouTube playlist; paid plans show the whole playlist. */
export const FREE_PLAYLIST_VIDEOS = 3;

/** Where free members go to unlock every album photo and the whole playlist: Featured, billed yearly. */
export const MEDIA_UPGRADE_HREF = "/pricing?term=YEAR#plan-PREMIUM";
export const MEDIA_UPGRADE_PRICE_USD = PLANS.PREMIUM.terms.YEAR?.usd ?? 100;

/**
 * Thumbnails shown from a member's public Google Photos album. Google hosts the
 * pictures, so the cap is a plan perk rather than a storage cost, and the album
 * link itself always opens the rest.
 */
export function albumPhotoLimit(
  user: Pick<User, "plan" | "planExpiresAt" | "foundingNumber"> | null,
) {
  if (!user) return ALBUM_PHOTO_LIMITS.FREE;
  if (user.foundingNumber !== null) return ALBUM_PHOTO_LIMITS.PREMIUM;
  return ALBUM_PHOTO_LIMITS[effectivePlan(user)];
}

/**
 * Google Photos albums and YouTube playlists show on every member's card and
 * profile; the plan decides how much of them (see albumPhotoLimit and
 * playlistVideoLimit).
 */
export function showsAlbumAndPlaylist(
  user: Pick<User, "plan" | "planExpiresAt" | "foundingNumber"> | null,
) {
  return Boolean(user);
}

/**
 * Playlist videos shown: the newest few on the Free plan, or null for the
 * whole playlist on paid plans and founding seats.
 */
export function playlistVideoLimit(
  user: Pick<User, "plan" | "planExpiresAt" | "foundingNumber"> | null,
): number | null {
  if (!user) return FREE_PLAYLIST_VIDEOS;
  if (user.foundingNumber !== null) return null;
  return effectivePlan(user) === "FREE" ? FREE_PLAYLIST_VIDEOS : null;
}

/**
 * A free member may still save an album or playlist link; it shows only if it
 * is the one they had before these became a paid perk.
 */
export function visibleMediaLink(
  url: string | null,
  kept: string | null,
  unlocked: boolean,
) {
  if (!url) return null;
  return unlocked || url === kept ? url : null;
}

/**
 * Founding members post without a weekly cap while we are still filling the
 * site with content; everyone else gets their plan's allowance.
 */
export function newsPostsPerWeek(
  user: Pick<User, "plan" | "planExpiresAt" | "foundingNumber">,
) {
  if (user.foundingNumber !== null) return Number.POSITIVE_INFINITY;
  return PLANS[effectivePlan(user)].newsPostsPerWeek;
}

/** Direct Stripe payouts are the top-tier perk; everyone else is settled by Godesi. */
export function canReceiveDirectPayouts(
  user: Pick<User, "plan" | "planExpiresAt">,
) {
  return effectivePlan(user) === "PREMIUM";
}

/**
 * Extra categories a card may appear under beyond its primary one. Paid perk, and
 * founding members keep it for free as part of their seat.
 */
export function extraCategoryLimit(
  user: Pick<User, "plan" | "planExpiresAt" | "foundingNumber">,
) {
  if (user.foundingNumber !== null) return EXTRA_CATEGORY_LIMITS.PREMIUM;
  return EXTRA_CATEGORY_LIMITS[effectivePlan(user)];
}

const EXTRA_CATEGORY_LIMITS: Record<Plan, number> = {
  FREE: 0,
  PRO: 2,
  PREMIUM: 4,
};

const SERVICE_PICK_LIMITS: Record<Plan, number> = {
  FREE: 3,
  PRO: 6,
  PREMIUM: 10,
};

/**
 * Services a card may tick in each picker: the specialisations ("acts you
 * perform") and, separately, the multi-choice service details. Founding members
 * keep the top allowance as part of their seat.
 */
export function servicePickLimit(
  user: Pick<User, "plan" | "planExpiresAt" | "foundingNumber"> | null,
) {
  if (!user) return SERVICE_PICK_LIMITS.FREE;
  if (user.foundingNumber !== null) return SERVICE_PICK_LIMITS.PREMIUM;
  return SERVICE_PICK_LIMITS[effectivePlan(user)];
}

/** A cell on the plan comparison: a tick or cross, or the plan's own allowance. */
export type PlanCell = boolean | string;

const count = (n: number) => (Number.isFinite(n) ? String(n) : "All");
const perPlan = (pick: (plan: Plan) => PlanCell) =>
  Object.fromEntries(PLAN_ORDER.map((id) => [id, pick(id)])) as Record<
    Plan,
    PlanCell
  >;
const onlyFrom = (from: Plan) =>
  perPlan((id) => planRank(id) >= planRank(from));

/** Rows of the side-by-side plan table, read from the same limits the site enforces. */
export const PLAN_COMPARISON: { feature: string; cells: Record<Plan, PlanCell> }[] = [
  { feature: "Digital business card", cells: onlyFrom("FREE") },
  { feature: "Your own QR code + download", cells: onlyFrom("FREE") },
  { feature: "WhatsApp click-to-chat button", cells: onlyFrom("FREE") },
  {
    feature: "Post events and sell tickets",
    cells: { FREE: "2% fee", PRO: "No fee", PREMIUM: "No fee" },
  },
  {
    feature: "Uploaded photos",
    cells: perPlan((id) => count(PLANS[id].mediaLimit)),
  },
  {
    feature: "YouTube videos",
    cells: perPlan((id) => count(VIDEO_LIMITS[id])),
  },
  {
    feature: "Google Photos album photos",
    cells: perPlan((id) => count(ALBUM_PHOTO_LIMITS[id])),
  },
  {
    feature: "YouTube playlist videos",
    cells: perPlan((id) =>
      id === "FREE" ? `${FREE_PLAYLIST_VIDEOS} newest` : "All",
    ),
  },
  {
    feature: "Categories",
    cells: perPlan((id) => count(1 + EXTRA_CATEGORY_LIMITS[id])),
  },
  {
    feature: "News stories a week",
    cells: perPlan((id) => count(PLANS[id].newsPostsPerWeek)),
  },
  { feature: "Phone and email shown on your card", cells: onlyFrom("PRO") },
  {
    feature: "Place in your category",
    cells: { FREE: "After paid", PRO: "Above free", PREMIUM: "Top" },
  },
  { feature: "Higher search ranking", cells: onlyFrom("PRO") },
  { feature: "Gold ring and Featured ribbon", cells: onlyFrom("PREMIUM") },
  { feature: "On the home page in your category", cells: onlyFrom("PREMIUM") },
  { feature: "Deals on your card and /deals", cells: onlyFrom("FREE") },
  { feature: "Event coupon codes", cells: onlyFrom("FREE") },
  {
    feature: "Comp tickets and coupons for set ticket types",
    cells: onlyFrom("PREMIUM"),
  },
  { feature: "Unlock lead contact details", cells: onlyFrom("PREMIUM") },
  { feature: "Ticket money paid to your own Stripe", cells: onlyFrom("PREMIUM") },
  { feature: "Analytics dashboard", cells: onlyFrom("PREMIUM") },
];
