import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { getCurrentUser, can } from "@/lib/auth";
import { levelFor } from "@/lib/journalists";
import { JournalistBadge } from "@/components/JournalistBadge";
import { ReportVerdicts } from "@/components/ReportVerdicts";
import { ShareButtons } from "@/components/ShareButtons";
import { StoryBody } from "@/components/StoryBody";
import { ListenButton } from "@/components/ListenButton";
import { GujaratiButton } from "@/components/GujaratiButton";
import { SidebarBanners } from "@/components/Banners";
import { Card } from "@/components/ui";
import { InArticleAd } from "@/components/InArticleAd";
import { citySlug } from "@/lib/citySlug";
import { PhotoAlbumGallery } from "@/components/PhotoAlbumGallery";
import { SocialEmbed, isEmbeddable } from "@/components/SocialEmbed";
import { proxyImage } from "@/lib/proxyImage";
import { siteUrl } from "@/lib/format";
import { isOriginalReport, newsIdFromParam, newsPath } from "@/lib/newsLinks";
import { ANONYMOUS_BYLINE } from "@/lib/newsTopics";
import { metaDescription, pageTitle } from "@/lib/seo";
import { THANKSGIVING } from "@/lib/thanksgiving";

export const dynamic = "force-dynamic";

const loadReport = cache(async (param: string) => {
  return db.newsItem.findUnique({
    where: { id: newsIdFromParam(param) },
    include: {
      submittedBy: {
        select: { id: true, name: true, username: true, avatarUrl: true },
      },
    },
  });
});

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const report = await loadReport(params.id);
  if (!report) return { title: "Report not found" };

  // Syndicated feed items are somebody else's article: ranking our copy of it
  // would be duplicate content, so only our own reporting is indexed.
  const original = isOriginalReport(report);

  return {
    title: pageTitle(report.title),
    description: metaDescription(
      report.summary,
      `Reported by ${report.submittedById ? report.source : `GoDesi Editor via ${report.source}`} on GoDesi — the desi community news wire.`,
    ),
    alternates: original ? { canonical: newsPath(report) } : undefined,
    robots: original ? undefined : { index: false, follow: true },
    openGraph: { images: report.imageUrl ? [report.imageUrl] : [] },
  };
}

function when(date: Date) {
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function ReportPage({
  params,
}: {
  params: { id: string };
}) {
  const [report, user] = await Promise.all([
    loadReport(params.id),
    getCurrentUser(),
  ]);
  if (!report) notFound();

  const canonical = newsPath(report);
  if (`/news/${params.id}` !== canonical) redirect(canonical);

  if (report.guid === THANKSGIVING.articleGuid) {
    await db.promoEvent
      .create({
        data: { campaign: THANKSGIVING.campaign, kind: "view", target: "article" },
      })
      .catch(() => null);
  }

  const isStaff = user ? can(user, "news") : false;
  const isAuthor = report.submittedById === user?.id;
  if (report.status !== "PUBLISHED" && !isStaff && !isAuthor) notFound();

  const [counts, mine, approved, related] = await Promise.all([
    db.newsVerification.groupBy({
      by: ["verdict"],
      where: { newsId: report.id },
      _count: { _all: true },
    }),
    user
      ? db.newsVerification.findUnique({
          where: { newsId_userId: { newsId: report.id, userId: user.id } },
          select: { verdict: true },
        })
      : null,
    report.submittedById
      ? db.newsItem.count({
          where: {
            submittedById: report.submittedById,
            status: "PUBLISHED",
            anonymous: false,
          },
        })
      : 0,
    db.newsItem.findMany({
      where: {
        status: "PUBLISHED",
        id: { not: report.id },
        OR: [
          { topic: report.topic },
          ...(report.city ? [{ city: report.city }] : []),
        ],
      },
      orderBy: { publishedAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        summary: true,
        imageUrl: true,
        source: true,
        publishedAt: true,
      },
    }),
  ]);

  const count = (verdict: "CONFIRMED" | "DOUBTED" | "FAKE") =>
    counts.find((row) => row.verdict === verdict)?._count._all ?? 0;

  const place = [report.city, report.state, report.country]
    .filter(Boolean)
    .join(", ");

  /** Member reports carry their own photos; feed stories only the one image. */
  const hero = report.photoUrls.length ? null : report.imageUrl;

  return (
    <div className="flex gap-6">
      <article className="min-w-0 flex-1 space-y-4">
        <Card className="space-y-3">
          {report.status !== "PUBLISHED" ? (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
              {report.status === "PENDING"
                ? "With the news desk — only you and our team can see this."
                : "This report was not published."}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {report.category ? (
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 font-bold text-indigo-700">
                {report.category}
              </span>
            ) : null}
            {place ? (
              report.city ? (
                <Link
                  href={`/city/${citySlug(report.city)}`}
                  className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600 hover:bg-indigo-100 hover:text-indigo-700"
                  title={`Everything desi in ${report.city}`}
                >
                  📍 {place}
                </Link>
              ) : (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                  📍 {place}
                </span>
              )
            ) : null}
            {report.happenedAt ? (
              <span className="text-slate-500">
                🕒 {when(report.happenedAt)}
              </span>
            ) : null}
          </div>

          <h1 className="text-2xl font-black leading-tight">{report.title}</h1>

          <ListenButton title={report.title} text={report.summary} />

          <GujaratiButton />

          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span>
              {report.submittedById
                ? report.source
                : `GoDesi Editor · via ${report.source}`}{" "}
              · {when(report.publishedAt)}
            </span>
            {(isAuthor || isStaff) && report.submittedById ? (
              <Link
                href={`/news/${report.id}/edit`}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                ✏️ Edit {isAuthor ? "your story" : "story"}
              </Link>
            ) : null}
          </div>

          {hero ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={proxyImage(hero)}
              alt={report.title}
              className="max-h-[26rem] w-full rounded-2xl object-cover"
            />
          ) : null}

          {report.anonymous ? (
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-xs">
                👤
              </span>
              <span className="font-semibold">{ANONYMOUS_BYLINE}</span>
              <span className="text-xs text-slate-500">
                · name on record with the news desk
              </span>
            </div>
          ) : report.submittedBy ? (
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
              {report.submittedBy.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={report.submittedBy.avatarUrl}
                  alt={report.submittedBy.name ?? "Godesi member"}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-indigo-500 text-xs font-bold text-white">
                  {report.submittedBy.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              {report.submittedBy.username ? (
                <Link
                  href={`/${report.submittedBy.username}`}
                  className="font-semibold hover:text-indigo-600"
                >
                  {report.submittedBy.name}
                </Link>
              ) : (
                <span className="font-semibold">{report.submittedBy.name}</span>
              )}
              <JournalistBadge level={levelFor(approved)} />
            </div>
          ) : null}

          <StoryBody text={report.summary} />

          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs font-semibold">
            {Array.from(
              new Set(
                [
                  "#godesi",
                  report.topic
                    ? `#${report.topic.trim().replace(/\s+/g, " ")}`
                    : null,
                  report.city
                    ? `#${report.city.trim().replace(/\s+/g, " ")}`
                    : null,
                  report.country
                    ? `#${report.country.trim().replace(/\s+/g, " ")}`
                    : null,
                ].filter((tag): tag is string => Boolean(tag && tag.length > 1)),
              ),
            ).map((tag) => (
              <Link
                key={tag}
                href={`/trending?tag=${encodeURIComponent(tag)}`}
                className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-indigo-700 hover:bg-indigo-100"
              >
                {tag}
              </Link>
            ))}
          </div>

          {report.topic === "consumer" ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Had the same experience? File it where it counts —{" "}
              <Link href="/complaints" className="font-bold underline">
                step-by-step complaint guides
              </Link>{" "}
              — then{" "}
              <Link
                href="/news/report?topic=consumer"
                className="font-bold underline"
              >
                post your own alert
              </Link>
              . This is one member&apos;s account, read by the news desk; it is
              not a finding by any authority.
            </div>
          ) : null}

          <InArticleAd />

          {/* Member reports are written here, so there is no outside publisher
              to send the reader to — the link only belongs on imported news. */}
          {!report.submittedById &&
          report.link &&
          report.link !== report.sourceUrl ? (
            <a
              href={report.link}
              target="_blank"
              rel="noreferrer nofollow"
              className="inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
            >
              Read the full story at {report.source} →
            </a>
          ) : null}

          {report.photoUrls.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {report.photoUrls.map((url) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={url}
                  src={url}
                  alt={`Photo from the report: ${report.title}`}
                  className="w-full rounded-2xl object-cover"
                  loading="lazy"
                />
              ))}
            </div>
          ) : null}

          <PhotoAlbumGallery url={report.albumUrl} heading="More photos" />

          {report.videoUrl ? (
            <SocialEmbed url={report.videoUrl} label="Watch the video" />
          ) : null}

          {report.sourceUrl && isEmbeddable(report.sourceUrl) ? (
            <SocialEmbed url={report.sourceUrl} label="See the original post" />
          ) : null}

          <dl className="grid gap-2 rounded-2xl bg-slate-50 p-3 text-sm sm:grid-cols-2">
            {report.sourceType ? (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Where the reporter saw it
                </dt>
                <dd className="font-semibold text-slate-700">
                  {report.sourceType}
                </dd>
              </div>
            ) : null}
            {report.sourceUrl ? (
              <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Source link
                </dt>
                <dd className="truncate">
                  <a
                    href={report.sourceUrl}
                    target="_blank"
                    rel="noreferrer nofollow"
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    {report.sourceUrl}
                  </a>
                </dd>
              </div>
            ) : null}
            {report.declaredAt ? (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Reporter&rsquo;s declaration
                </dt>
                <dd className="text-slate-600">
                  Witnessed or verified personally · media unedited · location
                  and time accurate · not AI-generated
                </dd>
              </div>
            ) : null}
          </dl>

          <ReportVerdicts
            newsId={report.id}
            counts={{
              confirmed: count("CONFIRMED"),
              doubted: count("DOUBTED"),
              fake: count("FAKE"),
            }}
            mine={mine?.verdict ?? null}
            canVote={Boolean(user)}
            isAuthor={isAuthor}
          />

          <ShareButtons url={`${siteUrl()}${canonical}`} title={report.title} />

          <p className="text-xs text-slate-500">
            Godesi is not the publisher of member reports and does not witness
            them. Read our{" "}
            <Link href="/terms" className="font-semibold underline">
              terms
            </Link>
            . Something wrong?{" "}
            <Link href="/contact" className="font-semibold underline">
              Tell the news desk
            </Link>
            .
          </p>
        </Card>

        <Card className="space-y-3 border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-amber-50">
          <h2 className="text-lg font-black text-slate-900">
            📰 Do you have news to report?
          </h2>
          <p className="text-sm text-slate-700">
            Write news for your desi community — a festival, a store opening, a
            scam warning or a local win — and get{" "}
            <strong>accredited as a GoDesi Journalist</strong>. Keep reporting
            to climb the ladder from{" "}
            <strong>Contributor → Reporter → Editor</strong> and unlock your
            official GoDesi press card.
          </p>
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
            🔥 <strong>Pro tip:</strong> Share your story with{" "}
            <Link
              href="/trending?tag=%23godesi"
              className="font-bold text-indigo-700 underline"
            >
              #godesi
            </Link>{" "}
            — it&rsquo;s the <strong>#1 trending hashtag</strong> on X (Twitter)
            and multiplies your reach across the desi network.
          </p>
          <div className="flex flex-wrap gap-2 text-sm font-bold">
            <Link
              href="/news/report"
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-white hover:bg-indigo-700"
            >
              ✍️ Write &amp; report news
            </Link>
            <Link
              href="/journalists"
              className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-indigo-700 hover:bg-indigo-50"
            >
              🪪 Get accredited as a journalist
            </Link>
            <Link
              href="/trending?tag=%23godesi"
              className="rounded-xl border border-amber-300 bg-amber-100/70 px-3.5 py-2 text-amber-950 hover:bg-amber-100"
            >
              🔥 #godesi trending
            </Link>
          </div>
        </Card>

        {related.length ? (
          <Card className="space-y-3">
            <h2 className="text-lg font-black">More desi news</h2>
            <div className="grid gap-3 sm:grid-cols-2 [&>*]:min-w-0">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={newsPath(item)}
                  className="flex gap-3 rounded-2xl border border-slate-200 p-2 transition hover:border-indigo-300 hover:shadow-sm"
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={proxyImage(item.imageUrl)}
                      alt={item.title}
                      loading="lazy"
                      className="h-16 w-20 shrink-0 rounded-xl object-cover"
                    />
                  ) : null}
                  <span className="min-w-0">
                    <span className="line-clamp-2 block text-sm font-bold text-slate-900">
                      {item.title}
                    </span>
                    <span className="mt-1 block truncate text-xs text-slate-500">
                      {item.source}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        ) : null}

        <Card className="space-y-2">
          <div className="flex flex-wrap gap-2 text-sm font-bold">
            <Link
              href="/events"
              className="rounded-xl border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
            >
              Desi events near you
            </Link>
            <Link
              href="/search"
              className="rounded-xl border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
            >
              Find a desi business
            </Link>
          </div>
        </Card>

        <Link
          href="/news"
          className="inline-block text-sm font-semibold text-indigo-600 hover:underline"
        >
          ← All news
        </Link>
      </article>

      <SidebarBanners />
    </div>
  );
}
