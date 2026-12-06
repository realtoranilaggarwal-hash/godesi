import type { BannerSlot } from "@prisma/client";
import type { Currency } from "@/lib/currency";
import { formatInr, formatUsd } from "@/lib/format";

export type AdPlacement = {
  slot: BannerSlot;
  name: string;
  size: { width: number; height: number };
  /** How many creatives a page shows at once; more advertisers simply rotate. */
  slots: number;
  blurb: string;
  /** Monthly rate per placement. */
  priceInr: number;
  priceUsd: number;
  /** Indicative rate per 1,000 impressions. */
  cpmInr: number;
  cpmUsd: number;
  highlights: string[];
  /** Where the unit sits on a page, used to draw the placement map. */
  region: AdRegion;
  /** Real pages the unit appears on, so an advertiser can go and look. */
  where: { label: string; href: string }[];
};

/** The part of a page a placement occupies, drawn on the placement map. */
export type AdRegion =
  | "header"
  | "hero"
  | "top"
  | "incontent"
  | "rail"
  | "phone";

export const AD_PLACEMENTS: Record<BannerSlot, AdPlacement> = {
  HEADER: {
    slot: "HEADER",
    name: "Header leaderboard",
    size: { width: 970, height: 90 },
    slots: 1,
    blurb:
      "Top of every page, above the fold — the highest-visibility slot on Godesi.",
    priceInr: 7999,
    priceUsd: 95,
    cpmInr: 320,
    cpmUsd: 3.8,
    highlights: [
      "Appears on every page of the site",
      "Only one advertiser at a time",
      "Best for brand launches and offers",
    ],
    region: "header",
    where: [
      { label: "Every page on Godesi", href: "/" },
      { label: "Business cards", href: "/categories" },
      { label: "News", href: "/news" },
    ],
  },
  HERO: {
    slot: "HERO",
    name: "Homepage hero banner",
    size: { width: 1200, height: 150 },
    slots: 3,
    blurb:
      "The full-width strip at the top of the homepage — our most valuable space, shared by up to three advertisers in rotation.",
    priceInr: 14999,
    priceUsd: 179,
    cpmInr: 480,
    cpmUsd: 5.6,
    highlights: [
      "First thing every visitor sees",
      "Full width on desktop and mobile",
      "Rotates between three advertisers",
    ],
    region: "hero",
    where: [
      { label: "Homepage", href: "/" },
    ],
  },
  SIDEBAR: {
    slot: "SIDEBAR",
    name: "Sidebar medium rectangle",
    size: { width: 300, height: 250 },
    slots: 10,
    blurb:
      "Classic 300x250 in the sponsored rail beside listings, events and news.",
    priceInr: 2499,
    priceUsd: 29,
    cpmInr: 180,
    cpmUsd: 2.2,
    highlights: [
      "10 rotating slots across the directory",
      "Shown on category, search, events and news pages",
      "Great value for local businesses",
    ],
    region: "rail",
    where: [
      { label: "Category pages", href: "/categories" },
      { label: "Search results", href: "/search" },
      { label: "News", href: "/news" },
      { label: "Events", href: "/events" },
      { label: "Business cards", href: "/categories" },
    ],
  },
  SKYSCRAPER: {
    slot: "SKYSCRAPER",
    name: "Skyscraper",
    size: { width: 160, height: 600 },
    slots: 4,
    blurb:
      "Tall 160x600 unit that stays visible as visitors scroll long listing pages.",
    priceInr: 3999,
    priceUsd: 47,
    cpmInr: 240,
    cpmUsd: 2.9,
    highlights: [
      "Long dwell time on scroll-heavy pages",
      "Four shown at a time, rotating — never sold out",
      "Ideal for events, courses and offers",
    ],
    region: "rail",
    where: [
      { label: "Category pages", href: "/categories" },
      { label: "Search results", href: "/search" },
      { label: "News", href: "/news" },
      { label: "Events", href: "/events" },
    ],
  },
  BILLBOARD: {
    slot: "BILLBOARD",
    name: "Billboard",
    size: { width: 970, height: 250 },
    slots: 2,
    blurb:
      "Standard 970x250 billboard at the top of category, search and news pages, shared by two advertisers in rotation.",
    priceInr: 9999,
    priceUsd: 119,
    cpmInr: 380,
    cpmUsd: 4.5,
    highlights: [
      "Biggest standard display size",
      "Top of the busiest listing pages",
      "Two advertisers in rotation",
    ],
    region: "top",
    where: [
      { label: "Category pages", href: "/categories" },
      { label: "Search results", href: "/search" },
      { label: "News", href: "/news" },
    ],
  },
  LEADERBOARD: {
    slot: "LEADERBOARD",
    name: "In-content leaderboard",
    size: { width: 728, height: 90 },
    slots: 6,
    blurb:
      "Standard 728x90 placed between the cards on listing, news and event pages, where people are already reading.",
    priceInr: 3499,
    priceUsd: 39,
    cpmInr: 200,
    cpmUsd: 2.4,
    highlights: [
      "Sits inside the results, not beside them",
      "Six advertisers share the rotation",
      "Standard size — reuse your existing creative",
    ],
    region: "incontent",
    where: [
      { label: "Events", href: "/events" },
      { label: "News", href: "/news" },
      { label: "Category pages", href: "/categories" },
      { label: "Property listings", href: "/real-estate" },
    ],
  },
  INCONTENT: {
    slot: "INCONTENT",
    name: "In-content rectangle",
    size: { width: 336, height: 280 },
    slots: 8,
    blurb:
      "Standard 336x280 large rectangle dropped between listings, news stories and events.",
    priceInr: 2999,
    priceUsd: 35,
    cpmInr: 190,
    cpmUsd: 2.3,
    highlights: [
      "Highest-clicking standard display size",
      "Appears mid-page on desktop and mobile",
      "Eight advertisers in rotation",
    ],
    region: "incontent",
    where: [
      { label: "News", href: "/news" },
      { label: "Events", href: "/events" },
      { label: "Category pages", href: "/categories" },
    ],
  },
  HALFPAGE: {
    slot: "HALFPAGE",
    name: "Half page",
    size: { width: 300, height: 600 },
    slots: 4,
    blurb:
      "Standard 300x600 half page in the sponsored rail — twice the height of a rectangle.",
    priceInr: 4999,
    priceUsd: 59,
    cpmInr: 260,
    cpmUsd: 3.1,
    highlights: [
      "Dominates the sidebar as visitors scroll",
      "Four shown at a time, rotating — never sold out",
      "Good for offers with a lot to say",
    ],
    region: "rail",
    where: [
      { label: "Category pages", href: "/categories" },
      { label: "Search results", href: "/search" },
      { label: "Business cards", href: "/categories" },
    ],
  },
  FULLBANNER: {
    slot: "FULLBANNER",
    name: "Full banner",
    size: { width: 468, height: 60 },
    slots: 6,
    blurb:
      "The classic 468x60 full banner — the size most affiliate networks hand you — dropped between listings, news and events.",
    priceInr: 2499,
    priceUsd: 29,
    cpmInr: 170,
    cpmUsd: 2,
    highlights: [
      "The size most affiliate creatives come in",
      "Sits inside the results, not beside them",
      "Six advertisers share the rotation",
    ],
    region: "incontent",
    where: [
      { label: "Category pages", href: "/categories" },
      { label: "News", href: "/news" },
      { label: "Events", href: "/events" },
    ],
  },
  MOBILE: {
    slot: "MOBILE",
    name: "Small banner",
    size: { width: 320, height: 100 },
    slots: 10,
    blurb:
      "Standard 320x100, stacked ten high down the right side of every page on computers and shown between cards on phones. Also shown free on our other websites, such as vdorental.com, anilsellsnj.com and refiyourloans.com.",
    priceInr: 1999,
    priceUsd: 24,
    cpmInr: 150,
    cpmUsd: 1.8,
    highlights: [
      "Ten on the right side of every page, rotating",
      "Also shown between cards on phones",
      "Included free on 25+ of our other websites",
      "Cheapest way to start",
    ],
    region: "phone",
    where: [
      { label: "Every page", href: "/" },
      { label: "Category pages", href: "/categories" },
      { label: "News", href: "/news" },
    ],
  },
  WALL: {
    slot: "WALL",
    name: "Wall of Fame brick",
    size: { width: 160, height: 100 },
    slots: 10_000,
    blurb:
      "$10 a brick on the Wall of Fame — each a crisp 10×10 mini banner tile. Drag and pick as many tiles as you want out of 10,000, book them for good, and every brick also rotates into the banner rail on every page. Early birds get the best spots.",
    priceInr: 850,
    priceUsd: 10,
    cpmInr: 40,
    cpmUsd: 0.5,
    highlights: [
      "Start with a single $10 mini-banner brick — or buy a block and dominate the wall",
      "Each brick also rotates into the banner rail on every page",
      "First come, best spot: bricks are booked in pick order",
    ],
    region: "phone",
    where: [
      { label: "The Wall of Fame", href: "/walloffame" },
      { label: "Every page (banner rail)", href: "/" },
    ],
  },
  ASTRO: {
    slot: "ASTRO",
    name: "Astrologer banner",
    size: { width: 320, height: 100 },
    slots: 6,
    blurb:
      "For astrologers, pandits and jyotish services only: a 320x100 banner in the left column of every GoDesi astrology page (horoscope, Panchang, Kundli, Kundli matching and the astrology guides), seen by people already looking for an astrologer.",
    priceInr: 1199,
    priceUsd: 15,
    cpmInr: 120,
    cpmUsd: 1.5,
    highlights: [
      "Only astrologers, pandits and jyotish services",
      "Left column of every astrology page",
      "Six spots, rotating",
    ],
    region: "rail",
    where: [
      { label: "Astrology", href: "/astrology" },
      { label: "Today's horoscope", href: "/astrology/horoscope" },
      { label: "Daily Panchang", href: "/astrology/panchang" },
    ],
  },
  SKIN: {
    slot: "SKIN",
    name: "Top strip",
    size: { width: 1200, height: 40 },
    slots: 2,
    blurb:
      "A slim text-only strip right under the menu at the top of every page — one line of words and your link, no image needed. Two advertisers share the rotation.",
    priceInr: 8499,
    priceUsd: 100,
    cpmInr: 300,
    cpmUsd: 3.5,
    highlights: [
      "Top of every page, on phones and computers",
      "Text only — one line, no artwork needed",
      "Two advertisers in rotation",
    ],
    region: "header",
    where: [
      { label: "Every page on Godesi", href: "/" },
      { label: "Events", href: "/events" },
      { label: "News", href: "/news" },
    ],
  },
};

/** Size and how many show at once, e.g. "300 × 250 px · shows 2 at a time". */
export function placementSpec(placement: AdPlacement) {
  return placement.slot === "SKIN"
    ? "Text only, one line · 1 shown at a time"
    : `${placement.size.width} × ${placement.size.height} px · shows ${placement.slots} at a time`;
}

/** Placements on sale. HERO has no spot on any page, so it isn't offered. */
export const AD_SLOT_ORDER: BannerSlot[] = [
  "WALL",
  "BILLBOARD",
  "HEADER",
  "SKIN",
  "LEADERBOARD",
  "INCONTENT",
  "FULLBANNER",
  "SIDEBAR",
  "HALFPAGE",
  "SKYSCRAPER",
  "MOBILE",
  "ASTRO",
];

export const AD_DURATIONS = [1, 3, 6, 12] as const;
export type AdDuration = (typeof AD_DURATIONS)[number];

/** Impression packs, sold at the placement's CPM; the banner retires when used up. */
export const AD_IMPRESSION_PACKS = [5_000, 10_000, 25_000, 50_000] as const;
export type AdImpressionPack = (typeof AD_IMPRESSION_PACKS)[number];

/** Longer bookings get a discount: 3 months −5%, 6 −10%, 12 −20%. */
export function durationDiscount(months: number) {
  if (months >= 12) return 0.2;
  if (months >= 6) return 0.1;
  if (months >= 3) return 0.05;
  return 0;
}

export function adPrice(
  placement: AdPlacement,
  currency: Currency,
  months = 1,
) {
  const base = currency === "INR" ? placement.priceInr : placement.priceUsd;
  const gross = base * months * (1 - durationDiscount(months));
  return currency === "INR" ? Math.round(gross) : Math.round(gross * 100) / 100;
}

/** Bigger packs get the same volume breaks as longer bookings. */
export function packDiscount(impressions: number) {
  if (impressions >= 50_000) return 0.2;
  if (impressions >= 25_000) return 0.1;
  if (impressions >= 10_000) return 0.05;
  return 0;
}

export function adImpressionPrice(
  placement: AdPlacement,
  currency: Currency,
  impressions: number,
) {
  const cpm = currency === "INR" ? placement.cpmInr : placement.cpmUsd;
  const gross = ((cpm * impressions) / 1000) * (1 - packDiscount(impressions));
  return currency === "INR" ? Math.round(gross) : Math.round(gross * 100) / 100;
}

export function formatMoney(value: number, currency: Currency) {
  return currency === "INR" ? formatInr(value) : formatUsd(value);
}

export function formatAdPrice(
  placement: AdPlacement,
  currency: Currency,
  months = 1,
) {
  return formatMoney(adPrice(placement, currency, months), currency);
}

export function formatCpm(placement: AdPlacement, currency: Currency) {
  return currency === "INR"
    ? formatInr(placement.cpmInr)
    : formatUsd(placement.cpmUsd);
}

export function placementOrThrow(value: string): AdPlacement {
  const slot = AD_SLOT_ORDER.find((option) => option === value);
  if (!slot) throw new Error("Unknown ad placement");
  const placement = AD_PLACEMENTS[slot];
  return placement;
}

export function durationOrThrow(value: string): AdDuration {
  const months = Number(value);
  const match = AD_DURATIONS.find((item) => item === months);
  if (!match) throw new Error("Unknown ad duration");
  return match;
}

export function packOrThrow(value: string): AdImpressionPack {
  const impressions = Number(value);
  const match = AD_IMPRESSION_PACKS.find((item) => item === impressions);
  if (!match) throw new Error("Unknown impression pack");
  return match;
}

export function formatAdImpressionPrice(
  placement: AdPlacement,
  currency: Currency,
  impressions: number,
) {
  return formatMoney(
    adImpressionPrice(placement, currency, impressions),
    currency,
  );
}

export function ctr(impressions: number, clicks: number) {
  if (!impressions) return 0;
  return (clicks / impressions) * 100;
}

export function formatCtr(impressions: number, clicks: number) {
  return `${ctr(impressions, clicks).toFixed(2)}%`;
}

/** The placement on sale with the lowest per-1,000-views rate. */
export function lowestCpmPlacement() {
  return AD_SLOT_ORDER.map((slot) => AD_PLACEMENTS[slot]).reduce((low, next) =>
    next.cpmUsd < low.cpmUsd ? next : low,
  );
}

export function lowestCpmUsd() {
  return lowestCpmPlacement().cpmUsd;
}

/** Lowest rate sold as an impression pack; Wall bricks are sold per brick. */
export function lowestPackCpmUsd() {
  return Math.min(
    ...AD_SLOT_ORDER.filter((slot) => slot !== "WALL").map(
      (slot) => AD_PLACEMENTS[slot].cpmUsd,
    ),
  );
}

/**
 * Banner views $100 buys at the lowest rate, capped at the round 100,000 we
 * advertise so the "up to" claim stays true if rates change.
 */
export function bannerViewsPer100Usd() {
  const views = Math.floor(100_000 / lowestCpmUsd() / 1000) * 1000;
  return Math.min(views, 100_000);
}
