import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { PrintButton } from "@/components/PrintButton";
import { SocialGrowthServices } from "@/components/social/SocialGrowthServices";
import { OneTimePromoBanner } from "@/components/advertise/OneTimePromoBanner";
import {
  CollapsibleAddOnSection,
  CollapsibleTierBody,
  MobileBestDealScroll,
} from "@/components/advertise/MobileProposalEnhancer";
import { PartnerPackageForm } from "@/components/advertise/PartnerPackageForm";
import { AD_PLACEMENTS, adPrice } from "@/lib/ads";
import { NYE_PARTY_URL, NYE_SLUG, nyePrices } from "@/lib/nyePrices";
import {
  isValidPartnerPromoCode,
  normalizePartnerPromoCode,
  PARTNER_HOSTING_NOTE,
  PARTNER_LED_SCREEN_ADDON_USD,
  PARTNER_LED_SCREEN_IMAGE,
  PARTNER_PROMO_CODE,
  PARTNER_PROMO_CODES,
  PARTNER_PROMO_LIMIT,
  partnerPackageFor,
  partnerPackages,
} from "@/lib/partnerPackage";
import {
  computeRisingPromoPriceUsd,
  extractClientIp,
  getOrStartPartnerPromoLock,
} from "@/lib/partnerPromoLock";
import { PLANS } from "@/lib/plans";
import { SITE } from "@/lib/site";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";

/** Marketing Shop code offered to partners; the Coupon row is created in /admin/coupons (scope SHOP, $50 off). */
const SHOP_NYE_COUPON = "NYE50";

export const dynamic = "force-dynamic";
export function generateMetadata({
  searchParams,
}: {
  searchParams: { code?: string };
}): Metadata {
  const promoActive = isValidPartnerPromoCode(searchParams?.code);
  const { starter, premium } = partnerPackages(new Date(), promoActive ? PARTNER_PROMO_CODE : undefined);
  const promo = partnerPackages(new Date(), PARTNER_PROMO_CODE);
  const prices = `$${starter.priceUsd.toLocaleString("en-US")} Starter & $${premium.priceUsd.toLocaleString("en-US")} Premium`;
  const promoNote =
    promo.starter.originalPriceUsd && promo.premium.originalPriceUsd
      ? ` New Year's Eve special: use code ${PARTNER_PROMO_CODE} for $${promo.starter.priceUsd} Starter (reg. $${promo.starter.originalPriceUsd}) or $${promo.premium.priceUsd.toLocaleString("en-US")} Premium (reg. $${promo.premium.originalPriceUsd.toLocaleString("en-US")}) — limited to the first ${PARTNER_PROMO_LIMIT} partners.`
      : "";
  return starter.includesNye
    ? {
        title: `GoDesi Elite Partnership + New Year's Eve Sponsorship — ${prices}`,
        description: `One partnership, multiple opportunities: the $${starter.priceUsd} Starter Partnership (Elite interview, membership, DesiWho'sWho.com listing, 10-second video, 320×100 banner for 12 months, AI website, 2 New Year's Eve tickets) and the $${premium.priceUsd.toLocaleString("en-US")} Premium Partnership (everything in Starter plus a VIP table for 10 guests and sponsor recognition at Royal Albert Palace).${promoNote}`,
      }
    : {
        title: `GoDesi Elite Partnership — ${prices}`,
        description: `The $${starter.priceUsd} Starter Partnership: Elite interview, membership, DesiWho'sWho.com listing, 10-second video, 320×100 banner for 12 months and an AI website.`,
      };
}

const PHONE = "732-877-8585";
const PHONE_HREF = "tel:+17328778585";
const NYE_TICKETS_URL = `${NYE_PARTY_URL}/events/grand-new-years-eve-party-2027#tickets`;
const SALES_MAILTO = (subject: string) =>
  `mailto:${SITE.salesEmail}?subject=${encodeURIComponent(subject)}`;

/** Premium's VIP table value: $1,500 through Dec 15 (Eastern), $2,500 after. */
const VIP_TABLE_VALUE = { early: 1500, regular: 2500, earlyEnds: new Date("2026-12-16T05:00:00Z") };
const SUPPORTERS_BANNER_VALUE = 300;
const PROMO_VIDEO_VALUE = 50;

/** Prints only the proposal: site chrome, side banners and widgets are hidden. */
const PRINT_CSS = `
  @media print {
    body > *:not(main) { display: none !important; }
    main > *:not(:has(#partner-proposal)) { display: none !important; }
    main > div > *:not(:has(#partner-proposal)):not(#partner-proposal) { display: none !important; }
    main aside { display: none !important; }
    main, main :has(#partner-proposal) { display: block !important; padding: 0 !important; margin: 0 !important; max-width: none !important; }
    body { background: #fff !important; padding: 0 !important; }
    #partner-proposal { max-width: none !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    @page { margin: 12mm; }
  }
`;

const usd = (amount: number) => `$${Math.round(amount).toLocaleString("en-US")}`;

/** A "see what you get" link after a benefit; external links open in a new tab. */
function SeeLink({ href, children }: { href: string; children: React.ReactNode }) {
  const className = "whitespace-nowrap font-bold text-blue-700 underline hover:text-blue-900";
  return href.startsWith("http") ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children} ↗
    </a>
  ) : (
    <Link href={href} className={className}>
      {children} →
    </Link>
  );
}

const STARTER_BENEFITS: React.ReactNode[] = [
  <>
    Professional business interview conducted by our team (GoDesi Elite feature) —{" "}
    <SeeLink href="/desi-elite">see Elite features</SeeLink>
  </>,
  <>
    GoDesi Elite membership and featured business profile —{" "}
    <SeeLink href="/upgrade">what&apos;s included</SeeLink>
  </>,
  <>
    Directory listing on <SeeLink href="https://desiwhoswho.com">DesiWho&apos;sWho.com</SeeLink>
  </>,
  "Professionally produced 10-second promotional video",
  <>
    320 × 100 pixel side banner advertisement for 12 months —{" "}
    <SeeLink href="/advertise">see ad spots</SeeLink>
  </>,
  "Rotational banner exposure on the GoDesi homepage and relevant business category pages",
  <>
    AI-enabled, SEO-friendly business website —{" "}
    <SeeLink href="/website/examples">see examples</SeeLink>
  </>,
];

const PREMIUM_BENEFITS: React.ReactNode[] = [
  <>
    <strong>VIP table for 10 guests</strong> — 8 additional VIP seats (10 total guests including
    the 2 complimentary tickets) — <SeeLink href={NYE_TICKETS_URL}>see the party</SeeLink>
  </>,
  <>
    Company logo, picture and website on the New Year&apos;s Eve event supporters banner —{" "}
    <SeeLink href={`${NYE_PARTY_URL}/sponsors`}>see sponsors</SeeLink>
  </>,
  "Personalized company placard displayed on your sponsored table",
  "VIP seating for 10 guests",
  "Personalized 10% ticket discount code for your clients and business associates",
  "Additional event sponsor recognition",
];

const HIGHLIGHTS = [
  { icon: "📈", label: "Increase Visibility" },
  { icon: "🤝", label: "Build Credibility" },
  { icon: "👥", label: "Network with Clients & Community" },
  { icon: "📣", label: "Year-Round Marketing" },
  { icon: "💻", label: "Professional Online Presence" },
];

type ValueRow = { item: string; value: number | null };

function Check({ tone }: { tone: "blue" | "red" }) {
  return (
    <span
      aria-hidden
      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-black text-white ${
        tone === "blue" ? "bg-blue-800" : "bg-red-700"
      }`}
    >
      ✓
    </span>
  );
}

function Benefits({ items, tone }: { items: React.ReactNode[]; tone: "blue" | "red" }) {
  return (
    <ul className="space-y-2 text-sm text-slate-800 print:space-y-1 print:text-xs">
      {items.map((item, index) => (
        <li key={index} className="flex min-w-0 items-start gap-2">
          <Check tone={tone} />
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ValueTable({
  title,
  rows,
  price,
  originalPrice,
}: {
  title: React.ReactNode;
  rows: ValueRow[];
  price: number;
  originalPrice?: number;
}) {
  const retail = rows.reduce((sum, row) => sum + (row.value ?? 0), 0);
  const savings = retail - price;
  const unpriced = rows.filter((row) => row.value === null).length;
  return (
    <div className="min-w-0 break-inside-avoid rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:shadow-none">
      <h3 className="font-black text-slate-900">{title}</h3>
      <table className="mt-2 w-full text-left text-sm print:text-xs">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <th className="py-1.5 pr-3">Service</th>
            <th className="py-1.5 text-right">Value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.item} className="border-b border-slate-100 align-top">
              <td className="break-words py-1.5 pr-3 text-slate-700">{row.item}</td>
              <td className="whitespace-nowrap py-1.5 text-right font-semibold text-slate-700">
                {row.value === null ? (
                  <span className="text-xs font-bold uppercase text-emerald-700">Included</span>
                ) : (
                  usd(row.value)
                )}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-b border-slate-200">
            <td className="py-1.5 pr-3 font-bold text-slate-900">Combined retail value</td>
            <td className="py-1.5 text-right font-bold text-slate-500 line-through">
              {usd(retail)}
            </td>
          </tr>
          <tr>
            <td className="py-1.5 pr-3 font-black text-slate-900">Partnership price</td>
            <td className="whitespace-nowrap py-1.5 text-right text-xl font-black text-amber-700">
              {originalPrice && originalPrice > price ? (
                <span className="mr-1.5 text-sm font-bold text-slate-400 line-through">
                  {usd(originalPrice)}
                </span>
              ) : null}
              {usd(price)}
            </td>
          </tr>
          {savings >= price * 0.05 ? (
            <tr>
              <td colSpan={2} className="pt-2">
                <span className="inline-block rounded-full bg-emerald-600 px-3 py-1 text-xs font-black text-white">
                  You save {usd(savings)} on the priced services alone
                </span>
              </td>
            </tr>
          ) : unpriced ? (
            <tr>
              <td colSpan={2} className="pt-2 text-xs font-bold text-emerald-700">
                Plus {unpriced} services included that aren&apos;t sold separately
              </td>
            </tr>
          ) : null}
        </tfoot>
      </table>
    </div>
  );
}

export default async function ProposalPage({
  searchParams,
}: {
  searchParams: { paid?: string; tier?: string; code?: string; led?: string };
}) {
  const now = new Date();
  const prices = await nyePrices();
  const paidPackage = searchParams.paid ? partnerPackageFor(searchParams.paid, now) : null;
  const regularPackages = partnerPackages(now);
  const discountedPackages = partnerPackages(now, PARTNER_PROMO_CODE);
  const nye = regularPackages.starter.includesNye;
  const starterSavings = regularPackages.starter.priceUsd - discountedPackages.starter.priceUsd;
  const premiumSavings = regularPackages.premium.priceUsd - discountedPackages.premium.priceUsd;
  const promoOffered = nye && starterSavings > 0 && premiumSavings > 0;
  const promoLock = promoOffered
    ? await getOrStartPartnerPromoLock(PARTNER_PROMO_CODE, extractClientIp(headers()), now)
    : null;
  const elapsedPromoHours = promoLock?.elapsedHours ?? 0;
  const liveStarterPromoUsd = computeRisingPromoPriceUsd(
    discountedPackages.starter.priceUsd,
    regularPackages.starter.priceUsd,
    elapsedPromoHours,
  );
  const livePremiumPromoUsd = computeRisingPromoPriceUsd(
    discountedPackages.premium.priceUsd,
    regularPackages.premium.priceUsd,
    elapsedPromoHours,
  );
  const liveDiscountedPackages = {
    starter:
      liveStarterPromoUsd < regularPackages.starter.priceUsd
        ? { ...discountedPackages.starter, priceUsd: liveStarterPromoUsd }
        : regularPackages.starter,
    premium:
      livePremiumPromoUsd < regularPackages.premium.priceUsd
        ? { ...discountedPackages.premium, priceUsd: livePremiumPromoUsd }
        : regularPackages.premium,
  };
  const promoAvailable = Boolean(
    promoOffered &&
      promoLock?.status === "active" &&
      (liveStarterPromoUsd < regularPackages.starter.priceUsd ||
        livePremiumPromoUsd < regularPackages.premium.priceUsd),
  );
  const urlPromoCode = normalizePartnerPromoCode(searchParams.code);
  const displayPromoCode = urlPromoCode ?? PARTNER_PROMO_CODE;
  const promoActive = promoAvailable && Boolean(urlPromoCode);
  const { starter, premium } = promoActive ? liveDiscountedPackages : regularPackages;
  const showPromoBanner = promoAvailable;
  const codeQuery = promoActive ? `code=${displayPromoCode}&` : "";

  const bannerValue = adPrice(AD_PLACEMENTS.MOBILE, "USD", 12);
  const starterServices: ValueRow[] = [
    { item: "GoDesi Elite interview & feature (1 year)", value: 500 },
    { item: "Featured business profile on GoDesi.com (1 year)", value: PLANS.PREMIUM.terms.YEAR?.usd ?? 100 },
    { item: "320 × 100 side banner, rotating on GoDesi, 12 months", value: bannerValue },
    { item: "AI-enabled, SEO-friendly business website", value: WEBSITE_OFFER.customPriceUsd },
    { item: "DesiWho'sWho.com directory listing", value: null },
    { item: "10-second promotional video", value: PROMO_VIDEO_VALUE },
  ];
  const starterRows: ValueRow[] = nye
    ? [
        ...starterServices,
        { item: `2 New Year's Eve party tickets (2 × ${usd(prices.adult)})`, value: prices.adult * 2 },
      ]
    : starterServices;
  const vipEarly = Date.now() < VIP_TABLE_VALUE.earlyEnds.getTime();
  const premiumRows: ValueRow[] = !nye
    ? starterServices
    : [
        ...starterServices,
        {
          item: vipEarly
            ? `VIP table for 10 guests (your 2 complimentary tickets + 8 additional VIP seats) — till Dec 15, then ${usd(VIP_TABLE_VALUE.regular)}`
            : "VIP table for 10 guests (your 2 complimentary tickets + 8 additional VIP seats)",
          value: vipEarly ? VIP_TABLE_VALUE.early : VIP_TABLE_VALUE.regular,
        },
        { item: "Logo, picture & website on the event supporters banner", value: SUPPORTERS_BANNER_VALUE },
        { item: "Personalized company placard on your table", value: null },
        { item: "Personalized 10% ticket discount code for your clients", value: null },
        { item: "Additional event sponsor recognition", value: null },
      ];

  const starterRetailUsd = starterRows.reduce((sum, row) => sum + (row.value ?? 0), 0);
  const premiumRetailUsd = premiumRows.reduce((sum, row) => sum + (row.value ?? 0), 0);

  const tierOptions = [
    {
      tier: starter.tier,
      label: "Starter Partnership — Elite Marketing + Website",
      priceUsd: regularPackages.starter.priceUsd,
      discountedPriceUsd:
        promoAvailable && discountedPackages.starter.priceUsd < regularPackages.starter.priceUsd
          ? discountedPackages.starter.priceUsd
          : undefined,
    },
    {
      tier: premium.tier,
      label: nye ? "Premium Partnership — Complete Elite + VIP Sponsorship" : "Premium Partnership — Complete Elite",
      priceUsd: regularPackages.premium.priceUsd,
      discountedPriceUsd:
        promoAvailable && discountedPackages.premium.priceUsd < regularPackages.premium.priceUsd
          ? discountedPackages.premium.priceUsd
          : undefined,
    },
  ];

  return (
    <div id="partner-proposal" className="mx-auto max-w-5xl space-y-5">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      {nye ? <MobileBestDealScroll targetId="best-yearly-deal" skip={Boolean(paidPackage)} /> : null}

      {paidPackage ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 print:hidden">
          <p className="font-black">🎉 Payment received — welcome to the {paidPackage.name}!</p>
          <p className="mt-1">
            We&apos;ve emailed your receipt. Our team will call you within 1–2 business days to
            schedule your interview and collect your logo, photos and details.
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-slate-500">
          Share this page with a client, or save it as a PDF to email.
        </p>
        <PrintButton className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 print:hidden">
          🖨️ Download / Print PDF
        </PrintButton>
      </div>

      <header className="rounded-3xl bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 p-6 text-white print:rounded-xl print:p-4 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
          {nye ? "GoDesi Elite Partnership + New Year's Eve Sponsorship" : "GoDesi Elite Partnership"}
        </p>
        <h1 className="mt-2 break-words text-3xl font-black leading-tight sm:text-4xl">
          ONE PARTNERSHIP.{" "}
          <span className="text-amber-300">MULTIPLE OPPORTUNITIES.</span>
        </h1>
        <p className="mt-3 max-w-3xl text-base font-semibold text-slate-100">
          Digital Visibility. Professional Branding. Community Networking. Real-World Connections.
        </p>
        <p className="mt-3 max-w-3xl text-sm text-slate-200">
          A complete marketing, branding and networking solution for attorneys, accountants,
          realtors, mortgage professionals, insurance agents and other business owners — online
          on GoDesi.com all year
          {nye ? (
            <>
              , and in person at our New Year&apos;s Eve party at Royal Albert Palace (Big Ball
              Room, 1050 King Georges Post Rd, Fords, NJ). Party details, DJ and tickets:{" "}
              <a
                href={NYE_PARTY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-amber-300 underline"
              >
                NewYearEvesParty.com ↗
              </a>
            </>
          ) : (
            "."
          )}
        </p>
        <p className="mt-4 text-sm font-bold text-amber-300">
          Call{" "}
          <a href={PHONE_HREF} className="underline">
            {PHONE}
          </a>{" "}
          or email{" "}
          <a href={SALES_MAILTO("GoDesi Elite Partnership")} className="break-all underline">
            {SITE.salesEmail}
          </a>
        </p>
      </header>

      {nye ? (
        <div id="best-yearly-deal" className="scroll-mt-24 space-y-4">
          {showPromoBanner && promoLock ? (
            <OneTimePromoBanner
              promoCode={displayPromoCode}
              firstSeenAtMs={promoLock.firstSeenAt.getTime()}
              serverNowMs={now.getTime()}
              promoActive={promoActive}
              starterBasePromoUsd={discountedPackages.starter.priceUsd}
              starterRegularUsd={regularPackages.starter.priceUsd}
              starterRetailUsd={starterRetailUsd}
              premiumBasePromoUsd={discountedPackages.premium.priceUsd}
              premiumRegularUsd={regularPackages.premium.priceUsd}
              premiumRetailUsd={premiumRetailUsd}
              promoLimit={PARTNER_PROMO_LIMIT}
            />
          ) : null}
          <section className="break-inside-avoid rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-slate-50 to-blue-50/70 p-5 print:rounded-xl print:p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-black text-blue-950 print:text-base">
              Powered by NewYearEvesParty.com + GoDesi.com — Our Best Yearly Deal
            </h2>
            {showPromoBanner ? (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-black text-red-800">
                Only {PARTNER_PROMO_LIMIT} {PARTNER_PROMO_CODE} codes available
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm text-slate-700 print:text-xs">
            Partner once and capture both the New Year&apos;s Eve surge from{" "}
            <a
              href={NYE_PARTY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-blue-800 underline"
            >
              NewYearEvesParty.com
            </a>{" "}
            and year-round local visibility across GoDesi.com — at our lowest pricing of the year
            for the first {PARTNER_PROMO_LIMIT} partners.
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 print:mt-2 print:grid-cols-4 print:gap-2">
            <div className="rounded-xl border border-blue-200/80 bg-white p-3 text-center print:p-2">
              <dt className="text-2xl font-black text-blue-900 print:text-lg">250+</dt>
              <dd className="mt-0.5 text-xs font-semibold text-slate-700">
                Families reached through organic marketing
              </dd>
            </div>
            <div className="rounded-xl border border-blue-200/80 bg-white p-3 text-center print:p-2">
              <dt className="text-2xl font-black text-blue-900 print:text-lg">5 Halls</dt>
              <dd className="mt-0.5 text-xs font-semibold text-slate-700">
                Event traffic across 5 banquet halls
              </dd>
            </div>
            <div className="rounded-xl border border-blue-200/80 bg-white p-3 text-center print:p-2">
              <dt className="text-2xl font-black text-red-700 print:text-lg">800+</dt>
              <dd className="mt-0.5 text-xs font-semibold text-slate-700">
                Expected party guests driven to GoDesi.com
              </dd>
            </div>
            <div className="rounded-xl border border-blue-200/80 bg-white p-3 text-center print:p-2">
              <dt className="text-2xl font-black text-amber-700 print:text-lg">365 Days</dt>
              <dd className="mt-0.5 text-xs font-semibold text-slate-700">
                Year-round marketing on GoDesi.com
              </dd>
            </div>
          </dl>
          </section>
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <section className="flex min-w-0 break-inside-avoid flex-col overflow-hidden rounded-3xl border-4 border-amber-400 bg-white shadow-md print:rounded-xl print:shadow-none">
          <div className="bg-gradient-to-b from-blue-800 to-blue-900 p-5 text-center text-white">
            <h2 className="break-words text-2xl font-black">Starter Partnership</h2>
            <p className="mt-0.5 text-sm font-semibold italic text-blue-100">
              Elite Marketing + Website
            </p>
            <p className="mx-auto mt-3 inline-flex items-baseline gap-2 rounded-xl bg-amber-300 px-6 py-1 text-4xl font-black text-blue-950">
              {starter.originalPriceUsd ? (
                <span className="text-xl font-bold text-blue-950/60 line-through">
                  {usd(starter.originalPriceUsd)}
                </span>
              ) : null}
              <span>{usd(starter.priceUsd)}</span>
            </p>
            {starter.promoCode ? (
              <p className="mt-1 text-xs font-bold text-amber-200">
                With code {starter.promoCode} · Save {usd(starterSavings)}
              </p>
            ) : null}
          </div>
          <CollapsibleTierBody
            label="Starter"
            tone="blue"
            cta={
              <Link
                href={`/advertise/proposal?${codeQuery}tier=${starter.tier}#pay`}
                className="mt-auto block rounded-xl bg-blue-800 px-5 py-3 text-center text-base font-black text-white hover:bg-blue-900 print:hidden"
              >
                💳 Get Starter — {usd(starter.priceUsd)}
              </Link>
            }
          >
            <Benefits items={STARTER_BENEFITS} tone="blue" />
            {nye ? (
              <div className="flex items-center gap-3 rounded-2xl bg-amber-100 p-3">
                <span aria-hidden className="text-3xl">🎟️</span>
                <p className="min-w-0 text-sm text-slate-800">
                  <strong className="block text-base text-slate-900">
                    2 Complimentary New Year&apos;s Eve Tickets
                  </strong>
                  as a valued partner —{" "}
                  <SeeLink href={NYE_TICKETS_URL}>see the party at NewYearEvesParty.com</SeeLink>
                </p>
              </div>
            ) : null}
            {nye ? (
              <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-3 text-xs text-slate-800">
                <strong className="block text-sm text-amber-950">
                  📺 Optional Add-On: +{usd(PARTNER_LED_SCREEN_ADDON_USD)} Ballroom LED Screen Display
                </strong>
                Feature your brand on the giant ballroom LED screen (total{" "}
                <strong>{usd(starter.priceUsd + PARTNER_LED_SCREEN_ADDON_USD)}</strong> with Starter).{" "}
                <Link
                  href={`/advertise/proposal?${codeQuery}tier=${starter.tier}&led=1#pay`}
                  className="font-bold text-blue-800 underline"
                >
                  Select with LED Screen →
                </Link>
              </div>
            ) : null}
          </CollapsibleTierBody>
        </section>

        <section
          id="premium-partnership"
          className="flex min-w-0 scroll-mt-24 break-inside-avoid flex-col overflow-hidden rounded-3xl border-4 border-amber-400 bg-white shadow-md print:rounded-xl print:shadow-none"
        >
          <div className="bg-gradient-to-b from-red-700 to-red-900 p-5 text-center text-white">
            <h2 className="break-words text-2xl font-black">Premium Partnership</h2>
            <p className="mt-0.5 text-sm font-semibold italic text-red-100">
              {nye ? "Complete Elite + VIP Sponsorship" : "Complete Elite"}
            </p>
            <p className="mx-auto mt-3 inline-flex items-baseline gap-2 rounded-xl bg-amber-300 px-6 py-1 text-4xl font-black text-red-900">
              {premium.originalPriceUsd ? (
                <span className="text-xl font-bold text-red-900/60 line-through">
                  {usd(premium.originalPriceUsd)}
                </span>
              ) : null}
              <span>{usd(premium.priceUsd)}</span>
            </p>
            {premium.promoCode ? (
              <p className="mt-1 text-xs font-bold text-amber-200">
                With code {premium.promoCode} · Save {usd(premiumSavings)}
              </p>
            ) : null}
          </div>
          <CollapsibleTierBody
            label="Premium"
            tone="red"
            cta={
              <Link
                href={`/advertise/proposal?${codeQuery}tier=${premium.tier}#pay`}
                className="mt-auto block rounded-xl bg-red-700 px-5 py-3 text-center text-base font-black text-white hover:bg-red-800 print:hidden"
              >
                💳 Get Premium — {usd(premium.priceUsd)}
              </Link>
            }
          >
            {nye ? (
              <>
                <p className="text-sm font-black text-red-700">
                  Everything in the{" "}
                  {starter.originalPriceUsd ? (
                    <>
                      <span className="mr-1 font-semibold text-slate-400 line-through">
                        {usd(starter.originalPriceUsd)}
                      </span>
                      {usd(starter.priceUsd)}
                    </>
                  ) : (
                    usd(starter.priceUsd)
                  )}{" "}
                  package, PLUS:
                </p>
                <Benefits items={PREMIUM_BENEFITS} tone="red" />
                <div className="rounded-2xl bg-red-800 p-3 text-center text-white">
                  <p className="text-xs font-bold uppercase tracking-wide text-amber-300">
                    Total party guests
                  </p>
                  <p className="text-sm">
                    <span className="text-3xl font-black">10</span> (2 complimentary + 8 additional)
                  </p>
                </div>
              </>
            ) : (
              <Benefits items={STARTER_BENEFITS} tone="red" />
            )}
            {nye ? (
              <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-3 text-xs text-slate-800">
                <strong className="block text-sm text-amber-950">
                  📺 Optional Add-On: +{usd(PARTNER_LED_SCREEN_ADDON_USD)} Ballroom LED Screen Display
                </strong>
                Feature your brand on the giant ballroom LED screen (total{" "}
                <strong>{usd(premium.priceUsd + PARTNER_LED_SCREEN_ADDON_USD)}</strong> with Premium).{" "}
                <Link
                  href={`/advertise/proposal?${codeQuery}tier=${premium.tier}&led=1#pay`}
                  className="font-bold text-red-800 underline"
                >
                  Select with LED Screen →
                </Link>
              </div>
            ) : null}
          </CollapsibleTierBody>
        </section>
      </div>

      {nye ? (
        <section
          id="led-screen-addon"
          className="break-inside-avoid overflow-hidden rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white shadow-lg print:rounded-xl print:shadow-none"
        >
        <div className="grid items-center gap-5 p-5 md:grid-cols-[1.1fr_1fr] md:p-6">
          <div className="space-y-3">
            <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-950">
              📺 Giant Ballroom LED Screen Add-On · +{usd(PARTNER_LED_SCREEN_ADDON_USD)}
            </span>
            <h2 className="text-2xl font-black leading-tight sm:text-3xl">
              Put Your Brand on the Giant Ballroom LED Screen
            </h2>
            <p className="text-sm text-slate-200">
              Add high-impact visual exposure in the main ballroom at Royal Albert&apos;s Palace in
              front of 800+ guests all night long. Available for{" "}
              <strong className="text-amber-300">
                +{usd(PARTNER_LED_SCREEN_ADDON_USD)} extra
              </strong>{" "}
              on top of either partnership tier:
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Link
                href={`/advertise/proposal?${codeQuery}tier=${starter.tier}&led=1#pay`}
                className="rounded-2xl border border-blue-400/40 bg-white/10 p-3 transition hover:bg-white/15 print:hidden"
              >
                <span className="block text-xs font-bold uppercase tracking-wide text-blue-200">
                  Basic Starter + LED Screen
                </span>
                <span className="mt-0.5 block text-xl font-black text-amber-300">
                  {usd(starter.priceUsd)} + {usd(PARTNER_LED_SCREEN_ADDON_USD)} ={" "}
                  {usd(starter.priceUsd + PARTNER_LED_SCREEN_ADDON_USD)}
                </span>
                <span className="mt-1 block text-xs font-semibold text-white/90">
                  Select Starter + LED →
                </span>
              </Link>
              <Link
                href={`/advertise/proposal?${codeQuery}tier=${premium.tier}&led=1#pay`}
                className="rounded-2xl border border-amber-400/50 bg-amber-400/15 p-3 transition hover:bg-amber-400/25 print:hidden"
              >
                <span className="block text-xs font-bold uppercase tracking-wide text-amber-200">
                  Premium + LED Screen
                </span>
                <span className="mt-0.5 block text-xl font-black text-amber-300">
                  {usd(premium.priceUsd)} + {usd(PARTNER_LED_SCREEN_ADDON_USD)} ={" "}
                  {usd(premium.priceUsd + PARTNER_LED_SCREEN_ADDON_USD)}
                </span>
                <span className="mt-1 block text-xs font-semibold text-white/90">
                  Select Premium + LED →
                </span>
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border-2 border-amber-300/60 bg-black shadow-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={PARTNER_LED_SCREEN_IMAGE}
              alt="Giant ballroom LED screen display showcasing event sponsors"
              className="h-full max-h-72 w-full object-cover"
            />
          </div>
        </div>
        </section>
      ) : null}

      <ul className="grid break-inside-avoid grid-cols-2 gap-2 rounded-2xl bg-blue-950 p-4 text-center text-white sm:grid-cols-5 print:grid-cols-5 print:p-2">
        {HIGHLIGHTS.map((highlight) => (
          <li key={highlight.label} className="min-w-0 break-words text-sm font-bold print:text-xs">
            <span aria-hidden className="block text-2xl">
              {highlight.icon}
            </span>
            {highlight.label}
          </li>
        ))}
      </ul>

      <section className="space-y-3 print:break-before-page">
        <h2 className="text-xl font-black text-slate-900 print:break-after-avoid">What each package is worth</h2>
        <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
          <ValueTable
            title={
              <>
                Starter Partnership —{" "}
                {starter.originalPriceUsd ? (
                  <>
                    <span className="mr-1 font-semibold text-slate-400 line-through">
                      {usd(starter.originalPriceUsd)}
                    </span>
                    <span className="text-emerald-700">{usd(starter.priceUsd)}</span>
                  </>
                ) : (
                  usd(starter.priceUsd)
                )}
              </>
            }
            rows={starterRows}
            price={starter.priceUsd}
            originalPrice={starter.originalPriceUsd}
          />
          <ValueTable
            title={
              <>
                Premium Partnership —{" "}
                {premium.originalPriceUsd ? (
                  <>
                    <span className="mr-1 font-semibold text-slate-400 line-through">
                      {usd(premium.originalPriceUsd)}
                    </span>
                    <span className="text-emerald-700">{usd(premium.priceUsd)}</span>
                  </>
                ) : (
                  usd(premium.priceUsd)
                )}
              </>
            }
            rows={premiumRows}
            price={premium.priceUsd}
            originalPrice={premium.originalPriceUsd}
          />
        </div>
        <p className="text-xs text-slate-500">
          Values are our regular prices when bought separately: GoDesi Elite interview, Featured
          profile, 12-month small banner, AI website and promotional video
          {nye ? (
            <>
              , VIP table and supporters banner, plus New Year&apos;s Eve tickets at today&apos;s
              prices on the{" "}
              <Link href={`/events/${NYE_SLUG}`} className="underline">
                event page
              </Link>
            </>
          ) : null}
          . Services marked &ldquo;Included&rdquo; aren&apos;t sold separately, so they aren&apos;t
          counted in the retail value. {PARTNER_HOSTING_NOTE}
        </p>
      </section>

      <CollapsibleAddOnSection
        id="add-ons"
        title="Add-ons: social media growth"
        summary="Optional followers, likes, views & shares — tap to expand"
      >
        <div className="space-y-2">
          <h2 className="hidden text-xl font-black text-slate-900 md:block print:block">
            Add-ons: social media growth
          </h2>
          <p className="text-sm text-slate-600">
            Add followers, likes, views or shares to any partnership. Add-ons are ordered and paid
            separately by Venmo, Zelle or phone.
          </p>
          <SocialGrowthServices source="proposal" />
        </div>
      </CollapsibleAddOnSection>

      <CollapsibleAddOnSection
        id="marketing-shop"
        title="Add-ons: marketing items with your logo"
        summary={`Flags, stickers, QR keychains & more ($50 off with ${SHOP_NYE_COUPON}) — tap to expand`}
        className="print:break-inside-avoid"
      >
        <div className="space-y-2 rounded-2xl border-2 border-orange-300 bg-orange-50 p-5">
          <h2 className="hidden text-xl font-black text-slate-900 md:block print:block">
            Add-ons: marketing items with your logo
          </h2>
          <p className="text-sm text-slate-700">
            Pick any items from the{" "}
            <Link href={`/marketing-shop?coupon=${SHOP_NYE_COUPON}#order`} className="font-bold text-orange-700 underline">
              GoDesi Marketing Shop
            </Link>{" "}
            (flags, car stickers, QR keychains, review stands and more) and use coupon code{" "}
            <strong className="rounded bg-white px-1.5 py-0.5 font-mono text-orange-700">{SHOP_NYE_COUPON}</strong> for
            $50 off. We design each item with your logo and include it for New Year.
          </p>
          <p className="text-sm font-bold text-slate-900">
            Only orders placed before Dec 15 are confirmed to get the banner and marketing flyers with your logo.
          </p>
          <Link
            href={`/marketing-shop?coupon=${SHOP_NYE_COUPON}#order`}
            className="inline-block rounded-xl bg-orange-500 px-4 py-2 text-sm font-black text-white hover:bg-orange-600 print:hidden"
          >
            Shop marketing items →
          </Link>
        </div>
      </CollapsibleAddOnSection>

      <section className="break-inside-avoid rounded-2xl border-2 border-amber-400 bg-amber-50/60 p-5 print:rounded-xl print:p-4">
        <h2 className="text-lg font-black text-slate-900">Want a customized sponsorship?</h2>
        <p className="mt-1 text-sm text-slate-700">
          Need more tables, a bigger brand presence or a package built around your business?
          Tell us what you have in mind and we&apos;ll put it together.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          <a
            href={SALES_MAILTO("Customized GoDesi sponsorship inquiry")}
            className="rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700"
          >
            ✉️ Email {SITE.salesEmail}
          </a>
          <a
            href={PHONE_HREF}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            📞 Call {PHONE}
          </a>
        </div>
        <p className="mt-2 hidden text-sm font-bold text-slate-900 print:block">
          Email {SITE.salesEmail} · Call {PHONE} · Secure your partnership at godesi.com/proposal
        </p>
      </section>

      <section
        id="pay"
        className="scroll-mt-24 rounded-2xl border border-amber-300 bg-white p-5 shadow-sm print:hidden"
      >
        <h2 className="text-lg font-black text-slate-900">Secure your partnership online</h2>
        <p className="mb-3 mt-1 text-sm text-slate-600">
          Pick your package, fill this in and pay securely by card. We&apos;ll call you within 1–2
          business days.
        </p>
        <PartnerPackageForm
          key={`${searchParams.tier ?? "starter"}-${searchParams.led === "1" ? "led" : "std"}`}
          tiers={tierOptions}
          defaultTier={searchParams.tier}
          defaultCode={promoActive ? displayPromoCode : ""}
          promoCode={showPromoBanner ? displayPromoCode : undefined}
          validPromoCodes={showPromoBanner ? PARTNER_PROMO_CODES : undefined}
          promoFirstSeenAtMs={promoLock?.firstSeenAt.getTime()}
          serverNowMs={now.getTime()}
          showFiveYearUpgrade
          showLedScreenAddon={nye}
          defaultLedScreen={nye && searchParams.led === "1"}
        />
      </section>
    </div>
  );
}
