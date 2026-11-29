import { WEBSITE_BLOG_POST_PLANS, WEBSITE_OFFER, WEBSITE_YEARLY_COSTS } from "@/lib/websiteOffer";

/** Live sites the GoDesi website team has built, all fed by GoDesi. */
const BUILT_SITES = [
  {
    domain: "anilsellsnj.com",
    what: "Realtor site with daily real estate news and ebooks",
  },
  {
    domain: "newyearevesparty.com",
    what: "Event site selling party tickets online",
  },
  { domain: "masterbedina.com", what: "Astrologer and spiritualist" },
  { domain: "apsaraboutique.com", what: "Indian fashion boutique" },
  { domain: "oaktreebazaar.com", what: "Oak Tree Road shops and food guide" },
  { domain: "djs.wiki", what: "Desi DJs directory" },
  { domain: "samirxvc.com", what: "DJ booking website" },
  { domain: "diwali.cc", what: "Diwali, Navratri and Holi events finder" },
  { domain: "desinewspaper.com", what: "Community news site" },
  { domain: "desiwhoswho.com", what: "Desi who's who in America" },
  { domain: "matchdesi.com", what: "Friends and hobby partners" },
  { domain: "tutorpandit.com", what: "Tutors and classes marketplace" },
  { domain: "vdorental.com", what: "Property and rental management" },
  { domain: "vylla.in", what: "Real estate agents and projects in India" },
  { domain: "flippurchase.com", what: "Sell your home fast or list for 1%" },
  { domain: "refiyourloans.com", what: "Home refinance guide" },
  { domain: "futurefinanceplanning.com", what: "IUL and mortgage protection" },
  { domain: "lifeinsuranceagents.org", what: "Financial services careers" },
  { domain: "401kexposed.com", what: "401(k) crash-test calculator" },
  { domain: "whyuserealtor.com", what: "Home buying and selling guides" },
  { domain: "vsellhome.com", what: "Pay-what-you-think home selling" },
  { domain: "njfind.com", what: "Real estate, mortgage and insurance hub" },
  { domain: "path2india.com", what: "India services partner" },
  { domain: "brewhous.com", what: "Brewery design and build" },
  { domain: "dhakadbeer.com", what: "Beer brand launch page" },
  { domain: "garmentssourcing.com", what: "B2B garment sourcing" },
  { domain: "solarfranchisebusiness.com", what: "Solar industry marketplace" },
  { domain: "gapodi.com", what: "Community fun site" },
  { domain: "socialdada.com", what: "Find a web professional" },
  { domain: "amusedomains.com", what: "Domains for your brand" },
];

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export function WebsiteExamples() {
  return (
    <section
      id="examples"
      className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <h2 className="text-2xl font-black text-slate-900">Websites we built</h2>
      <p className="mt-1 text-sm text-slate-600">
        {BUILT_SITES.length} live websites, all built by the GoDesi team. Tap any one to open it.
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-3">
        {BUILT_SITES.map((site) => (
          <li key={site.domain}>
            <a
              href={`https://${site.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block h-full rounded-xl border border-slate-200 px-2 py-1.5 hover:border-indigo-300 hover:bg-indigo-50 sm:px-3 sm:py-2"
            >
              <span className="block text-xs font-bold text-indigo-700 [overflow-wrap:anywhere] sm:text-sm">
                {site.domain}
              </span>
              <span className="block text-[11px] leading-tight text-slate-600 sm:text-xs">
                {site.what}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function WebsiteYearlyCosts() {
  const total = WEBSITE_YEARLY_COSTS.reduce((sum, item) => sum + item.usd, 0);
  return (
    <section
      id="yearly"
      className="scroll-mt-24 rounded-3xl border-2 border-emerald-300 bg-emerald-50 p-5 sm:p-6"
    >
      <h2 className="text-2xl font-black text-slate-900">What it costs each year</h2>
      <p className="mt-1 text-sm text-slate-700">
        After your {usd(WEBSITE_OFFER.customPriceUsd)} website is built, these are the only yearly
        costs.
      </p>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {WEBSITE_YEARLY_COSTS.map((item) => (
            <tr key={item.name} className="border-b border-emerald-200 align-top">
              <td className="py-1.5 pr-3">
                <span className="font-semibold text-slate-800">{item.name}</span>
                <span className="block text-xs text-slate-600">{item.detail}</span>
              </td>
              <td className="py-1.5 text-right font-bold text-slate-800">{usd(item.usd)}/year</td>
            </tr>
          ))}
          <tr>
            <td className="py-2 text-base font-black text-slate-900">Per year</td>
            <td className="py-2 text-right text-xl font-black text-emerald-700">{usd(total)}</td>
          </tr>
        </tbody>
      </table>
      <h3 className="mt-5 text-lg font-black text-slate-900">
        Add automated SEO blog posts (optional)
      </h3>
      <p className="mt-1 text-sm text-slate-700">
        Each post goes on your website to help you show up on Google. You also get a picture,
        hashtags and text to share on WhatsApp, Facebook, Instagram and LinkedIn, so your social
        presence grows too. Pick weekly or daily to fit your budget.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {WEBSITE_BLOG_POST_PLANS.map((plan) => (
          <li key={plan.name} className="rounded-2xl border border-emerald-200 bg-white p-3">
            <span className="block font-semibold text-slate-800">{plan.name}</span>
            <span className="block text-xl font-black text-emerald-700">{plan.price}</span>
            <span className="block text-xs text-slate-600">{plan.detail}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FEEDS = ["News & blog posts", "Events & tickets", "Ebooks & deals", "Banners & QR codes"];
const MICRO = ["anilsellsnj.com", "newyearevesparty.com", "djs.wiki", "Your website"];

/** Sketch of GoDesi.com feeding content to its micro sites and getting visitors back. */
export function ContentFlowDiagram() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <h2 className="text-2xl font-black text-slate-900">
        How content flows from GoDesi.com to your website
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        GoDesi.com is the hub. It sends fresh content to every micro site, and every micro site
        sends visitors back to GoDesi and to your GoDesi page.
      </p>
      <svg
        viewBox="0 0 640 445"
        role="img"
        aria-label="GoDesi.com sends news, events, ebooks and banners to micro sites, which send visitors back"
        className="mt-4 h-auto w-full"
      >
        <defs>
          <linearGradient id="hub" x1="0" x2="1">
            <stop offset="0" stopColor="#f97316" />
            <stop offset="0.5" stopColor="#e11d48" />
            <stop offset="1" stopColor="#c026d3" />
          </linearGradient>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0L10 5L0 10z" fill="#4f46e5" />
          </marker>
          <marker
            id="back"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0L10 5L0 10z" fill="#059669" />
          </marker>
        </defs>

        <rect x="20" y="150" width="170" height="100" rx="18" fill="url(#hub)" />
        <text x="105" y="193" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fff">
          GoDesi.com
        </text>
        <text x="105" y="218" textAnchor="middle" fontSize="12" fill="#fff">
          community hub
        </text>

        {FEEDS.map((feed, i) => (
          <g key={feed}>
            <rect
              x="240"
              y={40 + i * 90}
              width="150"
              height="44"
              rx="10"
              fill="#eef2ff"
              stroke="#c7d2fe"
            />
            <text
              x="315"
              y={67 + i * 90}
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="#3730a3"
            >
              {feed}
            </text>
            <line
              x1="190"
              y1="200"
              x2="238"
              y2={62 + i * 90}
              stroke="#4f46e5"
              strokeWidth="2"
              markerEnd="url(#arrow)"
            />
            <line
              x1="390"
              y1={62 + i * 90}
              x2="448"
              y2={62 + i * 90}
              stroke="#4f46e5"
              strokeWidth="2"
              markerEnd="url(#arrow)"
            />
          </g>
        ))}

        {MICRO.map((site, i) => (
          <g key={site}>
            <rect
              x="450"
              y={40 + i * 90}
              width="170"
              height="44"
              rx="10"
              fill={i === MICRO.length - 1 ? "#fef3c7" : "#fff"}
              stroke={i === MICRO.length - 1 ? "#f59e0b" : "#cbd5e1"}
              strokeWidth="2"
            />
            <text
              x="535"
              y={67 + i * 90}
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="#0f172a"
            >
              {site}
            </text>
          </g>
        ))}

        <path
          d="M535 392 Q 300 420 105 252"
          fill="none"
          stroke="#059669"
          strokeWidth="2.5"
          strokeDasharray="6 5"
          markerEnd="url(#back)"
        />
        <text x="330" y="436" textAnchor="middle" fontSize="12" fontWeight="700" fill="#047857">
          Visitors, QR scans and your posts come back to GoDesi
        </text>
      </svg>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
        <li>
          GoDesi&apos;s news, events and banners show on these micro sites through live feeds.
        </li>
        <li>
          With a blog post plan, you get a ready-to-share picture, hashtags and an SEO blog post for
          your website every week or every day.
        </li>
        <li>
          Every picture carries your GoDesi QR code, so people who scan it land on your GoDesi page.
        </li>
        <li>
          Your latest website posts show on your GoDesi page by RSS, so Google finds you in both
          places.
        </li>
      </ul>
    </section>
  );
}
