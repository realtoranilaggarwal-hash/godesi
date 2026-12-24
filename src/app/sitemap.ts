import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { chatterPath } from "@/lib/chatter";
import { siteUrl } from "@/lib/format";
import { usaStations, usaStationPath } from "@/lib/usaRadio";
import { cachedQuery } from "@/lib/cache";
import { newsPath } from "@/lib/newsLinks";
import { venuePath } from "@/lib/venues";
import { popularCities } from "@/lib/cities";
import {
  MIN_INDEXABLE_RESULTS,
  businessIsThin,
  eventIsThin,
} from "@/lib/thinContent";
import { professionalCount } from "@/lib/professionalsQueries";
import { PROFESSIONALS_INDEX_FROM } from "@/lib/professionals";
import { GUIDES } from "@/lib/guides";
import { COMPLAINT_GUIDES } from "@/lib/complaints";
import { ASTROLOGY_GUIDES } from "@/lib/astrology";
import { TRAVEL_GUIDES } from "@/lib/travelGuides";
import { SIGN_SLUGS } from "@/lib/horoscope";
import { PANCHANG_CITIES } from "@/lib/panchang";
import { FESTIVALS, festivalSlug } from "@/lib/festivals";
import { STATIC_BLOG_POSTS } from "@/lib/blog";

export const dynamic = "force-dynamic";

/** Crawlers refetch the sitemap constantly, and it reads every published row. */
const SITEMAP_TTL = 3600;

/** Dates are stringified by the cache, so the rows carry ISO timestamps. */
const sitemapRows = cachedQuery("sitemap-rows-v2", SITEMAP_TTL, async () => {
  const [businesses, categories, events, reports, posts, worship, clubs, venues] =
    await Promise.all([
      // A card or event with nothing on it but a name is left out: submitting
      // thin pages is what the publisher policies count against the whole domain.
      db.business.findMany({
        where: { status: "APPROVED" },
        select: {
          slug: true,
          updatedAt: true,
          description: true,
          logoUrl: true,
          websiteUrl: true,
          albumUrl: true,
          videoUrl: true,
          address: true,
          specialties: true,
          ownerId: true,
          featured: true,
          featuredUntil: true,
          verifiedProvider: true,
          categorySlug: true,
          subcategorySlug: true,
          extraCategorySlugs: true,
          _count: {
            select: {
              media: true,
              reviews: true,
              sponsorships: { where: { status: "APPROVED" } },
            },
          },
        },
      }),
      db.category.findMany({
        where: { parentSlug: null },
        select: { slug: true, children: { select: { slug: true } } },
      }),
      db.event.findMany({
        where: { status: "APPROVED" },
        select: {
          slug: true,
          updatedAt: true,
          description: true,
          sourceId: true,
          claimedAt: true,
          imageUrl: true,
          albumUrl: true,
          videoUrl: true,
          websiteUrl: true,
        },
      }),
      // Feed items are somebody else's article; only our own reporting belongs
      // in the sitemap.
      db.newsItem.findMany({
        where: { status: "PUBLISHED", submittedById: { not: null } },
        select: { id: true, title: true, publishedAt: true },
      }),
      db.blogPost.findMany({
        where: { published: true },
        select: { slug: true, updatedAt: true },
      }),
      db.worshipPlace.findMany({
        where: { status: "APPROVED" },
        select: { slug: true, updatedAt: true },
      }),
      db.club.findMany({
        where: { visibility: "PUBLIC" },
        select: { slug: true, updatedAt: true },
      }),
      db.venue.findMany({ select: { slug: true, id: true, updatedAt: true } }),
    ]);
  // A lone one-liner is a thin page; only posts people answered or liked go in.
  const chats = await db.chatterPost.findMany({
    where: {
      parentId: null,
      hiddenAt: null,
      author: { bannedAt: null },
      OR: [{ replyCount: { gt: 0 } }, { likeCount: { gte: 2 } }],
    },
    orderBy: { createdAt: "desc" },
    take: 2000,
    select: { id: true, createdAt: true, editedAt: true },
  });
  // Category hubs under the indexable floor are noindexed (same rule the
  // page applies), so they stay out of the sitemap too. The count mirrors
  // searchBusinesses: primary, subcategory or extra-category match.
  const catScopes = categories.map((category) => [
    category.slug,
    ...category.children.map((child) => child.slug),
  ]);
  const catCounts = catScopes.map(
    (scope) =>
      businesses.filter(
        (row) =>
          (row.categorySlug && scope.includes(row.categorySlug)) ||
          (row.subcategorySlug && scope.includes(row.subcategorySlug)) ||
          row.extraCategorySlugs.some((slug) => scope.includes(slug)),
      ).length,
  );

  return {
    businesses: businesses
      .filter(
        (row) =>
          !businessIsThin({
            ...row,
            sponsorCount: row._count.sponsorships,
            mediaCount: row._count.media,
            reviewCount: row._count.reviews,
          }),
      )
      .map((row) => ({
        slug: row.slug,
        updatedAt: row.updatedAt.toISOString(),
      })),
    categories: categories
      .filter((_, index) => catCounts[index] >= MIN_INDEXABLE_RESULTS)
      .map((row) => row.slug),
    events: events
      .filter((row) => !eventIsThin(row))
      .map((row) => ({
        slug: row.slug,
        updatedAt: row.updatedAt.toISOString(),
      })),
    reports: reports.map((row) => ({
      path: newsPath(row),
      publishedAt: row.publishedAt.toISOString(),
    })),
    posts: posts.map((row) => ({
      slug: row.slug,
      updatedAt: row.updatedAt.toISOString(),
    })),
    worship: worship.map((row) => ({
      slug: row.slug,
      updatedAt: row.updatedAt.toISOString(),
    })),
    clubs: clubs.map((row) => ({
      slug: row.slug,
      updatedAt: row.updatedAt.toISOString(),
    })),
    venues: venues.map((row) => ({
      path: venuePath(row),
      updatedAt: row.updatedAt.toISOString(),
    })),
    chats: chats.map((row) => ({
      id: row.id,
      updatedAt: (row.editedAt ?? row.createdAt).toISOString(),
    })),
  };
});

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [
    {
      businesses,
      categories,
      events,
      reports,
      posts,
      worship,
      clubs,
      venues,
      chats,
    },
    cities,
    professionals,
  ] = await Promise.all([
    sitemapRows(),
    popularCities(200),
    professionalCount(),
  ]);

  return [
    ...(professionals >= PROFESSIONALS_INDEX_FROM
      ? [
          {
            url: `${base}/professionals`,
            changeFrequency: "daily" as const,
            priority: 0.7,
          },
        ]
      : []),
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/search`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/leads`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/markets`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/games`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/travel`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/travel/guides`, changeFrequency: "weekly", priority: 0.6 },
    ...TRAVEL_GUIDES.map((guide) => ({
      url: `${base}/travel/guides/${guide.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    { url: `${base}/wedding`, changeFrequency: "daily", priority: 0.9 },
    {
      url: `${base}/wedding/requirements`,
      changeFrequency: "hourly",
      priority: 0.7,
    },
    { url: `${base}/real-estate`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/rooms`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/marketplace`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/classifieds`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/dj`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/desi-websites`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/religious`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/events`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/venues`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/news`, changeFrequency: "hourly", priority: 0.7 },
    { url: `${base}/bollywood`, changeFrequency: "hourly", priority: 0.7 },
    { url: `${base}/newspapers`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/city`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/bazaar`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/tools`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/earn`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/earn/side-hustles`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/earn/online-jobs`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/earn/affiliate-programs`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/trending`, changeFrequency: "daily", priority: 0.5 },
    { url: `${base}/festivals`, changeFrequency: "weekly", priority: 0.7 },
    ...FESTIVALS.map((festival) => ({
      url: `${base}/festivals/${festivalSlug(festival)}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    { url: `${base}/visa-bulletin`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/daily`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/events/push`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/usd-to-inr`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/crypto-fear-greed`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/deals`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/shop`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/new-years-eve-dresses`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/blog`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/guide`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/desi-elite`, changeFrequency: "daily", priority: 0.8 },
    {
      url: `${base}/desi-elite/apply`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${base}/desi-elite/awards`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    { url: `${base}/live-radio`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/live-radio/usa`, changeFrequency: "weekly", priority: 0.6 },
    ...usaStations().map((entry) => ({
      url: `${base}${usaStationPath(entry.id)}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    { url: `${base}/live/submit`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/leaderboard`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/live-tv`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/categories`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/connect`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/chatter`, changeFrequency: "hourly", priority: 0.6 },
    { url: `${base}/rishta`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/clubs`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/alumni`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/resources`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/pricing`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/advertise`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/advertise/proposal`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/why-list`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/website`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/website/examples`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/badge`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/ambassador`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/ambassador/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/safety`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/complaints`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/astrology`, changeFrequency: "weekly", priority: 0.7 },
    {
      url: `${base}/astrology/media-kit`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/astrology/special-package`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/astrology/kundli-calculator`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/astrology/panchang`,
      changeFrequency: "daily",
      priority: 0.7,
    },
    ...PANCHANG_CITIES.map((city) => ({
      url: `${base}/astrology/panchang/${city.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    {
      url: `${base}/astrology/horoscope`,
      changeFrequency: "daily",
      priority: 0.7,
    },
    {
      url: `${base}/astrology/palmistry`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...SIGN_SLUGS.map((sign) => ({
      url: `${base}/astrology/horoscope/${sign}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    { url: `${base}/media`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/media/join`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/traffic`, changeFrequency: "hourly", priority: 0.5 },
    { url: `${base}/find`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/rewards`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/report`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/sitemap`, changeFrequency: "daily", priority: 0.4 },
    { url: `${base}/feeds`, changeFrequency: "weekly", priority: 0.4 },
    {
      url: `${base}/website/rss-feed`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    { url: `${base}/contact`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/cookies`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/refunds`, changeFrequency: "yearly", priority: 0.2 },
    ...categories.map((slug) => ({
      url: `${base}/categories/${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...businesses.map((business) => ({
      url: `${base}/business/${business.slug}`,
      lastModified: new Date(business.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...events.map((event) => ({
      url: `${base}/events/${event.slug}`,
      lastModified: new Date(event.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...venues.map((venue) => ({
      url: `${base}${venue.path}`,
      lastModified: new Date(venue.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...clubs.map((club) => ({
      url: `${base}/clubs/${club.slug}`,
      lastModified: new Date(club.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...chats.map((chat) => ({
      url: `${base}${chatterPath(chat.id)}`,
      lastModified: new Date(chat.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
    // City hubs under the indexable-results floor are noindexed; submitting
    // them anyway is the sitemap/robots contradiction crawlers flag.
    ...cities
      .filter((city) => city.count >= MIN_INDEXABLE_RESULTS)
      .map((city) => ({
        url: `${base}/city/${city.slug}`,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    ...reports.map((report) => ({
      url: `${base}${report.path}`,
      lastModified: new Date(report.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...GUIDES.map((guide) => ({
      url: `${base}/guide/${guide.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...ASTROLOGY_GUIDES.map((guide) => ({
      url: `${base}/astrology/${guide.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...COMPLAINT_GUIDES.map((guide) => ({
      url: `${base}/complaints/${guide.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...STATIC_BLOG_POSTS.filter(
      (post) => !posts.some((dbPost) => dbPost.slug === post.slug),
    ).map((post) => ({
      url: `${base}/blog/${post.slug}`,
      lastModified: post.publishedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...posts.map((post) => ({
      url: `${base}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...worship.map((place) => ({
      url: `${base}/religious/${place.slug}`,
      lastModified: new Date(place.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
