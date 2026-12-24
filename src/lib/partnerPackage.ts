import { escapeHtml, sendEmail, shell } from "@/lib/email";
import { SITE } from "@/lib/site";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";

/** `WebsiteProject.includedIn` for a site that came with the Partner Package. */
export const PARTNER_PACKAGE_KEY = "partner-package";

/** New Year's Eve promo codes — limited to the first 100 partners. */
export const PARTNER_PROMO_CODE = "NYE100";
export const PARTNER_PROMO_CODES = [PARTNER_PROMO_CODE] as const;
export type PartnerPromoCode = (typeof PARTNER_PROMO_CODES)[number];
export const PARTNER_PROMO_LIMIT = 100;
export const PARTNER_PROMO_PRICES = {
  starter: 300,
  premium: 1500,
} as const;

/**
 * 5-year GoDesi.com price lock: $100/year for GoDesi.com (Years 2–5 = +$400),
 * with the remainder of Year 1 going toward discounted NewYearEvesParty.com marketing.
 */
export const PARTNER_GODESI_YEARLY_USD = 100;
export const PARTNER_FIVE_YEAR_TOTAL_YEARS = 5;
export const PARTNER_FIVE_YEAR_EXTRA_YEARS = 4;
export const PARTNER_FIVE_YEAR_UPGRADE_USD =
  PARTNER_FIVE_YEAR_EXTRA_YEARS * PARTNER_GODESI_YEARLY_USD;

/** Optional add-on: display brand logo/ad on the giant ballroom LED screen. */
export const PARTNER_LED_SCREEN_ADDON_USD = 1000;
export const PARTNER_LED_SCREEN_IMAGE = "/venue/nye-2027-led-screen-ballroom.jpg";

export function partnerNyeMarketingPortionUsd(priceUsd: number): number {
  return Math.max(0, priceUsd - PARTNER_GODESI_YEARLY_USD);
}

export function normalizePartnerPromoCode(code?: string | null): PartnerPromoCode | null {
  const normalized = (code ?? "").trim().toUpperCase();
  return (PARTNER_PROMO_CODES as readonly string[]).includes(normalized)
    ? (normalized as PartnerPromoCode)
    : null;
}

export function isValidPartnerPromoCode(code?: string | null): boolean {
  return normalizePartnerPromoCode(code) !== null;
}

function applyPartnerPromo<T extends { tier: string; priceUsd: number; includesNye: boolean }>(
  pkg: T,
  promoCode?: string | null,
): T & { originalPriceUsd?: number; promoCode?: string } {
  const normalizedCode = normalizePartnerPromoCode(promoCode);
  if (!pkg.includesNye || !normalizedCode) return pkg;
  const discounted =
    PARTNER_PROMO_PRICES[pkg.tier as keyof typeof PARTNER_PROMO_PRICES];
  if (discounted === undefined || discounted >= pkg.priceUsd) return pkg;
  return {
    ...pkg,
    priceUsd: discounted,
    originalPriceUsd: pkg.priceUsd,
    promoCode: normalizedCode,
  };
}

const STARTER_BASE_DESCRIPTION =
  "GoDesi Elite interview and feature, Elite membership with a featured business profile, DesiWho'sWho.com listing, 10-second promotional video, 320×100 side banner for 12 months";

export const PARTNER_PACKAGE = {
  tier: "starter",
  priceUsd: 500,
  name: "GoDesi Starter Partnership — Elite Marketing + Website",
  description: `${STARTER_BASE_DESCRIPTION}, AI-enabled SEO-friendly website and 2 complimentary New Year's Eve party tickets.`,
  /** Website hosting is free for the first year, then the normal monthly charge. */
  hostingAfterYearUsd: WEBSITE_OFFER.monthlyUsd,
};

export const PREMIUM_PARTNER_PACKAGE = {
  tier: "premium",
  priceUsd: 2000,
  name: "GoDesi Premium Partnership — Complete Elite + VIP Sponsorship",
  description:
    "Everything in the $500 Starter Partnership, plus a VIP table for 10 guests (8 additional VIP seats, 10 total guests including the 2 complimentary tickets), your company logo, picture and website on the New Year's Eve supporters banner, a personalized placard on your table, a personalized 10% ticket discount code for your clients and additional event sponsor recognition.",
  hostingAfterYearUsd: WEBSITE_OFFER.monthlyUsd,
};

const ASTROLOGER_BASE_DESCRIPTION =
  "AI lead-generating website with 1 year of hosting, Featured GoDesi profile for 1 year, astrologer banner on every GoDesi astrology page, small banner on every GoDesi page and sidebar banner on category, search, news and events pages for 12 months";

/** Astrologers only; sold from its own page, so it stays out of the partner follow-up emails. */
export const ASTROLOGER_PACKAGE = {
  tier: "astrologer",
  priceUsd: 799,
  name: "GoDesi Astrologer Special Package",
  description: `${ASTROLOGER_BASE_DESCRIPTION}, your logo, photo and website on the New Year's Eve supporters banner and 2 New Year's Eve party tickets.`,
  hostingAfterYearUsd: WEBSITE_OFFER.monthlyUsd,
};

/** Midnight ET after the party: NYE tickets, tables and banners drop out of every package. */
export const NYE_PARTY_ENDS = new Date("2027-01-01T05:00:00Z");
/** What each party guest costs at the banquet; taken off a package's price after the party. */
const NYE_GUEST_COST_USD = 80;

export function nyeIsOn(now = new Date()) {
  return now < NYE_PARTY_ENDS;
}

/** The astrologer package as sold right now. */
export function astrologerPackage(now = new Date()) {
  if (nyeIsOn(now)) return { ...ASTROLOGER_PACKAGE, includesNye: true };
  return {
    ...ASTROLOGER_PACKAGE,
    priceUsd: ASTROLOGER_PACKAGE.priceUsd - 2 * NYE_GUEST_COST_USD,
    description: `${ASTROLOGER_BASE_DESCRIPTION}.`,
    includesNye: false,
  };
}

/** Starter and Premium as sold right now: after the party, minus their 2 and 12 guests. */
export function partnerPackages(now = new Date(), promoCode?: string | null) {
  if (nyeIsOn(now)) {
    return {
      starter: applyPartnerPromo({ ...PARTNER_PACKAGE, includesNye: true }, promoCode),
      premium: applyPartnerPromo({ ...PREMIUM_PARTNER_PACKAGE, includesNye: true }, promoCode),
    };
  }
  const starterDescription = `${STARTER_BASE_DESCRIPTION} and AI-enabled SEO-friendly website.`;
  return {
    starter: applyPartnerPromo(
      {
        ...PARTNER_PACKAGE,
        priceUsd: PARTNER_PACKAGE.priceUsd - 2 * NYE_GUEST_COST_USD,
        description: starterDescription,
        includesNye: false,
      },
      promoCode,
    ),
    premium: applyPartnerPromo(
      {
        ...PREMIUM_PARTNER_PACKAGE,
        priceUsd: PREMIUM_PARTNER_PACKAGE.priceUsd - 12 * NYE_GUEST_COST_USD,
        name: "GoDesi Premium Partnership — Complete Elite",
        description: `Everything in the Starter Partnership: ${starterDescription}`,
        includesNye: false,
      },
      promoCode,
    ),
  };
}

export const PARTNER_PACKAGES = {
  starter: PARTNER_PACKAGE,
  premium: PREMIUM_PARTNER_PACKAGE,
} as const;

/** Every package that can be paid by card, with the page its checkout returns to. */
export const CHECKOUT_PACKAGES = {
  ...PARTNER_PACKAGES,
  astrologer: ASTROLOGER_PACKAGE,
} as const;

export const PACKAGE_PAGES: Record<CheckoutTier, string> = {
  starter: "/advertise/proposal",
  premium: "/advertise/proposal",
  astrologer: "/astrology/special-package",
};

/** Set by /go/partner/<key> so a checkout from that browser stops that prospect's reminders. */
export const PARTNER_REF_COOKIE = "gd_partner_ref";

export type PartnerTier = keyof typeof PARTNER_PACKAGES;
export const PARTNER_TIERS = Object.keys(PARTNER_PACKAGES) as [
  PartnerTier,
  ...PartnerTier[],
];
export type CheckoutTier = keyof typeof CHECKOUT_PACKAGES;
export const CHECKOUT_TIERS = Object.keys(CHECKOUT_PACKAGES) as [
  CheckoutTier,
  ...CheckoutTier[],
];

export const PARTNER_HOSTING_NOTE = `Website hosting is included for the first year, then $${PARTNER_PACKAGE.hostingAfterYearUsd}/month.`;

export function partnerPackageFor(
  tier: string | null | undefined,
  now = new Date(),
  promoCode?: string | null,
) {
  if (tier === ASTROLOGER_PACKAGE.tier) {
    return applyPartnerPromo(astrologerPackage(now), undefined);
  }
  const packages = partnerPackages(now, promoCode);
  return packages[tier as PartnerTier] ?? packages.starter;
}

export function discountedPartnerPackage(
  tier: string | null | undefined,
  code?: string | null,
  now = new Date(),
) {
  return partnerPackageFor(tier, now, code);
}

/** Stripe holds the order; this tells the GoDesi team and thanks the client. */
export async function notifyPartnerPackagePaid(session: {
  id: string;
  created: number;
  amount_total: number | null;
  customer_email?: string | null;
  customer_details?: { email?: string | null } | null;
  metadata?: Record<string, string> | null;
}) {
  const meta = session.metadata ?? {};
  // The package as sold when checkout opened, so the receipt matches the charge.
  const pkg = partnerPackageFor(
    meta.tier,
    new Date(session.created * 1000),
    meta.promoCode,
  );
  const email = session.customer_details?.email ?? session.customer_email ?? "";
  const upgraded5Years = meta.upgrade5Years === "true";
  const ledScreen = meta.ledScreen === "true";
  const rows = [
    ["Package", pkg.name],
    ...(meta.promoCode ? [["Promo code", meta.promoCode]] : []),
    ...(upgraded5Years
      ? [["Term", `5-year GoDesi.com lock ($${PARTNER_GODESI_YEARLY_USD}/yr × 5 yrs)`]]
      : []),
    ...(ledScreen
      ? [["LED Screen Add-On", `Giant Ballroom LED Screen Display (+$${PARTNER_LED_SCREEN_ADDON_USD.toLocaleString("en-US")})`]]
      : []),
    ["Business", meta.business],
    ["Name", meta.name],
    ["Phone", meta.phone],
    ["Email", email],
    ["Website", meta.website || "—"],
    ["Paid", `$${((session.amount_total ?? 0) / 100).toLocaleString("en-US")}`],
    ["Stripe", session.id],
  ]
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#64748b">${label}</td><td style="padding:4px 0"><b>${escapeHtml(value ?? "—")}</b></td></tr>`,
    )
    .join("");

  await sendEmail({
    to: SITE.supportEmail,
    subject: `${pkg.name} paid — ${meta.business ?? "new client"}`,
    html: shell(`New ${pkg.name} order`, `<table>${rows}</table>`),
    ...(email ? { replyTo: email } : {}),
  });

  if (email) {
    await sendEmail({
      to: email,
      subject: `Welcome to the ${pkg.name}`,
      html: shell(
        "Thank you — you're a GoDesi partner!",
        `<p>We received your $${((session.amount_total ?? pkg.priceUsd * 100) / 100).toLocaleString("en-US")} payment for the ${escapeHtml(pkg.name)}${upgraded5Years ? ` with the 5-Year GoDesi.com Lock ($${PARTNER_GODESI_YEARLY_USD}/yr locked for 5 years)` : ""}${ledScreen ? ` + Giant Ballroom LED Screen Display (+$${PARTNER_LED_SCREEN_ADDON_USD.toLocaleString("en-US")})` : ""}.</p>
        <p>${escapeHtml(pkg.description)}</p>
        <p>${escapeHtml(PARTNER_HOSTING_NOTE)}</p>
        <p>Our team will call you within 1–2 business days to collect your logo, photos and details. Questions? Call 732-877-8585 or reply to this email.</p>`,
      ),
      replyTo: SITE.alertsEmail,
    });
  }
}
