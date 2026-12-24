import {
  isPinterestGalleryLink,
  pinterestGalleryPreview,
} from "@/lib/pinterestGallery";

/**
 * Premium-only photo grid pulled from a business's public Pinterest profile or board.
 * Images are served directly from Pinterest's CDN (i.pinimg.com) with zero storage cost.
 */
export async function PinterestGallery({
  url,
  heading = "Pinterest gallery",
  limit = 12,
}: {
  url: string | null;
  heading?: string;
  limit?: number;
}) {
  if (!url || !isPinterestGalleryLink(url)) return null;

  const { items, title } = await pinterestGalleryPreview(url);
  const tiles = items.slice(0, limit);
  const held = items.length - tiles.length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">{heading}</h2>
        <a
          href={url}
          target="_blank"
          rel="noreferrer nofollow"
          className="text-sm font-semibold text-indigo-700 underline"
        >
          See all on Pinterest →
        </a>
      </div>
      {title ? <p className="text-sm text-slate-500">{title}</p> : null}
      {held > 0 ? (
        <p className="text-xs text-slate-500">
          Showing {tiles.length} of {items.length} pins — see the rest on
          Pinterest.
        </p>
      ) : null}

      {tiles.length ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {tiles.map((item) => (
            <a
              key={item.image}
              href={item.link}
              target="_blank"
              rel="noreferrer nofollow"
              title={item.title || heading}
              className="group relative block aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-900"
            >
              {/* Served straight from Pinterest CDN (i.pinimg.com), zero GoDesi storage cost. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image}
                alt=""
                aria-hidden
                loading="lazy"
                className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-lg"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image}
                alt={item.title || heading}
                loading="lazy"
                className="relative h-full w-full object-contain transition duration-200 group-hover:scale-105"
              />
            </a>
          ))}
        </div>
      ) : (
        <a
          href={url}
          target="_blank"
          rel="noreferrer nofollow"
          className="mt-3 block rounded-xl bg-slate-50 p-4 text-sm text-slate-600"
        >
          📌 View the Pinterest gallery →
        </a>
      )}
    </section>
  );
}
