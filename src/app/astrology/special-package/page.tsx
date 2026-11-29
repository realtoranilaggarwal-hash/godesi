import type { Metadata } from "next";
import Link from "next/link";
import { AstrologerBanners } from "@/components/Banners";
import { PartnerPackageForm } from "@/components/advertise/PartnerPackageForm";
import { AD_PLACEMENTS, adPrice } from "@/lib/ads";
import { NYE_PARTY_URL, nyePrices } from "@/lib/nyePrices";
import { PARTNER_HOSTING_NOTE, astrologerPackage } from "@/lib/partnerPackage";
import { PLANS } from "@/lib/plans";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  const pkg = astrologerPackage();
  return {
    title: pkg.includesNye
      ? `Astrologer Special Package — website, Featured profile, banners and New Year's Eve exposure for $${pkg.priceUsd}`
      : `Astrologer Special Package — website, Featured profile and banners for $${pkg.priceUsd}`,
    description: pkg.includesNye
      ? "For astrologers, pandits and jyotish services: a lead-generating website, a Featured GoDesi profile, banners on astrology pages and across GoDesi for 12 months, and your logo on the New Year's Eve supporters banner."
      : "For astrologers, pandits and jyotish services: a lead-generating website, a Featured GoDesi profile and banners on astrology pages and across GoDesi for 12 months.",
    alternates: { canonical: "/astrology/special-package" },
  };
}

/** Logo, photo and website on the party's supporters banner, as priced on the partnership proposal. */
const SUPPORTERS_BANNER_VALUE = 300;

const usd = (amount: number) =>
  `$${Math.round(amount).toLocaleString("en-US")}`;

export default async function AstrologerPackagePage({
  searchParams,
}: {
  searchParams: { paid?: string };
}) {
  const pkg = astrologerPackage();
  const prices = await nyePrices();
  const nyeRows = [
    {
      item: "Your logo, photo and website on the New Year's Eve supporters banner",
      value: SUPPORTERS_BANNER_VALUE,
    },
    {
      item: `2 New Year's Eve party tickets (2 × ${usd(prices.adult)})`,
      value: prices.adult * 2,
    },
  ];
  const rows = [
    {
      item: "AI lead-generating website with an enquiry form",
      value: WEBSITE_OFFER.priceUsd,
    },
    { item: "Website hosting for 1 year", value: WEBSITE_OFFER.yearlyUsd },
    {
      item: "Featured GoDesi profile for 1 year",
      value: PLANS.PREMIUM.terms.YEAR?.usd ?? 100,
    },
    {
      item: "Astrologer banner on every astrology page, 12 months",
      value: adPrice(AD_PLACEMENTS.ASTRO, "USD", 12),
    },
    {
      item: "Small banner on every GoDesi page, 12 months",
      value: adPrice(AD_PLACEMENTS.MOBILE, "USD", 12),
    },
    {
      item: "Sidebar banner on category, search, news and events pages, 12 months",
      value: adPrice(AD_PLACEMENTS.SIDEBAR, "USD", 12),
    },
    ...(pkg.includesNye ? nyeRows : []),
  ];
  const retail = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <div className="flex justify-center gap-6">
      <AstrologerBanners />
      <div className="min-w-0 max-w-3xl flex-1 space-y-5">
        {searchParams.paid === pkg.tier ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-black">
              🎉 Payment received. Welcome to GoDesi!
            </p>
            <p className="mt-1">
              We&apos;ve emailed your receipt. Our team will call you within 1–2
              business days to collect your logo, photos and details for your
              website and banners.
            </p>
          </div>
        ) : null}
        <section className="rounded-3xl bg-gradient-to-r from-indigo-700 via-violet-600 to-fuchsia-600 px-5 py-6 text-white sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
            Astrologer special package
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            {pkg.includesNye
              ? "Get clients all year: your website, Featured profile, banners across GoDesi and New Year's Eve exposure 🔮"
              : "Get clients all year: your website, Featured profile and banners across GoDesi 🔮"}
          </h1>
          <p className="mt-2 max-w-2xl text-white/90">
            One payment of {usd(pkg.priceUsd)} covers 12 months. For
            astrologers, pandits, jyotish and Vastu services.
          </p>
          <a
            href="#pay"
            className="mt-4 inline-block rounded-xl bg-amber-300 px-4 py-2 text-sm font-bold text-violet-900"
          >
            💳 Get the package for {usd(pkg.priceUsd)}
          </a>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-black text-slate-900">What you get</h2>
          <ul className="mt-2 space-y-2 text-sm text-slate-700">
            <li>
              💻 <b>Your own lead-generating website</b>: Home, About, Services,
              Gallery and Contact pages with an enquiry form, so clients can
              book readings.{" "}
              <Link
                href="/website/examples"
                className="font-bold text-violet-700 underline"
              >
                See examples →
              </Link>
            </li>
            <li>
              ⭐ <b>Featured GoDesi profile</b>: gold placement in the directory
              and search, and access to the people asking for astrologers.
            </li>
            <li>
              🔮 <b>Astrologer banner</b> on every horoscope, Panchang, Kundli
              and astrology guide page, seen by people already looking for an
              astrologer.
            </li>
            <li>
              📣 <b>Banners all over GoDesi</b>: a small banner on every page
              and a sidebar banner on category, search, news and events pages.
            </li>
            {pkg.includesNye ? (
              <li>
                🎆 <b>New Year&apos;s Eve exposure</b>: your logo, photo and
                website on the supporters banner of the Grand New Year&apos;s
                Eve Party 2027, plus 2 party tickets.{" "}
                <a
                  href={NYE_PARTY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-violet-700 underline"
                >
                  See the party ↗
                </a>
              </li>
            ) : null}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-black text-slate-900">Value</h2>
          <table className="mt-2 w-full text-left text-sm">
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.item}
                  className="border-b border-slate-100 align-top"
                >
                  <td className="break-words py-1.5 pr-3 text-slate-700">
                    {row.item}
                  </td>
                  <td className="whitespace-nowrap py-1.5 text-right font-semibold text-slate-700">
                    {usd(row.value)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-b border-slate-200">
                <td className="py-1.5 pr-3 font-bold text-slate-900">
                  Total value
                </td>
                <td className="py-1.5 text-right font-bold text-slate-500 line-through">
                  {usd(retail)}
                </td>
              </tr>
              <tr>
                <td className="py-1.5 pr-3 font-black text-slate-900">
                  Special package price
                </td>
                <td className="whitespace-nowrap py-1.5 text-right text-xl font-black text-amber-700">
                  {usd(pkg.priceUsd)}
                </td>
              </tr>
            </tfoot>
          </table>
          <p className="mt-2 text-xs text-slate-500">{PARTNER_HOSTING_NOTE}</p>
        </section>

        <section
          id="pay"
          className="scroll-mt-24 rounded-2xl border-2 border-amber-400 bg-white p-4 shadow-sm sm:p-5"
        >
          <h2 className="font-black text-slate-900">
            Pay {usd(pkg.priceUsd)} and get started
          </h2>
          <p className="mb-3 mt-1 text-sm text-slate-600">
            After you pay, we call you within 1–2 business days to collect your
            logo, photos and details.
          </p>
          <PartnerPackageForm
            tiers={[
              {
                tier: pkg.tier,
                label: pkg.name,
                priceUsd: pkg.priceUsd,
              },
            ]}
          />
        </section>

        <p className="text-sm text-slate-600">
          Questions? Call or text Anil at{" "}
          <a href="tel:+17328778585" className="font-bold underline">
            732-877-8585
          </a>
          .{" "}
          <Link
            href="/astrology/why-astrologers-should-be-on-godesi"
            className="font-bold text-violet-700 underline"
          >
            Why every astrologer should be on GoDesi →
          </Link>
        </p>
      </div>
    </div>
  );
}
