import Link from "next/link";
import { NYE_2027_MINI_BLOGS } from "@/lib/nyeBlogPosts";

export function NyeMiniBlogButtons({ eventSlug }: { eventSlug: string }) {
  const featured = NYE_2027_MINI_BLOGS.find((p) => p.featured);
  const others = NYE_2027_MINI_BLOGS.filter((p) => !p.featured);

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

      {featured ? (
        <Link
          href={`/events/${eventSlug}/blog/${featured.slug}`}
          className="mt-4 flex flex-col items-center gap-4 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-[#3a090e] via-[#5c1118] to-[#3a090e] p-4 text-white shadow-md transition hover:scale-[1.01] hover:shadow-lg sm:flex-row sm:p-5"
        >
          <div className="flex shrink-0 items-center justify-center rounded-xl border-2 border-amber-300 bg-[#fffaf0] px-4 py-2.5 shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={featured.image}
              alt={featured.buttonLabel}
              className="h-16 w-auto max-w-[230px] object-contain sm:h-20 sm:max-w-[270px]"
            />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <span className="inline-block rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#3a090e]">
              {featured.badge}
            </span>
            <p className="mt-1.5 text-base font-extrabold text-amber-100 sm:text-lg">
              {featured.title}
            </p>
            <p className="mt-1 text-xs text-amber-50/85 line-clamp-2">
              {featured.excerpt}
            </p>
            <span className="mt-2 inline-block text-xs font-bold text-amber-300 underline">
              Read thank-you story →
            </span>
          </div>
        </Link>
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
