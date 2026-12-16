"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/lib/actions";
import { siteUrl } from "@/lib/format";
import {
  CHECKOUT_TIERS,
  NYE_PARTY_ENDS,
  PACKAGE_PAGES,
  PARTNER_REF_COOKIE,
  partnerPackageFor,
} from "@/lib/partnerPackage";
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
  const pkg = partnerPackageFor(data.tier, now, data.code);
  const page = PACKAGE_PAGES[data.tier];
  const promoSuffix = pkg.promoCode ? ` (promo ${pkg.promoCode})` : "";
  // Close holiday-priced checkouts at the NYE cutoff (Stripe allows 30 min to 24 h).
  const toCutoff = NYE_PARTY_ENDS.getTime() - now.getTime();
  const expiresAt =
    toCutoff > 0 && toCutoff < DAY_MS
      ? Math.floor(Math.max(NYE_PARTY_ENDS.getTime(), now.getTime() + 31 * 60_000) / 1000)
      : undefined;

  const session = await getStripe().checkout.sessions.create({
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
      followUpKey: cookies().get(PARTNER_REF_COOKIE)?.value.slice(0, 64) ?? "",
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: pkg.priceUsd * 100,
          product_data: {
            name: `${pkg.name}${promoSuffix} — ${data.business}`,
            description: pkg.description,
          },
        },
      },
    ],
    success_url: `${siteUrl()}${page}?paid=${data.tier}`,
    cancel_url: `${siteUrl()}${page}${pkg.promoCode ? `?code=${pkg.promoCode}` : ""}#pay`,
  });

  if (!session.url)
    return { error: "Could not start the payment. Please try again." };
  redirect(session.url);
}
