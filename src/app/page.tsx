import Link from "next/link";
import { db } from "@/lib/db";
import { cachedCurrentUser } from "@/lib/auth";
import { searchBusinesses } from "@/lib/businesses";
import { BusinessTile } from "@/components/BusinessTile";
import { EventCard } from "@/components/EventCard";
import { NewsCard } from "@/components/NewsCard";
import { CategoryFeatured } from "@/components/CategoryFeatured";
import { CategoryTree } from "@/components/CategoryTree";
import { SmallBanners } from "@/components/Banners";
import { DjsWikiCard } from "@/components/DjsWikiPromo";
import { AboutGodesi } from "@/components/AboutGodesi";
import { Card } from "@/components/ui";
import { freshNewsCutoff } from "@/lib/news";
import { SpaSpotlight } from "@/components/SpaSpotlight";
import { ReferEarnTile } from "@/components/ReferEarnTile";
import { WebsiteOfferTile } from "@/components/WebsiteOfferTile";
import { ActivityWall } from "@/components/ActivityWall";
import { HASHTAG_LINKS, PLATFORM_LABELS, SOCIAL_TAG } from "@/lib/social";
import { wallItems } from "@/lib/wall";
import { categoryPickerGroups } from "@/components/CategoryNav";
import { AstroToday } from "@/components/AstroToday";
import { planRank } from "@/lib/plans";
import { newestMembers } from "@/lib/membersQueries";
import { MemberTile } from "@/components/MemberTile";
import { DealsStrip } from "@/components/DealsStrip";
import { AcademyPromo } from "@/components/AcademyPromo";
import { CONTENT_TTL, cachedQuery } from "@/lib/cache";
import { ChatterHomeBox } from "@/components/chatter/ChatterHomeBox";
import { HomeMenuGrid } from "@/components/HomeMenuGrid";

import { visitorPanchang } from "@/lib/panchangGeo";
import { todaysFestivals, festivalSlug } from "@/lib/festivals";

export const dynamic = "force-dynamic";

function SectionHeading({
  title,
  href,
  linkLabel,
  gradient = "from-indigo-500 to-violet-500",
}: {
  title: string;
  href: string;
  linkLabel: string;
  /** Tailwind gradient for the heading + link pills. */
  gradient?: string;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2>
        <span
          className={`inline-block rounded-full bg-gradient-to-r ${gradient} px-4 py-1.5 text-xl font-black text-white shadow-sm`}
        >
          {title}
        </span>
      </h2>
      <Link
        href={href}
        className={`rounded-full bg-gradient-to-r ${gradient} px-3.5 py-1 text-sm font-bold text-white shadow-sm transition hover:opacity-90`}
      >
        {linkLabel} →
      </Link>
    </div>
  );
}

/** Every visitor (and crawler) sees the same shelves, so they are read once a minute. */
const homeEvents = cachedQuery("home-events", CONTENT_TTL, () =>
  db.event.findMany({
    where: { status: "APPROVED", startsAt: { gte: new Date() } },
    orderBy: { startsAt: "asc" },
    take: 24,
    include: {
      category: { select: { name: true, icon: true, color: true } },
      tiers: { select: { price: true } },
      organizer: { select: { plan: true } },
    },
  }),
);

/** Featured events, however far out, so they always lead the homepage shelf. */
const homeFeaturedEvents = cachedQuery(
  "home-featured-events",
  CONTENT_TTL,
  () =>
    db.event.findMany({
      where: {
        status: "APPROVED",
        startsAt: { gte: new Date() },
        OR: [{ featured: true }, { organizer: { plan: { not: "FREE" } } }],
      },
      orderBy: { startsAt: "asc" },
      take: 24,
      include: {
        category: { select: { name: true, icon: true, color: true } },
        tiers: { select: { price: true } },
        organizer: { select: { plan: true } },
      },
    }),
);

const homeNews = cachedQuery("home-news", CONTENT_TTL, () =>
  db.newsItem.findMany({
    where: {
      status: "PUBLISHED",
      publishedAt: { gte: freshNewsCutoff() },
      topic: { not: "entertainment" },
    },
    orderBy: { publishedAt: "desc" },
    take: 4,
  }),
);

const homeBollywood = cachedQuery("home-bollywood", CONTENT_TTL, () =>
  db.newsItem.findMany({
    where: {
      status: "PUBLISHED",
      publishedAt: { gte: freshNewsCutoff() },
      topic: "entertainment",
    },
    orderBy: { publishedAt: "desc" },
    take: 4,
  }),
);

const homeSpaCount = cachedQuery("home-spa-count", CONTENT_TTL, () =>
  db.business.count({
    where: {
      status: "APPROVED",
      subcategorySlug: "beauty-lifestyle-spa-and-massage",
    },
  }),
);

const homeMembers = cachedQuery("home-members", CONTENT_TTL, () =>
  newestMembers(12, { withPage: true }),
);

/** Free public crypto Fear & Greed index (alternative.me), refetched every 30 min. */
const cryptoFearGreed = cachedQuery("crypto-fng", 1800, async () => {
  try {
    const res = await fetch("https://api.alternative.me/fng/?limit=1", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const row = (await res.json())?.data?.[0];
    return row
      ? { value: String(row.value), label: String(row.value_classification) }
      : null;
  } catch {
    return null;
  }
});

export default async function HomePage() {
  const [
    businesses,
    eventRows,
    featuredRows,
    newsRows,
    bollywoodRows,
    spaCount,
    memberRows,
    fng,
    user,
    buzzLive,
  ] = await Promise.all([
    searchBusinesses({ take: 8, sort: "recent" }),
    homeEvents(),
    homeFeaturedEvents(),
    homeNews(),
    homeBollywood(),
    homeSpaCount(),
    homeMembers(),
    cryptoFearGreed(),
    cachedCurrentUser(),
    wallItems(3),
  ]);
  // Cached rows come back JSON-serialised, so dates are strings again.
  const eventIds = new Set(eventRows.map((event) => event.id));
  const upcoming = [
    ...eventRows,
    ...featuredRows.filter((event) => !eventIds.has(event.id)),
  ].map((event) => ({
    ...event,
    startsAt: new Date(event.startsAt),
    endsAt: event.endsAt ? new Date(event.endsAt) : null,
  }));
  const news = newsRows.map((item) => ({
    ...item,
    publishedAt: new Date(item.publishedAt),
  }));
  const bollywood = bollywoodRows.map((item) => ({
    ...item,
    publishedAt: new Date(item.publishedAt),
  }));
  const hasNews = news.length > 0 || bollywood.length > 0;
  const newMembers = memberRows.map((member) => ({
    ...member,
    createdAt: new Date(member.createdAt),
  }));
  const pickerGroups = await categoryPickerGroups();
  const today = visitorPanchang();
  const todayFests = todaysFestivals();
  const isFeaturedEvent = (event: (typeof upcoming)[number]) =>
    event.featured || planRank(event.organizer.plan) > 0;
  /** Featured events take turns at the front, like the banner ads; the rest keep date order. */
  const featuredFirst = upcoming
    .filter(isFeaturedEvent)
    .map((event) => ({ event, key: Math.random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ event }) => event);
  const events = [
    ...featuredFirst,
    ...upcoming.filter((event) => !isFeaturedEvent(event)),
  ].slice(0, 6);

  return (
    <>
      {/* Brand H1 for search engines — the page leads with widgets, so the
          site's real name lives in this screen-reader heading. Kept outside
          space-y-* stacks so it can't push a ghost gap onto the page. */}
      <h1 className="sr-only">
        GoDesi.com — Desi business directory, events, deals &amp; community
      </h1>
      <div className="space-y-8">
        <div className="space-y-3">
          <HomeMenuGrid />

          {todayFests.length ? (
            <div className="flex flex-wrap gap-2">
              {todayFests.map((f) => (
                <Link
                  key={f.name}
                  href={`/festivals/${festivalSlug(f)}`}
                  className="rounded-full bg-gradient-to-r from-amber-400 to-rose-500 px-3 py-1 text-sm font-bold text-white shadow-sm hover:opacity-90"
                >
                  {f.emoji}{" "}
                  {f.daysAway === 0 ? `Happy ${f.name}!` : `${f.name} tomorrow`}
                </Link>
              ))}
            </div>
          ) : null}

          <ChatterHomeBox />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 space-y-3">
              <nav className="flex flex-wrap gap-1.5 text-xs font-semibold sm:gap-2 sm:text-sm">
                <Link
                  href="/markets"
                  className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 sm:px-3 sm:py-1.5 text-indigo-800 hover:bg-indigo-100"
                >
                  📈 Markets today
                </Link>
                <Link
                  href="/travel"
                  className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 sm:px-3 sm:py-1.5 text-indigo-800 hover:bg-indigo-100"
                >
                  ✈️ Travel deals
                </Link>
                <Link
                  href="/games"
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-1 sm:px-3 sm:py-1.5 text-slate-700 hover:bg-slate-100"
                >
                  🎮 Games
                </Link>
                {!user?.username ? (
                  <Link
                    href="/claim"
                    className="rounded-full bg-slate-900 px-2.5 py-1 sm:px-3 sm:py-1.5 text-white hover:bg-slate-700"
                  >
                    Claim godesi.com/you
                    <span className="max-sm:hidden">rname</span>
                  </Link>
                ) : null}
                {fng ? (
                  <Link
                    href="/crypto-fear-greed"
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-1 sm:px-3 sm:py-1.5 text-slate-700 hover:bg-slate-100"
                  >
                    😬 Crypto<span className="max-sm:hidden"> mood</span>:{" "}
                    {fng.value} · {fng.label}
                  </Link>
                ) : null}
              </nav>

              <div className="grid grid-cols-1 gap-3 [&>*]:min-w-0">
                {today.panchang ? (
                  <AstroToday panchang={today.panchang} place={today.label} />
                ) : null}
              </div>

              <section className="rounded-2xl border border-fuchsia-200 bg-gradient-to-r from-slate-900 via-indigo-900 to-fuchsia-800 p-4 text-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-black sm:text-lg">
                      🔥 Trending on GoDesi
                    </h2>
                    <p className="text-xs text-white/80">
                      Check how GoDesi is trending across the web — tap any
                      hashtag to explore live news &amp; posts.
                    </p>
                  </div>
                  <Link
                    href="/trending"
                    className="whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-900 shadow-sm hover:bg-slate-100"
                  >
                    Check trending →
                  </Link>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
                  {[
                    "#godesi",
                    "#NewYearEve2027",
                    "#IndiaDayParade",
                    "#Diwali",
                    "#H1B",
                    "#Bollywood",
                    "#Cricket",
                    "#Edison NJ",
                    "#DesiFood",
                    "#Garba",
                  ].map((tag) => (
                    <Link
                      key={tag}
                      href={`/trending?tag=${encodeURIComponent(tag)}`}
                      className="rounded-full bg-white/15 px-2.5 py-1 text-white hover:bg-white/25"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-white p-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-black text-slate-900 sm:text-base">
                      🌍 #{SOCIAL_TAG} — Community Buzz
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                        `Listing my business on Godesi — the desi directory & marketplace: https://godesi.com #${SOCIAL_TAG}`,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="whitespace-nowrap rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50"
                    >
                      Post with #{SOCIAL_TAG}
                    </a>
                    <Link
                      href="/buzz"
                      className="whitespace-nowrap rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm hover:bg-indigo-700"
                    >
                      Open #{SOCIAL_TAG} buzz →
                    </Link>
                  </div>
                </div>

                {buzzLive.length ? (
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {buzzLive.map((item) => (
                      <Link
                        key={item.id}
                        href="/buzz"
                        className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs">
                          {item.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {item.text}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : null}

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                  <span className="text-slate-500">Follow #{SOCIAL_TAG}:</span>
                  {Object.entries(HASHTAG_LINKS).map(([platform, href]) => (
                    <a
                      key={platform}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 hover:bg-slate-200"
                    >
                      {PLATFORM_LABELS[platform as keyof typeof PLATFORM_LABELS]}{" "}
                      ↗
                    </a>
                  ))}
                </div>
              </section>

              {newMembers.length ? (
                <section>
                  <SectionHeading
                    title="Newest members 👋"
                    href="/people"
                    linkLabel="All members"
                    gradient="from-emerald-500 to-teal-500"
                  />
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                    {newMembers.map((member, index) => (
                      <div
                        key={member.id}
                        className={index >= 6 ? "hidden sm:block" : ""}
                      >
                        <MemberTile member={member} compact />
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
            <aside className="relative hidden xl:block">
              <div className="absolute inset-0 space-y-3 overflow-y-auto">
                <CategoryTree groups={pickerGroups} />
              </div>
            </aside>
          </div>
        </div>

        <AcademyPromo />

        <DealsStrip />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <CategoryFeatured />
          <aside className="relative hidden xl:block">
            <div className="absolute inset-0">
              <SmallBanners embedded fill tree={false} show={5} />
            </div>
          </aside>
        </div>

        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
            <DjsWikiCard />
            <section className="flex flex-col justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <p>
                <span className="font-bold">
                  ⚠️ Mouldy sweets, kept deposit, unpaid wages?
                </span>{" "}
                Step-by-step: who to call and what to photograph — US &amp;
                Canada.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/complaints"
                  className="rounded-xl bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700"
                >
                  How to file a complaint
                </Link>
                <Link
                  href="/news/report?topic=consumer"
                  className="rounded-xl border border-rose-300 bg-white px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-100"
                >
                  Post a consumer alert
                </Link>
              </div>
            </section>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 [&>*]:min-w-0">
            {hasNews ? (
              <section className="space-y-6 lg:col-span-2">
                {bollywood.length ? (
                  <div>
                    <SectionHeading
                      title="Bollywood news 🎬"
                      href="/bollywood"
                      linkLabel="All Bollywood"
                      gradient="from-fuchsia-500 to-rose-500"
                    />
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {bollywood.map((item) => (
                        <NewsCard key={item.id} item={item} openOnGodesi />
                      ))}
                    </div>
                  </div>
                ) : null}
                <div>
                  <SectionHeading
                    title="Desi news 📰"
                    href="/news"
                    linkLabel="All news"
                    gradient="from-sky-500 to-indigo-500"
                  />
                  <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                    🗞️ Are you a journalist, or have news to share? Post it and
                    your story shows right here.{" "}
                    <Link href="/news/report" className="font-bold underline">
                      Share news
                    </Link>{" "}
                    ·{" "}
                    <Link href="/journalists" className="font-bold underline">
                      Become a journalist
                    </Link>
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {news.map((item) => (
                      <NewsCard key={item.id} item={item} openOnGodesi />
                    ))}
                  </div>
                </div>
              </section>
            ) : null}

            <ActivityWall
              limit={30}
              stretch={hasNews}
              className={hasNews ? "" : "lg:col-span-3"}
            />
          </div>

          <section>
            <SectionHeading
              title="Latest businesses"
              href="/search"
              linkLabel="See all"
              gradient="from-orange-500 to-rose-500"
            />
            {businesses.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {businesses.map((business) => (
                  <BusinessTile key={business.id} business={business} />
                ))}
              </div>
            ) : (
              <Card>
                <p className="text-sm text-slate-600">
                  No approved listings yet.{" "}
                  <Link
                    href="/signup"
                    className="font-semibold text-indigo-600"
                  >
                    Be the first to create one.
                  </Link>
                </p>
              </Card>
            )}
          </section>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SpaSpotlight listings={spaCount} />
            <ReferEarnTile />
            <WebsiteOfferTile />
          </div>

          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 via-white to-rose-50">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  🏆 GoDesi Elite
                </h2>
                <p className="text-sm text-slate-700">
                  Recognition for desi founders, professionals and community
                  leaders — apply or nominate someone who deserves it.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/desi-elite"
                  className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white"
                >
                  Elite directory
                </Link>
                <Link
                  href="/desi-elite/apply"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800"
                >
                  Apply for GoDesi Elite
                </Link>
              </div>
            </div>
          </Card>

          {events.length ? (
            <section>
              <SectionHeading
                title="Upcoming events 🎟️"
                href="/events"
                linkLabel="All events"
                gradient="from-violet-500 to-fuchsia-500"
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    variant="tile"
                    featured={isFeaturedEvent(event)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <AboutGodesi />
        </div>
      </div>
    </>
  );
}
