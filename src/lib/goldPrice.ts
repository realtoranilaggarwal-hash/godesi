/** "$4,920.19", "4920.19" or "4920" → 492019 cents; null if it isn't a sensible 1 oz price. */
export function parseGoldPrice(input: string) {
  const trimmed = input.replace(/[$\s]/g, "");
  // Commas only as thousands separators: "4,920.19" yes, "4920,0" (decimal comma) no.
  if (!/^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const cleaned = trimmed.replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  return cents >= 50_000 && cents <= 5_000_000 ? cents : null;
}

export function formatGoldPrice(cents: number) {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

/** "Today's rate" when typed today (New York time), otherwise the day it was typed. */
export function goldRateLabel(updatedAt: Date | null, now = new Date()) {
  if (!updatedAt) return "Today's rate";
  const day = (d: Date) =>
    d.toLocaleDateString("en-US", { timeZone: "America/New_York" });
  if (day(updatedAt) === day(now)) return "Today's rate";
  return `Rate on ${updatedAt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "America/New_York",
  })}`;
}
