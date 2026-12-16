import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getNyeMiniBlogBySlug, NYE_2027_MINI_BLOGS } from "@/lib/nyeBlogPosts";
import { isNye2027 } from "@/components/NyeExtras";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; postSlug: string }>;
}): Promise<Metadata> {
  const { slug, postSlug } = await params;
  const post = getNyeMiniBlogBySlug(postSlug);
  if (!post) return { title: "Blog | GoDesi" };
  return {
    title: `${post.title} | GoDesi`,
    description: post.excerpt,
    alternates: { canonical: `/events/${slug}/blog/${post.slug}` },
  };
}

export default async function EventBlogPostPage({
  params,
}: {
  params: Promise<{ slug: string; postSlug: string }>;
}) {
  const { slug, postSlug } = await params;
  const event = await db.event.findUnique({
    where: { slug },
    select: { id: true, slug: true, title: true, status: true },
  });
  const post = getNyeMiniBlogBySlug(postSlug);
  if (!event || event.status !== "APPROVED" || !isNye2027(event.slug) || !post) notFound();

  const otherPosts = NYE_2027_MINI_BLOGS.filter((p) => p.slug !== post.slug);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs font-bold">
        <Link href={`/events/${event.slug}`} className="text-indigo-700 hover:underline">
          ← Back to {event.title}
        </Link>
        <span className="text-slate-300">·</span>
        <Link href={`/events/${event.slug}/blog`} className="text-amber-700 hover:underline">
          All NYE 2027 Blogs
        </Link>
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-800">
          {post.badge}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {post.title}
        </h1>
        <p className="mt-1 text-xs text-slate-500">Published {post.publishedAt}</p>

        {post.featured ? (
          <div className="mt-5 flex justify-center rounded-2xl border-2 border-amber-300 bg-[#fffaf0] p-6 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image}
              alt={post.buttonLabel}
              className="h-28 w-auto max-w-full object-contain"
            />
          </div>
        ) : post.slug.includes("prakash") ? (
          <div className="mt-5 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image}
              alt={post.buttonLabel}
              className="h-52 w-52 rounded-full border-4 border-amber-400 object-cover shadow-md"
            />
          </div>
        ) : null}

        {post.bannerImage ? (
          <div className="mt-5 overflow-hidden rounded-xl border border-amber-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.bannerImage}
              alt={post.title}
              className="h-auto w-full object-cover"
            />
          </div>
        ) : null}

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base">
          {post.paragraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {post.namesList?.length ? (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-amber-900">
              Thank You to Our Supporters
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {post.namesList.map((name) => (
                <li
                  key={name}
                  className="rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-800 shadow-sm"
                >
                  {name}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {post.ctaHref && post.ctaLabel ? (
          <div className="mt-6 flex flex-wrap gap-3">
            {post.ctaHref.startsWith("http") ? (
              <a
                href={post.ctaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow hover:bg-amber-400"
              >
                {post.ctaLabel} →
              </a>
            ) : (
              <Link
                href={post.ctaHref.startsWith("/events/") ? `/events/${event.slug}` : post.ctaHref}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white shadow hover:bg-indigo-700"
              >
                {post.ctaLabel} →
              </Link>
            )}
            <Link
              href={`/events/${event.slug}#tickets`}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Book NYE 2027 Tickets
            </Link>
          </div>
        ) : null}
      </article>

      <section className="mt-8">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
          More NYE 2027 Mini-Blogs
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {otherPosts.map((other) => (
            <Link
              key={other.slug}
              href={`/events/${event.slug}/blog/${other.slug}`}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-sm transition hover:border-amber-400 hover:bg-amber-50"
            >
              {other.buttonLabel}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
