import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatUsdFromCents, performerTypeMeta } from "@/lib/farmaish";
import { Badge, Card } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GoDesi Farmaish — Live Song Requests, Tips, Voting & Singer Ratings",
  description:
    "Scan a singer or DJ's QR code to request a song (Farmaish), tip to jump the priority queue, vote on crowd favorites, and rate the performer live.",
  alternates: { canonical: "/farmaish" },
  openGraph: {
    title: "Jhoomio · GoDesi Farmaish — Live Song Requests, Tips & Voting",
    description:
      "Scan, request your favorite song, tip to boost priority, vote, and rate live singers & DJs on GoDesi Farmaish / Jhoomio.com.",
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

export default async function FarmaishDirectoryPage() {
  const boards = await db.farmaishBoard.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 40,
    include: {
      club: { select: { name: true, slug: true } },
      _count: { select: { requests: true, ratings: true } },
      ratings: { select: { stars: true } },
      tips: { where: { status: "PAID" }, select: { amountCents: true } },
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="overflow-hidden rounded-3xl border border-amber-400/50 bg-slate-950 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/banners/jhoomio-farmaish-awards-hero.jpg"
          alt="Jhoomio & GoDesi Farmaish — Scan, Request, Vote, Tip & Best Singer Awards 2027"
          className="h-auto w-full object-cover"
        />
      </div>

      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-900 to-fuchsia-800 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
          🎤 GoDesi Farmaish · Jhoomio Live Music &amp; Singing Clubs
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">
          GoDesi Farmaish — Live Song Requests &amp; Tips
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-white/90 sm:text-base">
          Singers, DJs, and GoDesi Singing Clubs create a live Farmaish board
          with a scannable QR code. Guests request songs, tip via Stripe to
          boost priority, upvote crowd favorites, and rate the singer live.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/farmaish/new"
            className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-slate-950 shadow hover:bg-amber-300"
          >
            + Start a Farmaish Board &amp; Get QR Code
          </Link>
          <Link
            href="/farmaish/awards"
            className="rounded-xl border border-amber-300/60 bg-amber-400/15 px-4 py-2.5 text-sm font-bold text-amber-200 hover:bg-amber-400/25"
          >
            🏆 Best Singer Awards Leaderboard
          </Link>
          <Link
            href="/clubs"
            className="rounded-xl border border-white/40 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10"
          >
            Browse GoDesi Singing Clubs →
          </Link>
        </div>

        <div className="mt-6 grid gap-3 text-xs sm:grid-cols-4">
          {[
            {
              icon: "📱",
              title: "1. Scan QR Code",
              text: "Singer prints or puts the QR code on the stage screen.",
            },
            {
              icon: "💵",
              title: "2. Request & Tip",
              text: "Higher Stripe tips automatically jump to the top of the queue.",
            },
            {
              icon: "👍",
              title: "3. Crowd Votes",
              text: "Guests upvote songs they want to hear next — more votes, more singing.",
            },
            {
              icon: "⭐",
              title: "4. Rate the Singer",
              text: "Audience leaves live 1–5 star ratings and compliments.",
            },
          ].map((step) => (
            <div key={step.title} className="rounded-2xl bg-white/10 p-3">
              <p className="font-bold text-white">
                {step.icon} {step.title}
              </p>
              <p className="mt-1 text-white/80">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-black text-slate-900">
            Live &amp; Recent Farmaish Boards
          </h2>
          <Link
            href="/farmaish/new"
            className="text-sm font-bold text-indigo-700 hover:underline"
          >
            Create yours free →
          </Link>
        </div>

        {boards.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => {
              const meta = performerTypeMeta(board.performerType);
              const totalTipCents = board.tips.reduce(
                (sum, t) => sum + t.amountCents,
                0,
              );
              const avgStars = board.ratings.length
                ? (
                    board.ratings.reduce((sum, r) => sum + r.stars, 0) /
                    board.ratings.length
                  ).toFixed(1)
                : null;

              return (
                <Link
                  key={board.id}
                  href={`/farmaish/${board.slug}`}
                  className="group block"
                >
                  <Card className="flex h-full flex-col justify-between gap-3 transition group-hover:border-indigo-300 group-hover:shadow-md">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          tone={
                            board.status === "OPEN"
                              ? "green"
                              : board.status === "PAUSED"
                                ? "amber"
                                : "slate"
                          }
                        >
                          {board.status === "OPEN"
                            ? "🟢 Live — Open"
                            : board.status === "PAUSED"
                              ? "⏸ Paused"
                              : "Ended"}
                        </Badge>
                        <span className="text-xs font-semibold text-slate-500">
                          {meta.emoji} {meta.label}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-black text-slate-900 group-hover:text-indigo-700">
                          {board.title}
                        </h3>
                        <p className="text-sm font-semibold text-indigo-700">
                          {board.performerName}
                        </p>
                      </div>

                      {board.venue || board.city ? (
                        <p className="text-xs text-slate-600">
                          📍 {[board.venue, board.city].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}

                      {board.club ? (
                        <p className="text-xs font-semibold text-fuchsia-700">
                          🎶 Club: {board.club.name}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                      <span>🎵 {board._count.requests} requests</span>
                      {totalTipCents > 0 ? (
                        <span className="font-bold text-amber-700">
                          💛 {formatUsdFromCents(totalTipCents)} tips
                        </span>
                      ) : null}
                      {avgStars ? (
                        <span className="font-bold text-slate-800">
                          ⭐ {avgStars} ({board._count.ratings})
                        </span>
                      ) : (
                        <span>Open QR →</span>
                      )}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card className="space-y-3 text-center">
            <p className="text-lg font-bold text-slate-900">
              No live Farmaish boards yet
            </p>
            <p className="text-sm text-slate-600">
              Start the first live song-request board for your Singing Club,
              karaoke night, DJ set, or wedding reception — you&rsquo;ll get a
              scannable QR code immediately.
            </p>
            <div>
              <Link
                href="/farmaish/new"
                className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
              >
                + Start a Farmaish Board
              </Link>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
