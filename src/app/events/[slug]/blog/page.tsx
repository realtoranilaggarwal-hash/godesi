import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { NYE_2027_MINI_BLOGS } from "@/lib/nyeBlogPosts";
import { isNye2027 } from "@/components/NyeExtras";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: "NYE 2027 Thank You & Spotlight Blogs | GoDesi",
    description:
      "Thank-you mini-blog stories celebrating Suhag Jewelers, live singer Prakash Parmar, our sponsors, and every supporter of the Grand New Year's Eve 2027 Party.",
    alternates: { canonical: `/events/${slug}/blog` },
  };
}

export default async function EventBlogIndexPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await db.event.findUnique({
    where: { slug },
    select: { id: true, slug: true, title: true, status: true },
  });
  if (!event || event.status !== "APPROVED" || !isNye2027(event.slug)) notFound();

  const platinum = NYE_2027_MINI_BLOGS.find((p) => p.tier === "platinum");
  const golds = NYE_2027_MINI_BLOGS.filter((p) => p.tier === "gold");
  const bronzes = NYE_2027_MINI_BLOGS.filter((p) => p.tier === "bronze");
  const others = NYE_2027_MINI_BLOGS.filter((p) => !p.tier);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/events/${event.slug}`}
            className="text-xs font-bold text-indigo-700 hover:underline"
          >
            ← Back to {event.title}
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            NYE 2027 Thank You &amp; Spotlight Blog
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Celebrating our Platinum, Gold &amp; Bronze sponsors, featured live singer Prakash Parmar, and every community supporter making New Year&apos;s Eve 2027 unforgettable.
          </p>
        </div>
        <Link
          href={`/events/${event.slug}#tickets`}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700"
        >
          Get NYE 2027 Tickets →
        </Link>
      </div>

      {platinum ? (
        <Link
          href={`/events/${event.slug}/blog/${platinum.slug}`}
          className="mb-6 flex flex-col items-center gap-6 rounded-2xl border-2 border-slate-300 bg-gradient-to-r from-[#0b1730] via-[#132952] to-[#0b1730] p-6 text-white shadow-lg transition hover:scale-[1.005] sm:flex-row"
        >
          <div className="flex shrink-0 items-center justify-center rounded-2xl border-2 border-slate-200 bg-white px-6 py-4 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={platinum.image}
              alt={platinum.buttonLabel}
              className="h-24 w-auto max-w-[280px] object-contain"
            />
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-900">
              ★ {platinum.badge}
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">
              {platinum.title}
            </h2>
            <p className="mt-2 text-sm text-slate-200">{platinum.excerpt}</p>
            <span className="mt-3 inline-block text-sm font-bold text-amber-300 underline">
              Read full article →
            </span>
          </div>
        </Link>
      ) : null}

      {golds.length > 0 ? (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {golds.map((gold) => (
            <Link
              key={gold.slug}
              href={`/events/${event.slug}/blog/${gold.slug}`}
              className="flex flex-col items-center gap-4 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-[#3a090e] via-[#66121b] to-[#3a090e] p-5 text-white shadow-lg transition hover:scale-[1.005] sm:flex-row"
            >
              <div className="flex shrink-0 items-center justify-center rounded-2xl border-2 border-amber-300 bg-[#fffaf0] px-4 py-3 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={gold.image}
                  alt={gold.buttonLabel}
                  className="h-20 w-auto max-w-[160px] object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-amber-300 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#3a090e]">
                  {gold.badge}
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-amber-100">
                  {gold.buttonLabel}
                </h2>
                <p className="mt-1 text-xs text-amber-50/90 line-clamp-3">
                  {gold.excerpt}
                </p>
                <span className="mt-2 inline-block text-xs font-bold text-amber-300 underline">
                  Read full article →
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      {bronzes.length > 0 ? (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {bronzes.map((bronze) => (
            <Link
              key={bronze.slug}
              href={`/events/${event.slug}/blog/${bronze.slug}`}
              className="flex flex-col items-center gap-4 rounded-2xl border-2 border-amber-600/80 bg-gradient-to-r from-[#2e1608] via-[#532912] to-[#241106] p-5 text-white shadow-lg transition hover:scale-[1.005] sm:flex-row"
            >
              <div className="flex shrink-0 items-center justify-center rounded-2xl border-2 border-amber-500/70 bg-[#fffaf0] px-4 py-3 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bronze.image}
                  alt={bronze.buttonLabel}
                  className="h-20 w-auto max-w-[160px] object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-amber-600 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                  🥉 {bronze.badge}
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-amber-100">
                  {bronze.buttonLabel}
                </h2>
                <p className="mt-1 text-xs text-amber-50/90 line-clamp-3">
                  {bronze.excerpt}
                </p>
                <span className="mt-2 inline-block text-xs font-bold text-amber-300 underline">
                  Read Bronze Sponsor spotlight →
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {others.map((post) => (
          <Link
            key={post.slug}
            href={`/events/${event.slug}/blog/${post.slug}`}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-amber-400 hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.image}
                alt={post.buttonLabel}
                className="h-12 w-12 shrink-0 rounded-xl border border-amber-200 object-cover"
              />
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  {post.badge}
                </span>
                <h3 className="truncate text-sm font-extrabold text-slate-900">
                  {post.buttonLabel}
                </h3>
              </div>
            </div>
            <p className="mt-3 line-clamp-3 flex-1 text-xs text-slate-600">
              {post.excerpt}
            </p>
            <span className="mt-3 text-xs font-bold text-indigo-700">
              Read mini-blog →
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
