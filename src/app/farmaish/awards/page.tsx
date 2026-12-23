import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import {
  formatUsdFromCents,
  PERFORMER_TYPES,
  performerTypeMeta,
} from "@/lib/farmaish";
import { venuePath } from "@/lib/venues";
import { Badge, Card } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title:
    "Best Singer Awards 2027 — Live Audience Leaderboard | GoDesi Farmaish & Jhoomio",
  description:
    "Annual Best Singer Awards 2027 powered by GoDesi Farmaish & Jhoomio. Singers, DJs, bands, and singing clubs ranked by real audience ratings, crowd song votes, and live gigs.",
  alternates: { canonical: "/farmaish/awards" },
  openGraph: {
    title: "Best Singer Awards 2027 — Live Audience Leaderboard",
    description:
      "Hey, are you a singer? Join GoDesi Farmaish / Jhoomio.com free, share your QR code on stage, and climb the Best Singer Awards 2027 leaderboard.",
    images: [
      {
        url: "/banners/jhoomio-farmaish-awards-hero.jpg",
        width: 1536,
        height: 1024,
        alt: "Jhoomio & GoDesi Farmaish — Best Singer Awards 2027",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/banners/jhoomio-farmaish-awards-hero.jpg"],
  },
};

const MIN_QUALIFYING_RATINGS = 3;

type LeaderboardEntry = {
  key: string;
  performerName: string;
  performerType: string;
  latestSlug: string;
  latestTitle: string;
  latestCity: string | null;
  venue: { id: string; slug: string | null; name: string } | null;
  club: { slug: string; name: string } | null;
  sessionsCount: number;
  ratingCount: number;
  starsSum: number;
  avgStars: number;
  weightedStars: number;
  totalVotes: number;
  totalRequests: number;
  totalTipCents: number;
  awardScore: number;
  qualified: boolean;
};

export default async function BestSingerAwardsPage({
  searchParams,
}: {
  searchParams: { type?: string; period?: string };
}) {
  // Inaugural Best Singer Awards 2027 season opens in Dec 2026 so launch & NYE 2027
  // boards count toward the 2027 standings and are not dropped on Jan 1, 2027.
  const seasonYear = Math.max(2027, new Date().getFullYear());
  const period = searchParams.period === "all" ? "all" : String(seasonYear);
  const rawType = (searchParams.type ?? "ALL").toUpperCase();
  const activeType = PERFORMER_TYPES.some((t) => t.value === rawType)
    ? rawType
    : "ALL";

  const seasonStart =
    seasonYear === 2027
      ? new Date(Date.UTC(2026, 11, 1))
      : new Date(Date.UTC(seasonYear, 0, 1));

  const boards = await db.farmaishBoard.findMany({
    where: {
      ...(activeType !== "ALL" ? { performerType: activeType } : {}),
      ...(period !== "all" ? { createdAt: { gte: seasonStart } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 500,
    include: {
      club: { select: { name: true, slug: true } },
      venueRef: { select: { id: true, slug: true, name: true } },
      ratings: { select: { stars: true } },
      requests: { select: { votesCount: true } },
      tips: {
        where: { status: "PAID" },
        select: { amountCents: true },
      },
    },
  });

  // Roll up multiple gigs by the same performer (same creator + normalized stage name)
  // so every live Farmaish session adds to their year-end Best Singer Awards score.
  const grouped = new Map<string, LeaderboardEntry>();
  for (const board of boards) {
    const normName = board.performerName.trim().toLowerCase();
    const key = `${board.createdById}::${normName}`;
    const ratingCount = board.ratings.length;
    const starsSum = board.ratings.reduce((sum, r) => sum + r.stars, 0);
    const totalVotes = board.requests.reduce((sum, r) => sum + r.votesCount, 0);
    const totalRequests = board.requests.length;
    const totalTipCents = board.tips.reduce((sum, t) => sum + t.amountCents, 0);

    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, {
        key,
        performerName: board.performerName,
        performerType: board.performerType,
        latestSlug: board.slug,
        latestTitle: board.title,
        latestCity: board.city,
        venue: board.venueRef,
        club: board.club,
        sessionsCount: 1,
        ratingCount,
        starsSum,
        avgStars: 0,
        weightedStars: 0,
        totalVotes,
        totalRequests,
        totalTipCents,
        awardScore: 0,
        qualified: false,
      });
    } else {
      existing.sessionsCount += 1;
      existing.ratingCount += ratingCount;
      existing.starsSum += starsSum;
      existing.totalVotes += totalVotes;
      existing.totalRequests += totalRequests;
      existing.totalTipCents += totalTipCents;
      if (!existing.venue && board.venueRef) existing.venue = board.venueRef;
      if (!existing.club && board.club) existing.club = board.club;
      if (!existing.latestCity && board.city) existing.latestCity = board.city;
    }
  }

  const entries = Array.from(grouped.values()).map((entry) => {
    const avgStars =
      entry.ratingCount > 0 ? entry.starsSum / entry.ratingCount : 0;
    // Bayesian smoothing toward 4.0★ with prior weight 3 so a single 5★ vote
    // cannot outrank a singer with dozens of verified audience ratings.
    const weightedStars =
      entry.ratingCount > 0
        ? (entry.starsSum + MIN_QUALIFYING_RATINGS * 4.0) /
          (entry.ratingCount + MIN_QUALIFYING_RATINGS)
        : 0;
    const qualified = entry.ratingCount >= MIN_QUALIFYING_RATINGS;
    const awardScore =
      weightedStars * 20 +
      Math.min(entry.ratingCount, 200) * 0.4 +
      Math.min(entry.totalVotes, 500) * 0.15 +
      Math.min(entry.sessionsCount, 30) * 1.5;

    return {
      ...entry,
      avgStars,
      weightedStars,
      awardScore,
      qualified,
    };
  });

  entries.sort((a, b) => {
    if (a.qualified !== b.qualified) return a.qualified ? -1 : 1;
    if (b.awardScore !== a.awardScore) return b.awardScore - a.awardScore;
    if (b.ratingCount !== a.ratingCount) return b.ratingCount - a.ratingCount;
    return b.totalVotes - a.totalVotes;
  });

  const qualifiedEntries = entries.filter((e) => e.qualified);
  const podium = qualifiedEntries.slice(0, 3);
  const totalRatingsAll = entries.reduce((sum, e) => sum + e.ratingCount, 0);
  const totalVotesAll = entries.reduce((sum, e) => sum + e.totalVotes, 0);

  function filterHref(next: { type?: string; period?: string }) {
    const params = new URLSearchParams();
    const t = next.type ?? activeType;
    const p = next.period ?? period;
    if (t && t !== "ALL") params.set("type", t);
    if (p === "all") params.set("period", "all");
    const qs = params.toString();
    return qs ? `/farmaish/awards?${qs}` : "/farmaish/awards";
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="overflow-hidden rounded-3xl border-2 border-amber-400/70 bg-slate-950 shadow-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/banners/jhoomio-farmaish-awards-hero.jpg"
          alt="Jhoomio & GoDesi Farmaish — Best Singer Awards 2027"
          className="h-auto w-full object-cover"
        />
      </div>

      <section className="overflow-hidden rounded-3xl border-2 border-amber-400/70 bg-gradient-to-br from-slate-950 via-amber-950/90 to-slate-950 p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">
            🏆 BestSingerAwards.com · Powered by GoDesi Farmaish &amp; Jhoomio
          </p>
          <Link
            href="/farmaish"
            className="text-xs font-bold text-amber-200 hover:text-white hover:underline"
          >
            Live Farmaish Boards →
          </Link>
        </div>

        <h1 className="mt-2 bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-3xl font-black text-transparent sm:text-4xl">
          {period === "all"
            ? "All-Time Best Singer Awards Leaderboard"
            : `${seasonYear} Best Singer Awards Leaderboard`}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-amber-50/90 sm:text-base">
          Every live song request, crowd upvote, and 1–5★ audience rating on{" "}
          <strong>GoDesi Farmaish / Jhoomio</strong> counts automatically
          toward the Year-End <strong>Best Singer Awards</strong> — crowning our
          community&apos;s top singers, DJs, live bands, and singing clubs.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/farmaish/new"
            className="rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 shadow hover:brightness-105"
          >
            🎤 Nominate Yourself — Start a Farmaish QR Board
          </Link>
          <Link
            href="/farmaish"
            className="rounded-xl border border-amber-300/50 px-4 py-2.5 text-sm font-bold text-amber-100 hover:bg-amber-400/10"
          >
            Browse Live Performers →
          </Link>
        </div>

        <div className="mt-6 grid gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-2xl border border-amber-400/25 bg-white/5 p-3">
            <p className="text-amber-200/80">Performers Ranked</p>
            <p className="mt-1 text-xl font-black text-amber-300">
              {entries.length}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-400/25 bg-white/5 p-3">
            <p className="text-amber-200/80">Qualified Nominees (3+ ★)</p>
            <p className="mt-1 text-xl font-black text-amber-300">
              {qualifiedEntries.length}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-400/25 bg-white/5 p-3">
            <p className="text-amber-200/80">Audience Ratings</p>
            <p className="mt-1 text-xl font-black text-amber-300">
              {totalRatingsAll}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-400/25 bg-white/5 p-3">
            <p className="text-amber-200/80">Crowd Song Votes</p>
            <p className="mt-1 text-xl font-black text-amber-300">
              {totalVotesAll}
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Link
            href={filterHref({ type: "ALL" })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              activeType === "ALL"
                ? "bg-slate-900 text-amber-300"
                : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400"
            }`}
          >
            🏆 All Categories
          </Link>
          {PERFORMER_TYPES.map((t) => (
            <Link
              key={t.value}
              href={filterHref({ type: t.value })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                activeType === t.value
                  ? "bg-slate-900 text-amber-300"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400"
              }`}
            >
              {t.emoji} {t.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white p-1 text-xs font-bold">
          <Link
            href={filterHref({ period: String(seasonYear) })}
            className={`rounded-full px-3 py-1 ${
              period !== "all"
                ? "bg-amber-400 text-slate-950"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {seasonYear} Season
          </Link>
          <Link
            href={filterHref({ period: "all" })}
            className={`rounded-full px-3 py-1 ${
              period === "all"
                ? "bg-amber-400 text-slate-950"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All-Time
          </Link>
        </div>
      </div>

      {podium.length ? (
        <section className="space-y-3">
          <h2 className="text-xl font-black text-slate-900">
            👑 Top Leaders — Qualified for Year-End Trophy
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {podium.map((entry, idx) => {
              const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉";
              const meta = performerTypeMeta(entry.performerType);
              return (
                <Card
                  key={entry.key}
                  className={
                    idx === 0
                      ? "border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-white to-yellow-50 shadow-md"
                      : "border-slate-200 bg-white"
                  }
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-3xl leading-none">{medal}</span>
                    <Badge tone={idx === 0 ? "amber" : "slate"}>
                      #{idx + 1} · {meta.emoji} {meta.label}
                    </Badge>
                  </div>
                  <h3 className="mt-3 text-lg font-black text-slate-900">
                    {entry.performerName}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {entry.latestTitle}
                    {entry.latestCity ? ` · ${entry.latestCity}` : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                    <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-amber-900">
                      ⭐ {entry.avgStars.toFixed(1)} ({entry.ratingCount}{" "}
                      ratings)
                    </span>
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-800">
                      👍 {entry.totalVotes} votes
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                      🎤 {entry.sessionsCount} gig
                      {entry.sessionsCount === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <Link
                      href={`/farmaish/${entry.latestSlug}`}
                      className="font-bold text-indigo-700 hover:underline"
                    >
                      Vote &amp; Rate Live →
                    </Link>
                    {entry.venue ? (
                      <Link
                        href={venuePath(entry.venue)}
                        className="font-semibold text-slate-600 hover:text-indigo-700 hover:underline"
                      >
                        🏛️ {entry.venue.name}
                      </Link>
                    ) : entry.club ? (
                      <Link
                        href={`/clubs/${entry.club.slug}`}
                        className="font-semibold text-slate-600 hover:text-indigo-700 hover:underline"
                      >
                        🎶 {entry.club.name}
                      </Link>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-black text-slate-900">
            Full Standings ({entries.length})
          </h2>
          <p className="text-xs text-slate-500">
            Minimum {MIN_QUALIFYING_RATINGS} verified audience ratings required
            to qualify for the official trophy.
          </p>
        </div>

        {entries.length ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Performer</th>
                    <th className="px-4 py-3">Rating</th>
                    <th className="px-4 py-3">Votes</th>
                    <th className="px-4 py-3">Gigs</th>
                    <th className="px-4 py-3">Tips</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entries.map((entry, idx) => {
                    const meta = performerTypeMeta(entry.performerType);
                    return (
                      <tr key={entry.key} className="hover:bg-amber-50/40">
                        <td className="px-4 py-3 font-black text-slate-900">
                          {entry.qualified ? (
                            idx === 0 ? (
                              "🥇 #1"
                            ) : idx === 1 ? (
                              "🥈 #2"
                            ) : idx === 2 ? (
                              "🥉 #3"
                            ) : (
                              `#${idx + 1}`
                            )
                          ) : (
                            <span className="text-xs font-semibold text-slate-400">
                              Rising
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">
                            {entry.performerName}{" "}
                            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {meta.emoji} {meta.label}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span>{entry.latestTitle}</span>
                            {entry.venue ? (
                              <Link
                                href={venuePath(entry.venue)}
                                className="font-semibold text-indigo-700 hover:underline"
                              >
                                · 🏛️ {entry.venue.name}
                              </Link>
                            ) : null}
                            {entry.club ? (
                              <Link
                                href={`/clubs/${entry.club.slug}`}
                                className="font-semibold text-indigo-700 hover:underline"
                              >
                                · 🎶 {entry.club.name}
                              </Link>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {entry.ratingCount > 0 ? (
                            <div>
                              <span className="font-black text-amber-600">
                                ★ {entry.avgStars.toFixed(1)}
                              </span>
                              <span className="ml-1 text-xs text-slate-500">
                                ({entry.ratingCount})
                              </span>
                              {!entry.qualified ? (
                                <p className="text-[11px] text-slate-400">
                                  Needs {MIN_QUALIFYING_RATINGS - entry.ratingCount}{" "}
                                  more to qualify
                                </p>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              No ratings yet
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-800">
                          👍 {entry.totalVotes}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {entry.sessionsCount}
                        </td>
                        <td className="px-4 py-3 font-semibold text-emerald-700">
                          {entry.totalTipCents > 0
                            ? formatUsdFromCents(entry.totalTipCents)
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/farmaish/${entry.latestSlug}`}
                            className="inline-block rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                          >
                            Rate / Request →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <Card className="space-y-3 border-amber-200 bg-amber-50/40 text-center">
            <p className="text-base font-black text-slate-900">
              Be the first nominee on the {seasonYear} Best Singer Awards
              Leaderboard!
            </p>
            <p className="mx-auto max-w-lg text-sm text-slate-600">
              Create your free GoDesi Farmaish / Jhoomio QR board, put it on the
              stage or venue tables at your next performance, and let your
              audience request songs, vote, and rate you live.
            </p>
            <div>
              <Link
                href="/farmaish/new"
                className="inline-block rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-slate-950 shadow hover:bg-amber-300"
              >
                🎤 Start Your Farmaish Board &amp; QR Code →
              </Link>
            </div>
          </Card>
        )}
      </section>

      <Card className="grid gap-4 border-amber-200 bg-gradient-to-r from-amber-50 via-white to-indigo-50 sm:grid-cols-3">
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-amber-800">
            1. Perform with Your QR Code
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Create a free Farmaish board for every wedding, party, restaurant
            night, or singing club meetup.
          </p>
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-amber-800">
            2. Earn Real Audience Votes
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Guests scan to request songs, tip for priority, upvote favorites,
            and leave verified 1–5★ ratings.
          </p>
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-amber-800">
            3. Win Year-End Recognition
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Top qualified singers, DJs, bands, and clubs are honored at the
            annual GoDesi Best Singer Awards celebration.
          </p>
        </div>
      </Card>
    </div>
  );
}
