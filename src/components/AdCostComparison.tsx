import { AD_PLACEMENTS, AD_SLOT_ORDER } from "@/lib/ads";
import { Card } from "@/components/ui";

type Row = {
  name: string;
  model: string;
  /** Cost of 1,000 ad views in USD, as a [low, high] range. */
  cpm: [number, number] | null;
  note: string;
  source?: { label: string; href: string };
};

// Search ads charge per click, so 1,000 views cost CPC × CTR × 1,000.
const GOOGLE_CPC = 5.26;
const GOOGLE_CTR = 0.0666;
const BING_CPC = 1.54;
const BING_CTR = 0.0283;
const GOOGLE_CPM = GOOGLE_CPC * GOOGLE_CTR * 1000;
const FACEBOOK_CPM: [number, number] = [10, 15];

const banners = AD_SLOT_ORDER.filter((slot) => slot !== "WALL").map(
  (slot) => AD_PLACEMENTS[slot],
);
const godesiCpm: [number, number] = [
  Math.min(...banners.map((placement) => placement.cpmUsd)),
  Math.max(...banners.map((placement) => placement.cpmUsd)),
];

const ROWS: Row[] = [
  {
    name: "Google Search ads",
    model: `Pay per click — about $${GOOGLE_CPC} a click`,
    cpm: [GOOGLE_CPM, GOOGLE_CPM],
    note: `Average $${GOOGLE_CPC} per click at a ${(GOOGLE_CTR * 100).toFixed(2)}% click rate (US, all industries).`,
    source: {
      label: "WordStream / LocaliQ 2025 benchmarks",
      href: "https://www.wordstream.com/blog/2025-google-ads-benchmarks",
    },
  },
  {
    name: "Bing (Microsoft) ads",
    model: `Pay per click — about $${BING_CPC} a click`,
    cpm: [BING_CPC * BING_CTR * 1000, BING_CPC * BING_CTR * 1000],
    note: `Average $${BING_CPC} per click at a ${(BING_CTR * 100).toFixed(2)}% click rate — WordStream's last Bing-only figures.`,
    source: {
      label: "WordStream Bing benchmarks",
      href: "https://www.wordstream.com/blog/ws/2017/11/06/bing-ads-performance-benchmarks",
    },
  },
  {
    name: "Facebook / Instagram",
    model: "Pay per 1,000 views, by auction",
    cpm: FACEBOOK_CPM,
    note: "Typical US reach campaigns run $10–15 per 1,000 views, more around holidays.",
    source: {
      label: "Affect Group, US Meta CPM 2025",
      href: "https://affectgroup.com/blog/meta-ads-cpm-in-the-us-2025-benchmarks-for-facebook-and-instagram/",
    },
  },
  {
    name: "Sulekha",
    model: "Listing badge from $10 / 30 days, or pay per lead",
    cpm: null,
    note: "Views are not published or guaranteed — Sulekha says a badge ad may move down as new ads are added. Lead prices are shown only inside their app.",
    source: {
      label: "Sulekha badge plans",
      href: "https://localservices.sulekha.com/sulekha-badges",
    },
  },
  {
    name: "GoDesi banners",
    model: "Prepaid pack of views — your banner stops when they're delivered",
    cpm: godesiCpm,
    note: "Pack rates per placement; monthly bookings are also available. Every view is a desi visitor on a desi site, counted live in your dashboard.",
  },
];

function viewsPerDollar(cpm: number) {
  return Math.round(1000 / cpm);
}

function range([low, high]: [number, number], format: (n: number) => string) {
  const a = format(low);
  const b = format(high);
  return a === b ? a : `${a}–${b}`;
}

const money = (n: number) => `$${n < 10 ? n.toFixed(2) : Math.round(n)}`;
const best = viewsPerDollar(godesiCpm[0]);
const worst = viewsPerDollar(godesiCpm[1]);
const times = (godesi: number, other: number) =>
  Math.max(1, Math.round(godesi / viewsPerDollar(other)));

/** Views per dollar on GoDesi next to the ad platforms desi businesses usually try. */
export function AdCostComparison() {
  return (
    <Card id="compare">
      <h2 className="text-lg font-bold">
        Views per dollar: GoDesi vs Google, Bing, Facebook and Sulekha
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        What $1 buys in ad views, using each platform&rsquo;s published
        averages (US, USD).
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="py-2 pr-3">Platform</th>
              <th className="hidden py-2 pr-3 sm:table-cell">How you pay</th>
              <th className="py-2 pr-3">Cost per 1,000 views</th>
              <th className="py-2">Views per $1</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ROWS.map((row) => {
              const godesi = row.cpm === godesiCpm;
              const perDollar = row.cpm
                ? ([viewsPerDollar(row.cpm[1]), viewsPerDollar(row.cpm[0])] as [
                    number,
                    number,
                  ])
                : null;
              return (
                <tr
                  key={row.name}
                  className={godesi ? "bg-emerald-50 font-semibold" : ""}
                >
                  <td className="py-3 pr-3 align-top">
                    <p className="text-slate-900">{row.name}</p>
                    <p className="mt-0.5 text-xs text-slate-700 sm:hidden">
                      {row.model}
                    </p>
                    <p className="mt-0.5 text-xs font-normal text-slate-500">
                      {row.note}
                      {row.source ? (
                        <>
                          {" "}
                          <a
                            href={row.source.href}
                            rel="nofollow noopener"
                            target="_blank"
                            className="text-indigo-600 hover:underline"
                          >
                            {row.source.label}
                          </a>
                        </>
                      ) : null}
                    </p>
                  </td>
                  <td className="hidden py-3 pr-3 align-top text-slate-700 sm:table-cell">
                    {row.model}
                  </td>
                  <td className="whitespace-nowrap py-3 pr-3 align-top text-slate-900">
                    {row.cpm ? range(row.cpm, money) : "N/A"}
                  </td>
                  <td className="whitespace-nowrap py-3 align-top">
                    {perDollar ? (
                      <>
                        <p className="text-slate-900">
                          {range(perDollar, (n) => n.toLocaleString())}
                        </p>
                        <div className="mt-1 h-2 w-full max-w-[160px] rounded-full bg-slate-100">
                          <div
                            className={`h-2 rounded-full ${godesi ? "bg-emerald-500" : "bg-slate-400"}`}
                            style={{
                              width: `${Math.max(2, (perDollar[1] / best) * 100)}%`,
                            }}
                          />
                        </div>
                      </>
                    ) : (
                      <p className="text-slate-500">Unknown</p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-sm text-slate-700">
        A dollar on GoDesi buys about{" "}
        <strong>
          {worst}–{best} views
        </strong>{" "}
        — at least {times(worst, GOOGLE_CPM)}× Google Search and{" "}
        {times(worst, FACEBOOK_CPM[0])}–{times(best, FACEBOOK_CPM[1])}×
        Facebook, and every one of them is in front of the desi community
        rather than everyone in your zip code.
      </p>
      <p className="mt-2 text-xs text-slate-500">
        Competitor figures are third-party averages, read December 2026, and
        vary by industry, city and season — check them for your own business.
        Search ads are priced per click, so their cost per 1,000 views is the
        click price × click rate × 1,000. Google&rsquo;s display network (banners
        on partner sites) averages about $2.54 per 1,000 views (
        <a
          href="https://admanage.ai/blog/google-display-network-cpm"
          rel="nofollow noopener"
          target="_blank"
          className="text-indigo-600 hover:underline"
        >
          Pixis 2025
        </a>
        ), close to our rates, but those views land on any site and any visitor.
      </p>
    </Card>
  );
}
