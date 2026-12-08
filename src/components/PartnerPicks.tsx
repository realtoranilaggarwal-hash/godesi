import { partnerProducts } from "@/lib/cjProducts";

/** Sponsored tiles from partner stores, so a thin Buy & sell category isn't empty. */
export async function PartnerPicks({ category }: { category?: string }) {
  const products = await partnerProducts(category);
  if (!products.length) return null;
  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">
          Partner picks{" "}
          <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Sponsored
          </span>
        </h2>
        <p className="text-xs text-slate-500">
          Sold by partner stores, not GoDesi members. We may earn a commission.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {products.map((product) => (
          <a
            key={product.id}
            href={product.clickUrl}
            target="_blank"
            rel="noopener noreferrer sponsored nofollow"
            className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.imageUrl}
              alt={product.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-28 w-full bg-white object-contain"
            />
            <div className="flex flex-1 flex-col gap-0.5 p-2">
              <p className="line-clamp-2 text-xs font-bold leading-snug group-hover:text-indigo-600">
                {product.title}
              </p>
              {product.price ? (
                <p className="text-sm font-black text-emerald-700">
                  {product.price}
                </p>
              ) : null}
              <p className="truncate text-[11px] text-slate-500">
                🛒 {product.store}
              </p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
