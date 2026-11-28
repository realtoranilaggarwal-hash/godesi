/** Stripe's card rate (2.9% + 30¢), passed to card buyers; Zelle and Venmo skip it. */
export const CARD_FEE_BPS = 290;
export const CARD_FEE_FIXED_MINOR = 30;
export const CARD_FEE_LABEL = "2.9% + 30¢";

export function cardFeeApplies(currency: string) {
  return currency.toUpperCase() === "USD";
}

export function cardFeeMinor(amountMinor: number, currency: string) {
  if (amountMinor <= 0 || !cardFeeApplies(currency)) return 0;
  return Math.round((amountMinor * CARD_FEE_BPS) / 10_000) + CARD_FEE_FIXED_MINOR;
}
