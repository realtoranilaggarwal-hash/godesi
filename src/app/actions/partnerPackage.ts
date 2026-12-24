"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/lib/actions";
import { siteUrl } from "@/lib/format";
import {
  CHECKOUT_TIERS,
  isValidPartnerPromoCode,
  NYE_PARTY_ENDS,
  PACKAGE_PAGES,
  PARTNER_FIVE_YEAR_TOTAL_YEARS,
  PARTNER_FIVE_YEAR_UPGRADE_USD,
  PARTNER_GODESI_YEARLY_USD,
  PARTNER_LED_SCREEN_ADDON_USD,
  PARTNER_PROMO_CODE,
  PARTNER_REF_COOKIE,
  partnerPackageFor,
} from "@/lib/partnerPackage";
import {
  claimPartnerPromoLock,
  computeRisingPromoPriceUsd,
  extractClientIp,
  releasePartnerPromoLock,
} from "@/lib/partnerPromoLock";
import { getStripe, stripeEnabled } from "@/lib/stripe";

const DAY_MS = 24 * 60 * 60 * 1000;

const schema = z.object({
  tier: z.enum(CHECKOUT_TIERS).default("starter"),
  business: z.string().trim().min(2, "Enter your business name").max(100),
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(120),
  phone: z.string().trim().min(7, "Enter a valid phone").max(30),
  website: z.string().trim().max(200).optional(),
  code: z.string().trim().max(40).optional(),
  upgrade5Years: z.string().optional(),
  addLedScreen: z.string().optional(),
});

/** Anyone with the proposal link can pay — no GoDesi account needed. */
export async function startPartnerPackageCheckout(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!stripeEnabled()) {
    return {
      error: "Card payments are down right now — please call 732-877-8585.",
    };
  }
  const data = parsed.data;
  const now = new Date();
  const regularPkg = partnerPackageFor(data.tier, now);
  let pkg = partnerPackageFor(data.tier, now, data.code);
  let claimedIp: string | null = null;
  if (pkg.promoCode && isValidPartnerPromoCode(pkg.promoCode) && pkg.originalPriceUsd) {
    const ip = extractClientIp(headers());
    const claim = await claimPartnerPromoLock(PARTNER_PROMO_CODE, ip, now);
    if (!claim.ok) {
      return {
        error:
          `This ${pkg.promoCode} offer has already expired (24-hour window) or been used for your IP address. Clear the promo code to continue at regular partnership pricing.`,
      };
    }
    const risingPriceUsd = computeRisingPromoPriceUsd(
      pkg.priceUsd,
      regularPkg.priceUsd,
      claim.elapsedHours,
    );
    if (risingPriceUsd >= regularPkg.priceUsd) {
      await releasePartnerPromoLock(PARTNER_PROMO_CODE, ip);
      return {
        error:
          `This ${pkg.promoCode} offer has expired for your IP address. Clear the promo code to continue at regular partnership pricing.`,
      };
    }
    pkg = { ...pkg, priceUsd: risingPriceUsd };
    claimedIp = ip;
  }
  const upgrade5Years =
    data.upgrade5Years === "on" || data.upgrade5Years === "true";
  const ledScreen =
    pkg.includesNye &&
    (data.addLedScreen === "on" || data.addLedScreen === "true");
  const upgradeUsd = upgrade5Years ? PARTNER_FIVE_YEAR_UPGRADE_USD : 0;
  const ledScreenUsd = ledScreen ? PARTNER_LED_SCREEN_ADDON_USD : 0;
  const totalUsd = pkg.priceUsd + upgradeUsd + ledScreenUsd;
  const page = PACKAGE_PAGES[data.tier];
  const promoSuffix = pkg.promoCode ? ` (promo ${pkg.promoCode})` : "";
  const upgradeSuffix = upgrade5Years
    ? ` + ${PARTNER_FIVE_YEAR_TOTAL_YEARS}-Year GoDesi Lock ($${PARTNER_GODESI_YEARLY_USD}/yr)`
    : "";
  const ledSuffix = ledScreen
    ? ` + LED Screen Display (+$${PARTNER_LED_SCREEN_ADDON_USD.toLocaleString("en-US")})`
    : "";
  // Close holiday-priced checkouts at the NYE cutoff (Stripe allows 30 min to 24 h).
  const toCutoff = NYE_PARTY_ENDS.getTime() - now.getTime();
  const expiresAt =
    toCutoff > 0 && toCutoff < DAY_MS
      ? Math.floor(Math.max(NYE_PARTY_ENDS.getTime(), now.getTime() + 31 * 60_000) / 1000)
      : undefined;

  let session;
  try {
    session = await getStripe().checkout.sessions.create({
      mode: "payment",
      customer_email: data.email,
      ...(expiresAt ? { expires_at: expiresAt } : {}),
      metadata: {
        kind: "partner-package",
        tier: data.tier,
        business: data.business,
        name: data.name,
        phone: data.phone,
        website: data.website ?? "",
        promoCode: pkg.promoCode ?? "",
        upgrade5Years: upgrade5Years ? "true" : "",
        ledScreen: ledScreen ? "true" : "",
        years: upgrade5Years ? String(PARTNER_FIVE_YEAR_TOTAL_YEARS) : "1",
        followUpKey: cookies().get(PARTNER_REF_COOKIE)?.value.slice(0, 64) ?? "",
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: totalUsd * 100,
            product_data: {
              name: `${pkg.name}${promoSuffix}${upgradeSuffix}${ledSuffix} — ${data.business}`,
              description: [
                pkg.description,
                upgrade5Years
                  ? `Includes ${PARTNER_FIVE_YEAR_TOTAL_YEARS} years of GoDesi.com locked at $${PARTNER_GODESI_YEARLY_USD}/year.`
                  : null,
                ledScreen
                  ? `Includes Giant Ballroom LED Screen Display add-on (+$${PARTNER_LED_SCREEN_ADDON_USD.toLocaleString("en-US")}).`
                  : null,
              ]
                .filter(Boolean)
                .join(" "),
            },
          },
        },
      ],
      success_url: `${siteUrl()}${page}?paid=${data.tier}`,
      cancel_url: `${siteUrl()}${page}#pay`,
    });
  } catch (err) {
    if (claimedIp) await releasePartnerPromoLock(PARTNER_PROMO_CODE, claimedIp);
    throw err;
  }

  if (!session.url) {
    if (claimedIp) await releasePartnerPromoLock(PARTNER_PROMO_CODE, claimedIp);
    return { error: "Could not start the payment. Please try again." };
  }
  redirect(session.url);
}
