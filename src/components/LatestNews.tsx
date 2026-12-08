import Link from "next/link";
import { db } from "@/lib/db";
import { cachedQuery } from "@/lib/cache";
import { freshNewsCutoff } from "@/lib/news";
import { newsPath } from "@/lib/newsLinks";
import { proxyImage } from "@/lib/proxyImage";

const latestNews = cachedQuery("latest-news-strip", 600, async (take: number) =>
  db.newsItem.findMany({
    where: { status: "PUBLISHED", publishedAt: { gte: freshNewsCutoff() } },
    orderBy: { publishedAt: "desc" },
    take,
    select: { id: true, title: true, source: true, imageUrl: true },
  }),
);

/** Latest headlines from the news feeds Godesi pulls in, for the foot of a page. */
export async function LatestNews({ take = 6 }: { take?: number }) {
  const items = await latestNews(take);
  if (!items.length) return null;

  return (
    <section className="space-y-3" aria-label="Latest news">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">📰 Latest news</h2>
        <div className="flex gap-3 text-sm font-semibold">
          <Link href="/news" className="text-indigo-600 hover:underline">
            More news →
          </Link>
          <a href="/news/rss.xml" className="text-orange-600 hover:underline">
            RSS
          </a>
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={newsPath(item)}
              className="flex h-full gap-3 rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition hover:shadow-md"
            >
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={proxyImage(item.imageUrl)}
                  alt=""
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-lg object-cover"
                />
              ) : null}
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm font-semibold text-slate-800">
                  {item.title}
                </span>
                <span className="mt-1 block truncate text-xs text-slate-500">
                  {item.source}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
