import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/format";
import { stripeEnabled } from "@/lib/stripe";
import { venuePath } from "@/lib/venues";
import {
  canManageFarmaishBoard,
  confirmFarmaishTipFromSession,
  FARMAISH_VISITOR_COOKIE,
  formatUsdFromCents,
  performerTypeMeta,
  QUICK_TIP_AMOUNTS_USD,
  verifyFarmaishVisitorCookie,
} from "@/lib/farmaish";
import {
  rateFarmaishPerformerAction,
  tipFarmaishRequestAction,
  toggleFarmaishBoardStatusAction,
  updateFarmaishRequestStatusAction,
  voteFarmaishRequestAction,
} from "@/app/actions/farmaish";
import { FarmaishRequestForm } from "@/components/FarmaishRequestForm";
import { ShareButtons } from "@/components/ShareButtons";
import { Alert, Badge, Card } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const board = await db.farmaishBoard.findUnique({
    where: { slug: params.slug },
    select: { title: true, performerName: true, city: true, slug: true },
  });
  if (!board) return { title: "Farmaish board not found | GoDesi" };
  return {
    title: `${board.title} — ${board.performerName} | GoDesi Farmaish`,
    description: `Request a song (Farmaish), tip to jump the priority queue, vote on crowd favorites, and rate ${board.performerName} live on GoDesi.`,
    alternates: { canonical: `/farmaish/${board.slug}` },
  };
}

export default async function FarmaishBoardPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: {
    created?: string;
    requested?: string;
    tipped?: string;
    tip_cancelled?: string;
    rated?: string;
    error?: string;
  };
}) {
  let justTipped = false;
  if (searchParams.tipped) {
    justTipped = await confirmFarmaishTipFromSession(searchParams.tipped);
  }

  const [board, user] = await Promise.all([
    db.farmaishBoard.findUnique({
      where: { slug: params.slug },
      include: {
        club: { select: { name: true, slug: true } },
        venueRef: {
          select: { id: true, slug: true, name: true, city: true, state: true },
        },
        requests: {
          orderBy: [
            { tipCents: "desc" },
            { votesCount: "desc" },
            { createdAt: "asc" },
          ],
          include: {
            votes: { select: { voterKey: true } },
          },
        },
        ratings: {
          orderBy: { createdAt: "desc" },
          take: 25,
        },
        tips: {
          where: { status: "PAID" },
          select: { amountCents: true, platformFeeCents: true },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!board) notFound();

  const meta = performerTypeMeta(board.performerType);
  const canManage = canManageFarmaishBoard(board, user);
  const vKey =
    verifyFarmaishVisitorCookie(
      cookies().get(FARMAISH_VISITOR_COOKIE)?.value,
    ) ?? "";
  const stripeReady = stripeEnabled();

  const [ratingStats, myRating] = await Promise.all([
    db.farmaishRating.aggregate({
      where: { boardId: board.id },
      _avg: { stars: true },
      _count: { _all: true },
    }),
    vKey
      ? db.farmaishRating.findUnique({
          where: { boardId_raterKey: { boardId: board.id, raterKey: vKey } },
        })
      : Promise.resolve(null),
  ]);

  const minTipCents = board.minTipUsd * 100;
  const nowSinging = board.requests.filter((r) => r.status === "SINGING");
  const queued = board.requests.filter(
    (r) =>
      r.status === "QUEUED" && (minTipCents === 0 || r.tipCents >= minTipCents),
  );
  const completed = board.requests.filter(
    (r) => r.status === "SUNG" || r.status === "SKIPPED",
  );

  const totalTipCents = board.tips.reduce((sum, t) => sum + t.amountCents, 0);
  const totalFeeCents = board.tips.reduce(
    (sum, t) => sum + t.platformFeeCents,
    0,
  );
  const netTipCents = Math.max(0, totalTipCents - totalFeeCents);

  const ratingCount = ratingStats._count._all;
  const avgStars =
    ratingCount && ratingStats._avg.stars !== null
      ? ratingStats._avg.stars.toFixed(1)
      : null;

  const boardUrl = `${siteUrl()}/farmaish/${board.slug}`;
  const qrUrl = `/api/qr/farmaish/${board.slug}`;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {searchParams.created === "1" ? (
        <Alert tone="success">
          Your live Farmaish board is ready! Download or display the QR code on
          the right so your audience can scan and request songs.
        </Alert>
      ) : justTipped ? (
        <Alert tone="success">
          Thank you! Your Stripe tip is confirmed and your song has jumped up in
          priority.
        </Alert>
      ) : searchParams.requested === "1" ? (
        <Alert tone="success">
          Your song request is in the queue!{" "}
          {searchParams.tip_cancelled === "1"
            ? "(Tip checkout was cancelled — you can still boost it anytime below.)"
            : ""}
        </Alert>
      ) : searchParams.rated === "1" ? (
        <Alert tone="success">
          Thanks for rating {board.performerName}!
        </Alert>
      ) : searchParams.error === "closed" ? (
        <Alert tone="info">
          This Farmaish board is currently paused or ended.
        </Alert>
      ) : searchParams.error === "min_tip" ? (
        <Alert tone="error">
          This board requires a minimum tip of ${board.minTipUsd} per request.
        </Alert>
      ) : searchParams.error === "stripe_unavailable" ? (
        <Alert tone="info">
          Card tips are temporarily unavailable — free requests and voting still
          work.
        </Alert>
      ) : null}

      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-900 to-fuchsia-800 p-5 text-white shadow-lg sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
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
                ? "🟢 Live — Accepting Requests"
                : board.status === "PAUSED"
                  ? "⏸ Paused"
                  : "Session Ended"}
            </Badge>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold">
              {meta.emoji} {meta.label}
            </span>
            {board.club ? (
              <Link
                href={`/clubs/${board.club.slug}`}
                className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-200 hover:bg-amber-400/30"
              >
                🎶 {board.club.name} →
              </Link>
            ) : null}
            {board.venueRef ? (
              <Link
                href={venuePath(board.venueRef)}
                className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-bold text-emerald-100 hover:bg-emerald-400/30"
              >
                🏛️ {board.venueRef.name} →
              </Link>
            ) : null}
          </div>
          <Link
            href="/farmaish"
            className="text-xs font-bold text-white/80 hover:text-white hover:underline"
          >
            All Farmaish boards →
          </Link>
        </div>

        <h1 className="mt-3 text-2xl font-black sm:text-3xl">{board.title}</h1>
        <p className="mt-1 text-base font-bold text-amber-300">
          Featuring {board.performerName}
          {board.venueRef ? (
            <>
              {" · "}
              <Link
                href={venuePath(board.venueRef)}
                className="underline decoration-amber-300/60 underline-offset-4 hover:text-white"
              >
                {board.venue || board.venueRef.name}
              </Link>
              {board.city ? `, ${board.city}` : ""}
            </>
          ) : board.venue || board.city ? (
            ` · ${[board.venue, board.city].filter(Boolean).join(", ")}`
          ) : (
            ""
          )}
        </p>
        {board.bio ? (
          <p className="mt-2 max-w-2xl text-sm text-white/85">{board.bio}</p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-3 text-xs font-bold">
          <span className="rounded-xl bg-white/10 px-3 py-1.5">
            🎵 {queued.length} in queue
          </span>
          <span className="rounded-xl bg-white/10 px-3 py-1.5">
            💛 {formatUsdFromCents(totalTipCents)} tipped
          </span>
          <span className="rounded-xl bg-white/10 px-3 py-1.5">
            ⭐{" "}
            {avgStars
              ? `${avgStars} / 5 (${ratingCount} rating${ratingCount === 1 ? "" : "s"})`
              : "Be the first to rate"}
          </span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          {nowSinging.length ? (
            <section className="rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-white to-fuchsia-50 p-4 shadow-sm">
              <p className="text-xs font-black uppercase tracking-wider text-amber-700">
                🎙️ Now Singing on Stage
              </p>
              {nowSinging.map((song) => (
                <div
                  key={song.id}
                  className="mt-1.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-lg font-black text-slate-900">
                      {song.songTitle}
                      {song.artist ? (
                        <span className="font-semibold text-slate-500">
                          {" "}
                          — {song.artist}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-slate-600">
                      Requested by <strong>{song.requesterName}</strong>
                      {song.dedication ? ` · “${song.dedication}”` : ""}
                    </p>
                  </div>
                  {canManage ? (
                    <form action={updateFarmaishRequestStatusAction}>
                      <input type="hidden" name="requestId" value={song.id} />
                      <input type="hidden" name="status" value="SUNG" />
                      <button
                        type="submit"
                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        ✓ Mark Done
                      </button>
                    </form>
                  ) : null}
                </div>
              ))}
            </section>
          ) : null}

          {board.status === "OPEN" ? (
            <Card id="request" className="space-y-3">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  🎤 Make a Farmaish (Request a Song)
                </h2>
                <p className="text-xs text-slate-600">
                  Higher tips jump to the top of the singer&rsquo;s queue. More
                  crowd votes move free songs up faster!
                </p>
              </div>
              <FarmaishRequestForm
                boardId={board.id}
                minTipUsd={board.minTipUsd}
                stripeReady={stripeReady}
              />
            </Card>
          ) : null}

          <section id="queue" className="scroll-mt-24 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-black text-slate-900">
                🔥 Live Priority Queue ({queued.length})
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                Sorted by highest tip → most votes
              </p>
            </div>

            {queued.length ? (
              <div className="space-y-3">
                {queued.map((song, index) => {
                  const alreadyVoted =
                    Boolean(vKey) &&
                    song.votes.some((v) => v.voterKey === vKey);
                  return (
                    <Card
                      key={song.id}
                      className={`space-y-2.5 ${
                        index === 0
                          ? "border-amber-300 bg-amber-50/30"
                          : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                              index === 0
                                ? "bg-amber-500 text-white"
                                : index === 1
                                  ? "bg-indigo-600 text-white"
                                  : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            #{index + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-base font-black text-slate-900">
                              {song.songTitle}
                              {song.artist ? (
                                <span className="font-medium text-slate-500">
                                  {" "}
                                  · {song.artist}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-slate-600">
                              Requested by <strong>{song.requesterName}</strong>
                              {song.dedication
                                ? ` · “${song.dedication}”`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {song.tipCents > 0 ? (
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
                              💛 {formatUsdFromCents(song.tipCents)} tipped
                            </span>
                          ) : null}

                          <form action={voteFarmaishRequestAction}>
                            <input
                              type="hidden"
                              name="requestId"
                              value={song.id}
                            />
                            <button
                              type="submit"
                              disabled={alreadyVoted || board.status === "ENDED"}
                              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                                alreadyVoted
                                  ? "border border-indigo-200 bg-indigo-50 text-indigo-700"
                                  : "border border-slate-300 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50"
                              }`}
                            >
                              👍 {alreadyVoted ? "Voted" : "Vote"} (
                              {song.votesCount})
                            </button>
                          </form>
                        </div>
                      </div>

                      {stripeReady && board.status !== "ENDED" ? (
                        <details className="rounded-xl bg-slate-50 px-3 py-2 text-xs">
                          <summary className="cursor-pointer font-bold text-amber-800 hover:underline">
                            💵 Boost this song higher with a tip →
                          </summary>
                          <form
                            action={tipFarmaishRequestAction}
                            className="mt-2 flex flex-wrap items-center gap-2"
                          >
                            <input
                              type="hidden"
                              name="requestId"
                              value={song.id}
                            />
                            <input
                              name="tipperName"
                              maxLength={60}
                              placeholder="Your name (optional)"
                              className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                            />
                            <select
                              name="tipUsd"
                              defaultValue="10"
                              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-amber-900"
                            >
                              {QUICK_TIP_AMOUNTS_USD.map((amt) => (
                                <option key={amt} value={amt}>
                                  Tip ${amt}
                                </option>
                              ))}
                              <option value="100">Tip $100</option>
                            </select>
                            <button
                              type="submit"
                              className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-black text-slate-950 hover:bg-amber-400"
                            >
                              Boost via Stripe →
                            </button>
                          </form>
                        </details>
                      ) : null}

                      {canManage ? (
                        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Stage controls:
                          </span>
                          <form action={updateFarmaishRequestStatusAction}>
                            <input
                              type="hidden"
                              name="requestId"
                              value={song.id}
                            />
                            <input
                              type="hidden"
                              name="status"
                              value="SINGING"
                            />
                            <button
                              type="submit"
                              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-indigo-700"
                            >
                              ▶ Now Singing
                            </button>
                          </form>
                          <form action={updateFarmaishRequestStatusAction}>
                            <input
                              type="hidden"
                              name="requestId"
                              value={song.id}
                            />
                            <input type="hidden" name="status" value="SUNG" />
                            <button
                              type="submit"
                              className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                            >
                              ✓ Sung
                            </button>
                          </form>
                          <form action={updateFarmaishRequestStatusAction}>
                            <input
                              type="hidden"
                              name="requestId"
                              value={song.id}
                            />
                            <input
                              type="hidden"
                              name="status"
                              value="SKIPPED"
                            />
                            <button
                              type="submit"
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                            >
                              Skip
                            </button>
                          </form>
                        </div>
                      ) : null}
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="text-center text-sm text-slate-600">
                No songs in the queue yet — be the first to request a song above!
              </Card>
            )}
          </section>

          {completed.length ? (
            <details className="rounded-2xl border border-slate-200 bg-white p-4">
              <summary className="cursor-pointer text-sm font-bold text-slate-700">
                🎶 Already sung / completed ({completed.length})
              </summary>
              <ul className="mt-3 divide-y divide-slate-100 text-xs">
                {completed.map((song) => (
                  <li
                    key={song.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <span>
                      <strong>{song.songTitle}</strong>
                      {song.artist ? ` · ${song.artist}` : ""} —{" "}
                      {song.requesterName}
                    </span>
                    <span className="text-slate-500">
                      {song.status === "SUNG" ? "✓ Sung" : "Skipped"}
                      {song.tipCents > 0
                        ? ` · ${formatUsdFromCents(song.tipCents)}`
                        : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          <Card id="ratings" className="scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  ⭐ Rate {board.performerName}
                </h2>
                <p className="text-xs text-slate-600">
                  Enjoying the music? Leave a quick star rating and cheer!
                </p>
              </div>
              {avgStars ? (
                <div className="rounded-xl bg-amber-50 px-3 py-1.5 text-right">
                  <p className="text-lg font-black text-amber-700">
                    ★ {avgStars}
                  </p>
                  <p className="text-[11px] font-semibold text-amber-900">
                    {ratingCount} rating{ratingCount === 1 ? "" : "s"}
                  </p>
                </div>
              ) : null}
            </div>

            <form action={rateFarmaishPerformerAction} className="space-y-3">
              <input type="hidden" name="boardId" value={board.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rater-name"
                    className="mb-1 block text-xs font-bold text-slate-700"
                  >
                    Your name
                  </label>
                  <input
                    id="rater-name"
                    name="raterName"
                    maxLength={60}
                    defaultValue={myRating?.raterName ?? ""}
                    placeholder="e.g. Neha"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rater-stars"
                    className="mb-1 block text-xs font-bold text-slate-700"
                  >
                    Rating
                  </label>
                  <select
                    id="rater-stars"
                    name="stars"
                    defaultValue={String(myRating?.stars ?? 5)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-amber-700"
                  >
                    <option value="5">★★★★★ (5 — Amazing!)</option>
                    <option value="4">★★★★☆ (4 — Great)</option>
                    <option value="3">★★★☆☆ (3 — Good)</option>
                    <option value="2">★★☆☆☆ (2 — Okay)</option>
                    <option value="1">★☆☆☆☆ (1 — Needs work)</option>
                  </select>
                </div>
              </div>
              <div>
                <label
                  htmlFor="rater-comment"
                  className="mb-1 block text-xs font-bold text-slate-700"
                >
                  Short compliment (optional)
                </label>
                <input
                  id="rater-comment"
                  name="comment"
                  maxLength={240}
                  defaultValue={myRating?.comment ?? ""}
                  placeholder="e.g. Incredible voice and energy!"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-700"
              >
                {myRating ? "Update my rating" : "Submit rating"}
              </button>
            </form>

            {board.ratings.length ? (
              <ul className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                {board.ratings.slice(0, 8).map((r) => (
                  <li key={r.id} className="py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {r.raterName}
                      </span>
                      <span className="font-bold text-amber-600">
                        {"★".repeat(r.stars)}
                        {"☆".repeat(5 - r.stars)}
                      </span>
                    </div>
                    {r.comment ? (
                      <p className="mt-0.5 text-slate-600">{r.comment}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="border-t border-amber-100 pt-2 text-xs">
              <Link
                href="/farmaish/awards"
                className="font-bold text-amber-800 hover:text-amber-950 hover:underline"
              >
                🏆 Every rating &amp; crowd vote counts toward the Best Singer
                Awards Leaderboard →
              </Link>
            </div>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="space-y-3 text-center">
            <h2 className="text-base font-black text-slate-900">
              📱 Scan to Request a Song
            </h2>
            <p className="text-xs text-slate-600">
              Put this QR code on tables, flyers, or the stage LED screen.
            </p>
            <div className="mx-auto w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrUrl}
                alt={`QR code for ${board.title}`}
                className="h-auto w-full"
              />
            </div>
            <div className="flex flex-col gap-2">
              <a
                href={`${qrUrl}?download=1`}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                ⬇ Download QR Code PNG
              </a>
              <ShareButtons
                url={boardUrl}
                title={`Request a song for ${board.performerName} on GoDesi Farmaish`}
              />
            </div>
          </Card>

          {canManage ? (
            <Card className="space-y-3 border-indigo-200 bg-indigo-50/40">
              <h2 className="text-sm font-black text-indigo-950">
                🎛️ Performer Controls
              </h2>
              <div className="space-y-1 rounded-xl bg-white p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Stripe tips:</span>
                  <strong className="text-slate-900">
                    {formatUsdFromCents(totalTipCents)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    GoDesi platform fee ({board.platformFeePct}%):
                  </span>
                  <span className="text-slate-700">
                    -{formatUsdFromCents(totalFeeCents)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-1">
                  <span className="font-bold text-slate-800">
                    Performer net:
                  </span>
                  <strong className="text-emerald-700">
                    {formatUsdFromCents(netTipCents)}
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {board.status !== "OPEN" ? (
                  <form action={toggleFarmaishBoardStatusAction}>
                    <input type="hidden" name="boardId" value={board.id} />
                    <input type="hidden" name="status" value="OPEN" />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Reopen Queue
                    </button>
                  </form>
                ) : (
                  <form action={toggleFarmaishBoardStatusAction}>
                    <input type="hidden" name="boardId" value={board.id} />
                    <input type="hidden" name="status" value="PAUSED" />
                    <button
                      type="submit"
                      className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      Pause Requests
                    </button>
                  </form>
                )}
                {board.status !== "ENDED" ? (
                  <form action={toggleFarmaishBoardStatusAction}>
                    <input type="hidden" name="boardId" value={board.id} />
                    <input type="hidden" name="status" value="ENDED" />
                    <button
                      type="submit"
                      className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                    >
                      End Session
                    </button>
                  </form>
                ) : null}
              </div>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
