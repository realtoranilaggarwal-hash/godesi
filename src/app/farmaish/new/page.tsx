import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { createFarmaishBoardAction } from "@/app/actions/farmaish";
import { PERFORMER_TYPES } from "@/lib/farmaish";
import { venueSuggestions } from "@/lib/venues";
import { FarmaishVenueFields } from "@/components/FarmaishVenueFields";
import { Alert, Card, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Start a Farmaish Board (Live Song Requests & QR Code) | GoDesi",
  description:
    "Create a live song-request board for your singing session, DJ set, or GoDesi Singing Club and get an instant scannable QR code.",
};

export default async function NewFarmaishBoardPage({
  searchParams,
}: {
  searchParams: { club?: string; venue?: string; error?: string };
}) {
  const user = await getCurrentUser();
  if (!user) {
    const params = new URLSearchParams();
    if (searchParams.club) params.set("club", searchParams.club);
    if (searchParams.venue) params.set("venue", searchParams.venue);
    const qs = params.toString();
    const next = qs ? `/farmaish/new?${qs}` : "/farmaish/new";
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Card className="space-y-3">
          <h1 className="text-2xl font-black text-slate-900">
            🎤 Start a GoDesi Farmaish Board
          </h1>
          <p className="text-sm text-slate-600">
            Sign in to create your live song-request queue, collect priority
            tips via Stripe, let guests vote &amp; rate you, and download your
            stage QR code.
          </p>
          <div className="flex flex-wrap gap-2">
            <LinkButton href={`/login?next=${encodeURIComponent(next)}`}>
              Log in to create board
            </LinkButton>
            <LinkButton
              href={`/signup?next=${encodeURIComponent(next)}`}
              variant="secondary"
            >
              Sign up free
            </LinkButton>
          </div>
        </Card>
      </div>
    );
  }

  const [myClubs, venues] = await Promise.all([
    db.club.findMany({
      where: isStaff(user)
        ? undefined
        : {
            OR: [
              { createdById: user.id },
              {
                members: {
                  some: { userId: user.id, role: "ORGANIZER", status: "ACTIVE" },
                },
              },
            ],
          },
      orderBy: { name: "asc" },
      take: 100,
      select: { id: true, slug: true, name: true, city: true },
    }),
    venueSuggestions(),
  ]);

  let preselectedClub = searchParams.club
    ? myClubs.find((c) => c.slug === searchParams.club)
    : undefined;
  if (!preselectedClub && searchParams.club && isStaff(user)) {
    const extra = await db.club.findUnique({
      where: { slug: searchParams.club },
      select: { id: true, slug: true, name: true, city: true },
    });
    if (extra) {
      myClubs.unshift(extra);
      preselectedClub = extra;
    }
  }

  let preselectedVenue = searchParams.venue
    ? venues.find(
        (v) => v.slug === searchParams.venue || v.id === searchParams.venue,
      )
    : undefined;
  if (!preselectedVenue && searchParams.venue) {
    const extraVenue = await db.venue.findFirst({
      where: {
        OR: [{ slug: searchParams.venue }, { id: searchParams.venue }],
      },
      select: {
        id: true,
        slug: true,
        name: true,
        city: true,
        state: true,
        country: true,
        address: true,
        mapsUrl: true,
        website: true,
        halls: true,
      },
    });
    if (extraVenue) {
      venues.unshift(extraVenue);
      preselectedVenue = extraVenue;
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          href="/farmaish"
          className="text-xs font-bold text-indigo-700 hover:underline"
        >
          ← All Farmaish boards
        </Link>
        <h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">
          🎤 Start a Live Farmaish Board
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Get an instant scannable QR code so your audience can request songs,
          tip via Stripe to jump the queue, vote on favorites, and rate your
          performance.
        </p>
      </div>

      {searchParams.error === "missing_fields" ? (
        <Alert tone="error">
          Please enter both a session title and singer / performer name.
        </Alert>
      ) : null}

      <Card>
        <form action={createFarmaishBoardAction} className="space-y-4">
          <div>
            <label
              htmlFor="title"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              Session / Event title *
            </label>
            <input
              id="title"
              name="title"
              required
              maxLength={100}
              defaultValue={
                preselectedClub ? `${preselectedClub.name} — Live Farmaish` : ""
              }
              placeholder="e.g. Saturday Bollywood Karaoke Night · NYE 2027 Live Singing"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="performerName"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                Singer / DJ / Club name *
              </label>
              <input
                id="performerName"
                name="performerName"
                required
                maxLength={80}
                defaultValue={preselectedClub?.name ?? user.name}
                placeholder="e.g. Rahul Sharma Live / DJ Vikram"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="performerType"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                Performer type
              </label>
              <select
                id="performerType"
                name="performerType"
                defaultValue={preselectedClub ? "CLUB" : "SINGER"}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {PERFORMER_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.emoji} {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <FarmaishVenueFields
            venues={venues.map((v) => ({
              id: v.id,
              slug: v.slug,
              name: v.name,
              city: v.city,
              state: v.state,
            }))}
            defaultVenueId={preselectedVenue?.id}
            defaultVenueName={preselectedVenue?.name}
            defaultCity={
              preselectedVenue
                ? [preselectedVenue.city, preselectedVenue.state]
                    .filter(Boolean)
                    .join(", ")
                : (preselectedClub?.city ?? user.location ?? "")
            }
          />

          {myClubs.length ? (
            <div>
              <label
                htmlFor="clubId"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                Link to a GoDesi Club (optional)
              </label>
              <select
                id="clubId"
                name="clubId"
                defaultValue={preselectedClub?.id ?? ""}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">No club — standalone singer/DJ board</option>
                {myClubs.map((club) => (
                  <option key={club.id} value={club.id}>
                    🎶 {club.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="bio"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              Note to audience (optional)
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={2}
              maxLength={400}
              placeholder="e.g. Request your favorite 90s Bollywood, Ghazals, or Punjabi hits — higher tips & most-voted songs get sung first!"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="minTipUsd"
                className="mb-1 block text-xs font-bold text-amber-950"
              >
                Minimum tip ($ USD, 0 = free requests allowed)
              </label>
              <input
                id="minTipUsd"
                name="minTipUsd"
                type="number"
                min={0}
                max={100}
                defaultValue={0}
                className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="platformFeePct"
                className="mb-1 block text-xs font-bold text-amber-950"
              >
                GoDesi platform fee % (optional, 0–30%)
              </label>
              <input
                id="platformFeePct"
                name="platformFeePct"
                type="number"
                min={0}
                max={30}
                defaultValue={10}
                className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-5 py-3 text-sm font-black text-white shadow hover:opacity-95"
          >
            Create Farmaish Board &amp; Generate QR Code →
          </button>
        </form>
      </Card>
    </div>
  );
}
