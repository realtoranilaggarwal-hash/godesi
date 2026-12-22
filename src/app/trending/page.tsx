import type { Metadata } from "next";
import Link from "next/link";
import { cleanTag, hashtagWall } from "@/lib/hashtag";
import { siteUrl } from "@/lib/format";
import { SidebarBanners } from "@/components/Banners";
import { PostingLeftRail } from "@/components/PostingLeftRail";
import { KeywordMatches } from "@/components/KeywordMatches";
import { keywordSearch } from "@/lib/keywordSearch";
import { EmptyState, inputClass } from "@/components/ui";

export const dynamic = "force-dynamic";

const SUGGESTIONS = [
  "#NewYearEve2027",
  "#IndiaDayParade",
  "#Diwali",
  "#H1B",
  "#Bollywood",
  "#Cricket",
  "#Edison NJ",
  "#DesiFood",
  "#Garba",
];

export function generateMetadata({
  searchParams,
}: {
  searchParams: { tag?: string };
}): Metadata {
  const tag = cleanTag(searchParams.tag ?? "");
  return {
    title: tag
      ? `${tag} — live news and posts | Godesi`
      : "Trending hashtags — live desi news and posts | Godesi",
    description:
      "Type any hashtag or keyword and see live headlines and public posts about it, from Google News and Mastodon. Free for the whole desi community on GoDesi.com.",
    alternates: { canonical: `${siteUrl()}/trending` },
    robots: tag ? { index: false, follow: true } : undefined,
  };
}

/** Every outside search carries #godesi alongside the visitor's word. */
function godesiQuery(tag: string) {
  const word = tag.replace(/^#+/, "").trim();
  return !word || word.toLowerCase() === "godesi"
    ? "#godesi"
    : `${tag.trim()} #godesi`;
}

function xSearchUrl(tag: string) {
  return `https://x.com/search?q=${encodeURIComponent(godesiQuery(tag))}&src=typed_query`;
}

function bingSearchUrl(tag: string) {
  return `https://www.bing.com/search?q=${encodeURIComponent(godesiQuery(tag))}`;
}

function googleSearchUrl(tag: string) {
  return `https://www.google.com/search?q=${encodeURIComponent(godesiQuery(tag))}`;
}

function ago(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / 1440)}d ago`;
}

export default async function TrendingPage({
  searchParams,
}: {
  searchParams: { tag?: string };
}) {
  const tag = cleanTag(searchParams.tag ?? "");
  const [hits, local] = await Promise.all([
    tag ? hashtagWall(tag) : Promise.resolve([]),
    tag ? keywordSearch(tag) : Promise.resolve(null),
  ]);
  const word = tag.replace(/^#/, "");
  const localCount = local
    ? local.events.length +
      local.news.length +
      local.posts.length +
      local.chatter.length +
      local.deals.length +
      local.storeOffers.length +
      local.links.length
    : 0;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <PostingLeftRail activeHref="/trending?tag=%23godesi" />
      <div className="min-w-0 flex-1 space-y-4">
        <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-800 to-fuchsia-700 px-5 py-7 text-white sm:px-8">
          <h1 className="text-2xl font-black sm:text-3xl">
            Trending hashtags #️⃣
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-white/90">
            Type a hashtag or keyword — GoDesi news, blogs and deals that use
            it, plus live headlines and public posts, appear below.
          </p>
          <form action="/trending" className="mt-4 flex flex-wrap gap-2">
            <input
              name="tag"
              defaultValue={tag}
              placeholder="#NewYearEve2027, #IndiaDayParade, Edison NJ…"
              aria-label="Hashtag or keyword"
              className={`${inputClass} max-w-sm flex-1 text-slate-900`}
            />
            <button className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-900">
              Show me
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="text-white/80">
              Search “{godesiQuery(tag)}” on:
            </span>
            <a
              href={xSearchUrl(tag)}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-black px-3 py-1 hover:bg-slate-800"
            >
              𝕏
            </a>
            <a
              href={bingSearchUrl(tag)}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-teal-600 px-3 py-1 hover:bg-teal-700"
            >
              🔎 Bing
            </a>
            <a
              href={googleSearchUrl(tag)}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-blue-600 px-3 py-1 hover:bg-blue-700"
            >
              G Google
            </a>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
            {SUGGESTIONS.map((suggestion) => (
              <Link
                key={suggestion}
                href={`/trending?tag=${encodeURIComponent(suggestion)}`}
                className="rounded-full bg-white/20 px-3 py-1 hover:bg-white/30"
              >
                {suggestion}
              </Link>
            ))}
          </div>
        </section>

        {local && localCount ? (
          <>
            <KeywordMatches
              term={tag}
              results={local}
              show={["events", "chatter", "news", "posts", "deals"]}
            />
            {local.links.length ? (
              <p className="text-sm text-slate-600">
                🔗 {local.links.length} useful link
                {local.links.length === 1 ? "" : "s"} about {tag}{" "}
                <Link
                  href={`/resources?q=${encodeURIComponent(word)}`}
                  className="font-semibold text-indigo-700 underline"
                >
                  in Resources
                </Link>
              </p>
            ) : null}
          </>
        ) : null}

        {tag && !hits.length && !localCount ? (
          <EmptyState
            title={`Nothing published about ${tag} right now`}
            body="Try a broader word — a city, a festival or a topic."
          />
        ) : null}

        {hits.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hits.map((hit) => (
              <a
                key={hit.link}
                href={hit.link}
                target="_blank"
                rel="noreferrer"
                className="flex min-w-0 flex-col gap-1 break-words rounded-2xl border border-slate-200 bg-white p-3 hover:border-indigo-300 hover:shadow-sm"
              >
                <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {hit.source === "news" ? "📰 News" : "💬 Post"}
                  <span className="font-semibold normal-case text-slate-400">
                    {ago(hit.publishedAt)}
                  </span>
                </span>
                <span className="line-clamp-4 text-sm font-semibold text-slate-900">
                  {hit.title}
                </span>
                <span className="line-clamp-1 text-xs text-slate-500">
                  {hit.author}
                </span>
              </a>
            ))}
          </div>
        ) : null}
      </div>

      <SidebarBanners />
    </div>
  );
}
