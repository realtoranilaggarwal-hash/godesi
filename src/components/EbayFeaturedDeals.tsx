import { requestGeo } from "@/lib/geo";
import { ebayDealsForCountry } from "@/lib/shop";
import { Card } from "@/components/ui";

const OUT = "noopener noreferrer sponsored nofollow";

/** Location-gated eBay Partner Network deals (US visitors only for US eBay events). */
export function EbayFeaturedDeals() {
  const geo = requestGeo();
  const deals = ebayDealsForCountry(geo.country);
  if (!deals.length) return null;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">🛒 eBay Featured Deals (US)</h2>
          <p className="text-xs text-slate-600">
            Curated US fashion, electronics &amp; motors offers on eBay. Paid links — GoDesi may earn a commission at no extra cost to you.
          </p>
        </div>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
          Shown for US visitors
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {deals.map((deal) => (
          <Card
            key={deal.id}
            className="flex flex-col justify-between gap-3 border-slate-200 bg-white hover:border-indigo-300"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                  {deal.emoji} {deal.category}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Paid link
                </span>
              </div>
              <h3 className="mt-1 font-bold text-slate-900">{deal.title}</h3>
              <p className="mt-1 text-xs text-slate-600">{deal.blurb}</p>
            </div>
            <div>
              <a
                href={deal.url}
                target="_blank"
                rel={OUT}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                Shop on eBay →
              </a>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
