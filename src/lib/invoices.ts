import { escapeHtml, sendEmail, shell } from "@/lib/email";
import { SITE } from "@/lib/site";
import { getStripe, stripeEnabled } from "@/lib/stripe";

/** A quote paid by card from /pay/<key>. Keys are random so links can't be guessed. */
export type Invoice = {
  key: string;
  client: string;
  email: string;
  title: string;
  description: string;
  amountMinor: number;
  /** Charged again every year by Stripe until cancelled. */
  renewsYearly?: boolean;
};

const NAKULA = {
  client: "Astrologer Nakula",
  email: "mrNakula2@gmail.com",
  description:
    "Website redo of astrologerpsychicnakula.com ($799) + automated daily astrology page, first year ($500). Leads plan ($79/month) waived. Total $1,299, paid in two halves.",
};

const RENU = {
  client: "Renu Mistry — GRM Advisory",
  email: "rmistry@grsadvisory.com",
  description:
    "GRM Advisory package for the first year, $500 total in two halves (regular GoDesi price $1,308): website on GRMAdvisory.com, domain included (Home, About us, Services, Areas we serve, Contact; call, WhatsApp, inquiry, quote and appointment buttons), 52 weekly emails (one a week) with a new ready-to-share content picture on her topics carrying her GoDesi QR code, first-year hosting and domain free (from year 2: domain $19/yr, hosting $100/yr, paid separately), her 5 latest website posts on her GoDesi page by RSS, 2 promo videos (normally $50 each), a featured GoDesi classified, and her 320×100 side banner plus other GoDesi banner spots.",
};

export const INVOICES: Invoice[] = [
  {
    key: "bangle-house-5yr-dbc3bd8d8603",
    client: "Bangle House — Iselin NJ",
    email: "banglehousenj@gmail.com",
    title: "GoDesi Partnership — 5 years of marketing for $500 + 2 free New Year's Eve tickets",
    description:
      "One payment of $500 for 5 years (2026–2031): featured Premium GoDesi page and sidebar banner with QR code, GoDesi daily emails and social posts, plus 2 complimentary tickets to the GoDesi New Year's Eve party this year.",
    amountMinor: 50000,
  },
  {
    key: "preet-jewelers-5yr-8d41c7e2b9a6",
    client: "Preet Jewelers — Iselin NJ",
    email: "info@preetjewelers.com",
    title: "GoDesi Partnership — 5 years of marketing for $500 + 2 free New Year's Eve tickets",
    description:
      "One payment of $500 for 5 years (2026–2031): featured Premium GoDesi page and sidebar banner with QR code, GoDesi daily emails and social posts, plus 2 complimentary tickets to the GoDesi New Year's Eve party this year.",
    amountMinor: 50000,
  },
  {
    key: "nakula-premium-3f7a2c91d0e4",
    ...NAKULA,
    title: "GoDesi Premium — $100 a year, renews automatically",
    description:
      "Premium membership, featured astrologer page on GoDesi, astrology + sidebar banner ads, featured classified and GoDesi News Desk story.",
    amountMinor: 10000,
    renewsYearly: true,
  },
  {
    key: "preet-jewelers-videos-5b1e9c27a4d3",
    client: "Preet Jewelers — Iselin NJ",
    email: "info@preetjewelers.com",
    title: "4 AI promo videos ($50 each) + GoDesi Premium listing for 1 year",
    description:
      "Four 10-second AI videos of Preet Jewelers' collections and offers for Instagram Reels, YouTube Shorts, WhatsApp and the GoDesi page, plus the featured Premium GoDesi page and sidebar banner for 1 year.",
    amountMinor: 20000,
  },
  {
    key: "preet-jewelers-fff36349d174",
    client: "Preet Jewelers — Iselin NJ",
    email: "info@preetjewelers.com",
    title: "GoDesi Premium listing — $100 a year, renews automatically",
    description:
      "Featured Premium GoDesi page for Preet Jewelers (1373 Oak Tree Rd, Iselin NJ) with header photo, website, Instagram and Facebook, plus a sidebar banner ad shown to GoDesi visitors. Renews every year until you cancel.",
    amountMinor: 10000,
    renewsYearly: true,
  },
  {
    key: "chic-shagun-6ccbcd7a494a",
    client: "Chic Shagun — One Stop Wedding & Gift Store, Iselin NJ",
    email: "chicshagun@gmail.com",
    title: "GoDesi Premium listing — $100 a year, renews automatically",
    description:
      "Featured Premium GoDesi page for Chic Shagun (63 Middlesex Ave, Iselin NJ) with YouTube videos, Instagram and Facebook, plus a sidebar banner ad shown to GoDesi visitors. Renews every year until you cancel.",
    amountMinor: 10000,
    renewsYearly: true,
  },
  {
    key: "nakula-3025fb37f5cf",
    ...NAKULA,
    title: "Website + daily astrology page — 1st half (50%) to start",
    amountMinor: 64950,
  },
  {
    key: "nakula-6abca4d35dd8",
    ...NAKULA,
    title: "Website + daily astrology page — 2nd half (50%) on completion",
    amountMinor: 64950,
  },
  {
    key: "dr-gurudeva-e440776bfb5a",
    client: "Dr. Gurudeva — Indian Vedic Astrologer",
    email: "doctor_deva@yahoo.com",
    title: "GoDesi Premium — 1-year package (Nov 2026 – Nov 2027)",
    description:
      "$500 package for $100: Premium membership, Featured astrologer page, astrology + sidebar banner ads, gemstones classified and GoDesi News Desk story. Renews Nov 25, 2027.",
    amountMinor: 10000,
  },
  {
    key: "master-lakshman-0b09bc7020fc",
    client: "Pandit Lakshman Ji — Astrologer & Psychic Healer",
    email: "astrologerlakshman9@gmail.com",
    title: "GoDesi Premium — $100 a year, renews automatically",
    description:
      "Premium membership, Featured astrologer page, astrology + sidebar banner ads, featured classified, 5 gigs and GoDesi News Desk story.",
    amountMinor: 10000,
    renewsYearly: true,
  },
  {
    key: "pandit-lakshman-cea49a8a968b",
    client: "Pandit Lakshman Ji — Astrologer & Psychic Healer",
    email: "astrologerlakshman9@gmail.com",
    title: "GoDesi Premium 1-year package + astrolakshmanji.com website redesign",
    description:
      "Package deal offered Nov 26, 2026 only: the $200 Premium package (Featured astrologer page, banner ads, featured classified, 5 gigs, News Desk story) plus a full redesign of astrolakshmanji.com (normally $999; $499 holiday price) and NYE party promotion. Total $500.",
    amountMinor: 50000,
  },
  {
    key: "renu-grm-ee183b7a6e65",
    ...RENU,
    title: "GRM Advisory website + marketing package — 1st half (50%) to start",
    amountMinor: 25000,
  },
  {
    key: "renu-grm-f19a55668c99",
    ...RENU,
    title: "GRM Advisory website + marketing package — 2nd half (50%) on completion",
    amountMinor: 25000,
  },
];

export function findInvoice(key: string | null | undefined) {
  return INVOICES.find((invoice) => invoice.key === key) ?? null;
}

const LIVE_SUBSCRIPTION = new Set(["active", "trialing", "past_due", "unpaid"]);

/** Whether this installment is already paid (or billed yearly), so a reopened link can't charge it twice. */
export async function invoicePaid(key: string) {
  if (!stripeEnabled()) return false;
  const stripe = getStripe();
  const found = await stripe.paymentIntents.search({
    query: `metadata['invoiceKey']:'${key}' AND status:'succeeded'`,
    limit: 1,
  });
  if (found.data.length > 0) return true;
  if (!findInvoice(key)?.renewsYearly) return false;
  const subs = await stripe.subscriptions.search({
    query: `metadata['invoiceKey']:'${key}'`,
    limit: 10,
  });
  return subs.data.some((sub) => LIVE_SUBSCRIPTION.has(sub.status));
}

export function usdMinor(amountMinor: number) {
  return `$${(amountMinor / 100).toLocaleString("en-US", { minimumFractionDigits: amountMinor % 100 ? 2 : 0 })}`;
}

/** Stripe holds the payment; this tells the GoDesi team and thanks the client. */
export async function notifyInvoicePaid(session: {
  id: string;
  amount_total: number | null;
  customer_email?: string | null;
  customer_details?: { email?: string | null } | null;
  metadata?: Record<string, string> | null;
}) {
  const invoice = findInvoice(session.metadata?.invoiceKey);
  const title = invoice
    ? `${invoice.client} — ${invoice.title}`
    : (session.metadata?.invoiceKey ?? "invoice");
  const paid = usdMinor(session.amount_total ?? 0);
  const email =
    session.customer_details?.email ??
    session.customer_email ??
    invoice?.email ??
    "";

  await sendEmail({
    to: SITE.supportEmail,
    subject: `Paid ${paid}: ${title}`,
    html: shell(
      "Invoice paid",
      `<p><b>${escapeHtml(title)}</b></p><p>Paid: <b>${paid}</b><br/>Email: ${escapeHtml(email || "—")}<br/>Stripe: ${escapeHtml(session.id)}</p>`,
    ),
    ...(email ? { replyTo: email } : {}),
  });
  if (email && invoice) {
    await sendEmail({
      to: email,
      subject: `Thank you — we received your ${paid} payment`,
      html: shell(
        "Thank you for your payment",
        `<p>We received your <b>${paid}</b> payment for: ${escapeHtml(invoice.title)}.</p>
        <p>${escapeHtml(invoice.description)}</p>
        <p>Questions? Call or WhatsApp Anil at (732) 983-7958, or reply to this email.</p>`,
      ),
      replyTo: SITE.alertsEmail,
    });
  }
}
