// Safe for client components: no database or Stripe imports.

/** GoDesi keeps 10% of every paid coupon sale. */
export const COUPON_FEE_PERCENT = 10;
/** Buyers can report a bad code this many days after paying; sellers are paid after. */
export const COUPON_HOLD_DAYS = 7;
export const COUPON_MAX_PRICE_MINOR = 50_000;

export const COUPON_CATEGORIES = [
  { slug: "restaurants", label: "Restaurants & food", icon: "🍛" },
  { slug: "grocery", label: "Grocery", icon: "🛒" },
  { slug: "shopping", label: "Shopping & fashion", icon: "🛍️" },
  { slug: "beauty", label: "Beauty & wellness", icon: "💆" },
  { slug: "home", label: "Home & garden", icon: "🏡" },
  { slug: "electronics", label: "Electronics", icon: "📱" },
  { slug: "travel", label: "Travel", icon: "✈️" },
  { slug: "events", label: "Events & entertainment", icon: "🎉" },
  { slug: "services", label: "Services", icon: "🛠️" },
  { slug: "other", label: "Other", icon: "🏷️" },
] as const;

export function couponCategory(slug: string | null | undefined) {
  return COUPON_CATEGORIES.find((c) => c.slug === slug) ?? null;
}

export function couponMoney(minor: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: minor % 100 ? 2 : 0,
  }).format(minor / 100);
}

export function couponFee(priceMinor: number) {
  const fee = Math.round((priceMinor * COUPON_FEE_PERCENT) / 100);
  return { feeMinor: fee, payoutMinor: priceMinor - fee };
}
