import Link from "next/link";
import { NYE_2027_MINI_BLOGS } from "@/lib/nyeBlogPosts";

export function NyeMiniBlogButtons({ eventSlug }: { eventSlug: string }) {
  const platinum = NYE_2027_MINI_BLOGS.find((p) => p.tier === "platinum");
  const golds = NYE_2027_MINI_BLOGS.filter((p) => p.tier === "gold");
  const bronzes = NYE_2027_MINI_BLOGS.filter((p) => p.tier === "bronze");
  const others = NYE_2027_MINI_BLOGS.filter((p) => !p.tier);

  return (
    <section
      id="nye-blogs"
      className="scroll-mt-44 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-rose-50/50 p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            Thank You &amp; Spotlight Mini-Blogs
          </p>
          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
            Sponsors, Performers &amp; Supporters Making NYE 2027 Possible
          </h2>
        </div>
        <Link
          href={`/events/${eventSlug}/blog`}
          className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-800 shadow-sm transition hover:bg-amber-100"
        >
          View all blog articles →
        </Link>
      </div>

      {platinum ? (
        <Link
          href={`/events/${eventSlug}/blog/${platinum.slug}`}
          className="mt-4 flex flex-col items-center gap-4 rounded-2xl border-2 border-slate-300 bg-gradient-to-r from-[#0b1730] via-[#132952] to-[#0b1730] p-4 text-white shadow-lg transition hover:scale-[1.01] hover:shadow-xl sm:flex-row sm:p-5"
        >
          <div className="flex shrink-0 items-center justify-center rounded-xl border-2 border-slate-200 bg-white px-5 py-3 shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={platinum.image}
              alt={platinum.buttonLabel}
              className="h-16 w-auto max-w-[240px] object-contain sm:h-20 sm:max-w-[280px]"
            />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <span className="inline-block rounded-full bg-gradient-to-r from-slate-100 via-white to-slate-200 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-900 shadow-sm">
              ★ {platinum.badge}
            </span>
            <p className="mt-1.5 text-base font-extrabold text-white sm:text-lg">
              {platinum.title}
            </p>
            <p className="mt-1 text-xs text-slate-200 line-clamp-2">
              {platinum.excerpt}
            </p>
            <span className="mt-2 inline-block text-xs font-bold text-amber-300 underline">
              Read Platinum Sponsor spotlight →
            </span>
          </div>
        </Link>
      ) : null}

      {golds.length > 0 ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {golds.map((gold) => (
            <Link
              key={gold.slug}
              href={`/events/${eventSlug}/blog/${gold.slug}`}
              className="flex flex-col items-center gap-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-[#3a090e] via-[#5c1118] to-[#3a090e] p-3.5 text-white shadow-md transition hover:scale-[1.01] hover:shadow-lg sm:flex-row sm:p-4"
            >
              <div className="flex shrink-0 items-center justify-center rounded-xl border-2 border-amber-300 bg-[#fffaf0] px-3 py-2 shadow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={gold.image}
                  alt={gold.buttonLabel}
                  className="h-14 w-auto max-w-[140px] object-contain"
                />
              </div>
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <span className="inline-block rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#3a090e]">
                  {gold.badge}
                </span>
                <p className="mt-1 text-sm font-extrabold text-amber-100">
                  {gold.buttonLabel}
                </p>
                <p className="mt-0.5 text-[11px] text-amber-50/85 line-clamp-2">
                  {gold.excerpt}
                </p>
                <span className="mt-1.5 inline-block text-[11px] font-bold text-amber-300 underline">
                  Read thank-you story →
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      {bronzes.length > 0 ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {bronzes.map((bronze) => (
            <Link
              key={bronze.slug}
              href={`/events/${eventSlug}/blog/${bronze.slug}`}
              className="flex flex-col items-center gap-3 rounded-2xl border-2 border-amber-600/80 bg-gradient-to-r from-[#2e1608] via-[#532912] to-[#241106] p-3.5 text-white shadow-md transition hover:scale-[1.01] hover:shadow-lg sm:flex-row sm:p-4"
            >
              <div className="flex shrink-0 items-center justify-center rounded-xl border-2 border-amber-500/70 bg-[#fffaf0] px-3 py-2 shadow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bronze.image}
                  alt={bronze.buttonLabel}
                  className="h-14 w-auto max-w-[140px] object-contain"
                />
              </div>
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <span className="inline-block rounded-full bg-amber-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  🥉 {bronze.badge}
                </span>
                <p className="mt-1 text-sm font-extrabold text-amber-100">
                  {bronze.buttonLabel}
                </p>
                <p className="mt-0.5 text-[11px] text-amber-50/85 line-clamp-2">
                  {bronze.excerpt}
                </p>
                <span className="mt-1.5 inline-block text-[11px] font-bold text-amber-300 underline">
                  Read Bronze Sponsor spotlight →
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        {others.map((post) => (
          <Link
            key={post.slug}
            href={`/events/${eventSlug}/blog/${post.slug}`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-sm transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900"
          >
            {post.slug.includes("prakash") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.image}
                alt={post.buttonLabel}
                className="h-7 w-7 rounded-full border border-amber-300 object-cover"
              />
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-[11px] font-black text-amber-800">
                ✦
              </span>
            )}
            <span>
              <span className="block leading-tight">{post.buttonLabel}</span>
              <span className="block text-[10px] font-medium text-slate-500">
                {post.badge}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
