type Windowed = { salesStart: Date | string | null; salesEnd: Date | string | null };

const toDate = (value: Date | string | null) => (value ? new Date(value) : null);

export const EARLY_EXTENSION_END_ISO = "2026-12-26T05:00:00.000Z";
const EARLY_EXTENSION_END_MS = Date.parse(EARLY_EXTENSION_END_ISO);
export const DAILY_BUMP_DOLLARS = 2;

export type EarlyExtensionInfo = {
  dayNumber: number;
  bumpDollars: number;
  todayLabel: string;
  isLastDay: boolean;
};

/**
 * Dec 16–25, 2026 (America/New_York): NYE early-bird sale extended daily on
 * public demand with a +$2/day increase until regular pricing starts Dec 26.
 */
export function earlyExtensionInfo(now = new Date()): EarlyExtensionInfo | null {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  if (year !== 2026 || month !== 12 || day < 16 || day > 25) return null;
  const dayNumber = day - 15;
  return {
    dayNumber,
    bumpDollars: dayNumber * DAILY_BUMP_DOLLARS,
    todayLabel: `Dec ${day}`,
    isLastDay: day === 25,
  };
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

/** Live ticket price in major units (USD), including the Dec 16–25 daily +$2 extension bump (excluding Kids). */
export function effectiveTierPrice(
  tier: Windowed & { price: number; kind?: string | null; name?: string | null },
  now = new Date(),
): number {
  if (!isExtendedEarlyTier(tier) || isPriceFrozenTier(tier)) return tier.price;
  const ext = earlyExtensionInfo(now);
  return ext ? tier.price + ext.bumpDollars : tier.price;
}

/** A tier with no window is always on sale; otherwise only between its start and end. */
export function tierOnSale(tier: Windowed, now = new Date()) {
  const start = toDate(tier.salesStart);
  const end = toDate(tier.salesEnd);
  return (!start || start <= now) && (!end || end > now);
}

/** "Extended to Dec 16 on public demand · +$2/day", "Until Dec 15", "On sale from Dec 26" or "Sale ended". */
export function tierWindowLabel(
  tier: Windowed & { kind?: string | null; name?: string | null },
  timeZone: string | null,
  now = new Date(),
) {
  const zone = timeZone || "America/New_York";
  const start = toDate(tier.salesStart);
  const end = toDate(tier.salesEnd);
  const day = (date: Date) =>
    new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: zone }).format(date);
  if (end && end <= now) return "Sale ended";
  if (start && start > now) return `On sale from ${day(start)}`;
  if (isExtendedEarlyTier(tier)) {
    const ext = earlyExtensionInfo(now);
    if (ext) {
      if (ext.isLastDay) return "Extended to Dec 25 on public demand · regular prices Dec 26";
      return isPriceFrozenTier(tier)
        ? `Extended to ${ext.todayLabel} on public demand · price held`
        : `Extended to ${ext.todayLabel} on public demand · +$${DAILY_BUMP_DOLLARS}/day`;
    }
  }
  /** The window end is exclusive, so "until" names the last day it is on sale. */
  if (end) return `Until ${day(new Date(end.getTime() - 1))}`;
  return null;
}
