import { assignedBalconyPrice, parseAssignedBalconySeat } from "@/lib/balconySeats";
import { wallClockIn } from "@/lib/time";

type Windowed = { salesStart: Date | string | null; salesEnd: Date | string | null };

const toDate = (value: Date | string | null) => (value ? new Date(value) : null);

export const EARLY_EXTENSION_END_ISO = "2026-12-26T05:00:00.000Z";
const EARLY_EXTENSION_END_MS = Date.parse(EARLY_EXTENSION_END_ISO);
export const DAILY_BUMP_DOLLARS = 2;

/** Scheduled +$10 price increase for godesi.com/927 Balcony / Plaza Hall seat ($75 -> $85). */
export const SINGLES_927_SLUG = "singles-new-years-eve-party-2027-nj";
export const SINGLES_927_TIER_ID = "cmw6lr9ae0003w4csuv5pfntm";
export const SINGLES_927_BUMP_AT_ISO = "2026-12-27T02:25:00.000Z";
const SINGLES_927_BUMP_AT_MS = Date.parse(SINGLES_927_BUMP_AT_ISO);
export const SINGLES_927_BASE_PRICE = 75;
export const SINGLES_927_BUMP_DOLLARS = 10;
export const SINGLES_927_TARGET_PRICE = 85;

export type EarlyExtensionInfo = {
  dayNumber: number;
  bumpDollars: number;
  todayLabel: string;
  isLastDay: boolean;
};

/**
 * Daily extension bump disabled — NYE 2027 uses flat Early pricing till Dec 19
 * and Regular pricing from Dec 20 per the updated flyer.
 */
export function earlyExtensionInfo(now?: Date): EarlyExtensionInfo | null {
  void now;
  return null;
}

export function isExtendedEarlyTier(
  tier: Windowed & { kind?: string | null },
): boolean {
  if (tier.kind === "SPONSOR") return false;
  const end = toDate(tier.salesEnd);
  return Boolean(end && Math.abs(end.getTime() - EARLY_EXTENSION_END_MS) <= 60_000);
}

/** Kids tiers stay extended through Dec 25 without the daily +$2 increase. */
export function isPriceFrozenTier(tier: { name?: string | null }): boolean {
  return Boolean(tier.name && /\bkids?\b/i.test(tier.name));
}

/** Live ticket price in major units (USD), including scheduled tier price increases. */
export function effectiveTierPrice(
  tier: Windowed & {
    id?: string | null;
    price: number;
    kind?: string | null;
    name?: string | null;
  },
  now = new Date(),
): number {
  if (tier.name && parseAssignedBalconySeat(tier.name)) {
    return assignedBalconyPrice(now);
  }
  if (
    tier.id === SINGLES_927_TIER_ID &&
    tier.price === SINGLES_927_BASE_PRICE &&
    now.getTime() >= SINGLES_927_BUMP_AT_MS
  ) {
    return SINGLES_927_TARGET_PRICE;
  }
  if (!isExtendedEarlyTier(tier) || isPriceFrozenTier(tier)) return tier.price;
  const ext = earlyExtensionInfo(now);
  return ext ? tier.price + ext.bumpDollars : tier.price;
}

/** Live headline event price in major units (USD), matching scheduled tier price increases. */
export function effectiveEventPrice(
  event: { slug?: string | null; price: number },
  now = new Date(),
): number {
  if (
    event.slug === SINGLES_927_SLUG &&
    event.price === SINGLES_927_BASE_PRICE &&
    now.getTime() >= SINGLES_927_BUMP_AT_MS
  ) {
    return SINGLES_927_TARGET_PRICE;
  }
  return event.price;
}

export const ARCHIVED_TIER_KINDS = ["ARCHIVED", "ARCHIVED_SPONSOR"] as const;

export function isArchivedTier(tier: { kind?: string | null }): boolean {
  return tier.kind === "ARCHIVED" || tier.kind === "ARCHIVED_SPONSOR";
}

export function isSponsorTier(tier: { kind?: string | null } | null | undefined): boolean {
  return tier?.kind === "SPONSOR" || tier?.kind === "ARCHIVED_SPONSOR";
}

/** A tier with no window is always on sale; otherwise only between its start and end. */
export function tierOnSale(
  tier: Windowed & {
    kind?: string | null;
    soldOut?: boolean | null;
    hidden?: boolean | null;
  },
  now = new Date(),
) {
  if (isArchivedTier(tier) || tier.soldOut || tier.hidden) return false;
  const start = toDate(tier.salesStart);
  const end = toDate(tier.salesEnd);
  return (!start || start <= now) && (!end || end > now);
}

/** True when a buyer should see the tier as Sold out (manually marked or sale ended). */
export function tierAppearsSoldOut(
  tier: Windowed & { soldOut?: boolean | null },
  now = new Date(),
) {
  if (tier.soldOut) return true;
  const end = toDate(tier.salesEnd);
  return Boolean(end && end <= now);
}

/**
 * Splits a stored sale-window instant into form-ready `{ date, time }` in the
 * event's timezone. Midnight `00:00` on `salesEnd` represents a whole-day
 * inclusive cutoff (stored as next-day 00:00), so it returns the previous day
 * with an empty time string for backward compatibility.
 */
export function splitSaleWindow(
  instant: Date | string | null | undefined,
  zone: string,
  mode: "start" | "end",
): { date: string | null; time: string | null } {
  const dt = toDate(instant ?? null);
  if (!dt) return { date: null, time: null };
  const wall = wallClockIn(dt, zone);
  if (wall.time === "00:00") {
    if (mode === "end") {
      return { date: wallClockIn(new Date(dt.getTime() - 1), zone).date, time: "" };
    }
    return { date: wall.date, time: "" };
  }
  return { date: wall.date, time: wall.time };
}

/** "Extended to Dec 16 on public demand · +$2/day", "Until Dec 15", "Until Dec 31, 7:00 PM", "On sale from Dec 26", "Sold out", or "Sale ended <date>". */
export function tierWindowLabel(
  tier: Windowed & {
    kind?: string | null;
    name?: string | null;
    soldOut?: boolean | null;
  },
  timeZone: string | null,
  now = new Date(),
  options?: { forBuyer?: boolean },
) {
  const zone = timeZone || "America/New_York";
  const start = toDate(tier.salesStart);
  const end = toDate(tier.salesEnd);
  const day = (date: Date) =>
    new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: zone }).format(date);
  const dayWithOptionalTime = (date: Date, mode: "start" | "end") => {
    const wall = wallClockIn(date, zone);
    if (wall.time === "00:00") {
      return day(mode === "end" ? new Date(date.getTime() - 1) : date);
    }
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: zone,
    }).format(date);
  };
  if (options?.forBuyer && (tier.soldOut || (end && end <= now))) {
    return "Sold out";
  }
  if (end && end <= now) return `Sale ended ${dayWithOptionalTime(end, "end")}`;
  if (tier.soldOut) return "Marked sold out";
  if (start && start > now) return `On sale from ${dayWithOptionalTime(start, "start")}`;
  if (isExtendedEarlyTier(tier)) {
    const ext = earlyExtensionInfo(now);
    if (ext) {
      if (ext.isLastDay) return "Extended to Dec 25 on public demand · regular prices Dec 26";
      return isPriceFrozenTier(tier)
        ? `Extended to ${ext.todayLabel} on public demand · price held`
        : `Extended to ${ext.todayLabel} on public demand · +$${DAILY_BUMP_DOLLARS}/day`;
    }
  }
  /** The window end is exclusive, so "until" names the last day (or exact time) it is on sale. */
  if (end) return `Until ${dayWithOptionalTime(end, "end")}`;
  return null;
}
