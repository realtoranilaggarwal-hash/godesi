import { cachedQuery } from "@/lib/cache";
import { db } from "@/lib/db";
import { effectiveTierPrice } from "@/lib/ticketTiers";

export const NYE_SLUG = "new-year-eves-party-2027-edison";
export const NYE_PARTY_URL = "https://www.newyearevesparty.com";

/** Fallback is the party's till-Dec-15 adult price, used if the event can't be read. */
const FALLBACK_NYE_PRICES = { adult: 95 };

/** The adult ticket price on sale right now on the party's event page. */
export const nyePrices = cachedQuery("proposal-nye-prices", 3600, async () => {
  const event = await db.event.findUnique({
    where: { slug: NYE_SLUG },
    select: {
      tiers: {
        where: { kind: "TICKET" },
        select: { name: true, price: true, salesStart: true, salesEnd: true },
      },
    },
  });
  const now = Date.now();
  const onSale = (event?.tiers ?? []).filter(
    (tier) =>
      (!tier.salesStart || tier.salesStart.getTime() <= now) &&
      (!tier.salesEnd || tier.salesEnd.getTime() > now),
  );
  const lowest = (pattern: RegExp) => {
    const prices = onSale
      .filter((tier) => pattern.test(tier.name))
      .map((tier) => effectiveTierPrice(tier));
    return prices.length ? Math.min(...prices) : null;
  };
  return {
    adult: lowest(/^adults?\b/i) ?? FALLBACK_NYE_PRICES.adult,
  };
});
