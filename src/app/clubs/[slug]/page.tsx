import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { clubPlace } from "@/components/ClubCard";
import { EventCard } from "@/components/EventCard";
import { PlaylistGallery } from "@/components/PlaylistGallery";
import { ShareButtons } from "@/components/ShareButtons";
import { siteUrl } from "@/lib/format";
import { Alert, Badge, Card, LinkButton, inputClass } from "@/components/ui";
import { clubCategory, clubIsPremium, splitRules } from "@/lib/clubs";
import { ClubPromote } from "@/components/ClubPromote";
import { settleClubPremiumSession } from "@/lib/clubOrders";
import {
  joinClubAction,
  leaveClubAction,
  moderateMemberAction,
} from "@/app/actions/clubs";
import { thumbImage } from "@/lib/proxyImage";
import { metaDescription, pageTitle } from "@/lib/seo";
import { properName } from "@/lib/names";
import { SmallBanners } from "@/components/Banners";
import { PostingLeftRail } from "@/components/PostingLeftRail";

export const dynamic = "force-dynamic";

async function loadClub(slug: string) {
  return db.club.findUnique({
    where: { slug },
    include: {
      createdBy: {
        select: {
          name: true,
          username: true,
          emailVerifiedAt: true,
          bannedAt: true,
        },
      },
      members: {
        orderBy: [{ role: "asc" }, { createdAt: "asc" }],
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true,
              headline: true,
              emailVerifiedAt: true,
              bannedAt: true,
            },
          },
        },
      },
      events: {
        where: { status: "APPROVED" },
        orderBy: { startsAt: "asc" },
        include: {
          category: { select: { name: true, icon: true, color: true } },
          tiers: { select: { price: true } },
        },
      },
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const club = await db.club.findUnique({
    where: { slug: params.slug },
    select: { name: true, description: true, city: true, imageUrl: true },
  });
  if (!club) return { title: "Club not found" };
  const citySuffix =
    club.city && !club.name.toLowerCase().includes(club.city.toLowerCase())
      ? ` — ${club.city}`
      : "";
  const title = pageTitle(`${club.name}${citySuffix} | GoDesi Clubs`);
  const description = metaDescription(
    club.description,
    `${club.name}${club.city ? ` in ${club.city}` : ""} — a GoDesi club. Meetings, members and how to join free.`,
  );
  return {
    title,
    description,
    alternates: { canonical: `/clubs/${params.slug}` },
    openGraph: {
      title,
      description,
      images: club.imageUrl ? [club.imageUrl] : undefined,
    },
  };
}

function Avatar({
  user,
  size = "h-10 w-10",
}: {
  user: { name: string; avatarUrl: string | null };
  size?: string;
}) {
  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-orange-400 to-fuchsia-500 text-sm font-black text-white`}
    >
      {user.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbImage(user.avatarUrl, 384)}
          alt=""
          className="h-full w-full object-cover"
        />
      ) : (
        user.name.trim()[0]?.toUpperCase() || "🙂"
      )}
    </span>
  );
}

export default async function ClubPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { paid?: string; error?: string };
}) {
  const viewer = await getCurrentUser();
  const justPaid =
    searchParams.paid && viewer
      ? await settleClubPremiumSession(searchParams.paid, viewer.id)
      : false;
  const club = await loadClub(params.slug);
  if (!club) notFound();
  const clubFarmaish = await db.farmaishBoard.findMany({
    where: { clubId: club.id, status: { in: ["OPEN", "PAUSED"] } },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: {
      id: true,
      slug: true,
      title: true,
      performerName: true,
      status: true,
      _count: { select: { requests: true } },
    },
  });
  const premium = clubIsPremium(club);

  const cat = clubCategory(club.category);
  const me = viewer
    ? (club.members.find((m) => m.userId === viewer.id) ?? null)
    : null;
  const staff = viewer ? isStaff(viewer) : false;
  const isOrganizer =
    staff || (me?.role === "ORGANIZER" && me.status === "ACTIVE");
  const isMember = me?.status === "ACTIVE";
  const active = club.members.filter((m) => m.status === "ACTIVE");
  const pending = club.members.filter((m) => m.status === "PENDING");
  const organizers = active.filter((m) => m.role === "ORGANIZER");
  const now = Date.now();
  const upcoming = club.events.filter((e) => e.startsAt.getTime() >= now);
  const past = club.events
    .filter((e) => e.startsAt.getTime() < now)
    .reverse()
    .slice(0, 6);
  // Private clubs show their people to members only.
  const showMembers = club.visibility === "PUBLIC" || isMember;
  const profileHref = (u: {
    username: string | null;
    emailVerifiedAt: Date | null;
    bannedAt: Date | null;
  }) =>
    u.username && u.emailVerifiedAt && !u.bannedAt ? `/${u.username}` : null;

  const founderHref = profileHref(club.createdBy);
  const founderName = properName(club.createdBy.name);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-start">
      <PostingLeftRail activeHref="/clubs" />
      <div className="min-w-0 flex-1 space-y-6">
        {justPaid ? (
          <Alert tone="success">
            Thank you — {club.name} is now a Premium club: no Godesi fee on event
            tickets, ⭐ badge and top placement.
          </Alert>
        ) : searchParams.error === "cancelled" ? (
          <Alert tone="info">Payment cancelled — nothing was charged.</Alert>
        ) : searchParams.error === "stripe_unavailable" ? (
          <Alert tone="info">
            Card payments are not available right now. Please try again later.
          </Alert>
        ) : null}
        <Card className="overflow-hidden">
        <div className="flex flex-wrap items-start gap-4">
          <span className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-4xl">
            {club.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumbImage(club.imageUrl, 384)}
                alt={club.name}
                className="h-full w-full object-cover"
              />
            ) : (
              cat.emoji
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900">
                {club.name}
              </h1>
              <Badge tone={club.visibility === "PUBLIC" ? "green" : "slate"}>
                {club.visibility === "PUBLIC"
                  ? "Public club"
                  : "🔒 Private club"}
              </Badge>
              {premium ? <Badge tone="amber">⭐ Premium club</Badge> : null}
              {isOrganizer ? (
                <Badge tone="indigo">
                  {me?.role === "ORGANIZER"
                    ? "You organise this"
                    : "GoDesi staff — you can edit this club"}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {cat.emoji} {cat.label}
              {clubPlace(club) ? ` · ${clubPlace(club)}` : ""} ·{" "}
              <strong>{active.length}</strong> member
              {active.length === 1 ? "" : "s"}
              {organizers.length ? (
                <>
                  {" "}
                  · Organiser{organizers.length > 1 ? "s" : ""}:{" "}
                  {organizers.map((m, i) => {
                    const href = profileHref(m.user);
                    const name = properName(m.user.name);
                    return (
                      <span key={m.id}>
                        {i ? ", " : ""}
                        {href ? (
                          <Link
                            href={href}
                            className="font-semibold text-indigo-700"
                          >
                            {name}
                          </Link>
                        ) : (
                          <span className="font-semibold">{name}</span>
                        )}
                      </span>
                    );
                  })}
                </>
              ) : null}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Started by{" "}
              {founderHref ? (
                <Link
                  href={founderHref}
                  className="font-semibold text-indigo-700"
                >
                  {founderName}
                </Link>
              ) : (
                <span className="font-semibold">{founderName}</span>
              )}
            </p>
            {upcoming[0] ? (
              <p className="mt-1 text-sm font-semibold text-indigo-700">
                Next event:{" "}
                <Link
                  href={`/events/${upcoming[0].slug}`}
                  className="underline"
                >
                  {upcoming[0].title}
                </Link>
              </p>
            ) : null}

            {clubFarmaish.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {clubFarmaish.map((board) => (
                  <Link
                    key={board.id}
                    href={`/farmaish/${board.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-950 hover:bg-amber-100"
                  >
                    🎤 Live Farmaish: {board.title} ({board._count.requests}{" "}
                    requests) →
                  </Link>
                ))}
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!viewer ? (
                <LinkButton href={`/login?next=/clubs/${club.slug}`}>
                  {club.visibility === "PUBLIC"
                    ? "Join this club"
                    : "Request to join"}
                </LinkButton>
              ) : me?.status === "PENDING" ? (
                <Badge tone="amber">
                  Request sent — waiting for an organiser
                </Badge>
              ) : isMember || staff ? (
                <>
                  {isMember ? (
                    <Badge tone="green">✓ You&rsquo;re a member</Badge>
                  ) : null}
                  {club.whatsappUrl ? (
                    <LinkButton href={club.whatsappUrl} variant="whatsapp">
                      WhatsApp group
                    </LinkButton>
                  ) : null}
                  {isOrganizer ? (
                    <>
                      <LinkButton href={`/events/new?club=${club.slug}`}>
                        Post an event
                      </LinkButton>
                      <LinkButton
                        href={`/farmaish/new?club=${club.slug}`}
                        variant="secondary"
                      >
                        🎤 Live Farmaish (QR)
                      </LinkButton>
                      <LinkButton
                        href={`/clubs/${club.slug}/edit`}
                        variant="secondary"
                      >
                        Edit club
                      </LinkButton>
                    </>
                  ) : null}
                  {!isOrganizer ? (
                    <span className="basis-full text-xs text-slate-500">
                      Only organisers can edit the club or post its events — ask{" "}
                      {organizers
                        .map((m) => properName(m.user.name))
                        .join(", ") || "an organiser"}{" "}
                      to promote you.
                    </span>
                  ) : null}
                  {isMember && !(isOrganizer && organizers.length <= 1) ? (
                    <form action={leaveClubAction}>
                      <input type="hidden" name="clubId" value={club.id} />
                      <button className="text-xs text-slate-500 underline">
                        Leave club
                      </button>
                    </form>
                  ) : null}
                </>
              ) : (
                <form
                  action={joinClubAction}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input type="hidden" name="clubId" value={club.id} />
                  {club.visibility === "PRIVATE" ? (
                    <input
                      name="note"
                      maxLength={200}
                      placeholder="A line for the organiser — how you heard of the club, what you sing…"
                      className={`${inputClass} !w-72`}
                    />
                  ) : null}
                  <button className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                    {club.visibility === "PUBLIC"
                      ? "Join this club"
                      : "Request to join"}
                  </button>
                </form>
              )}
              {club.websiteUrl ? (
                <a
                  href={club.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-indigo-600"
                >
                  Website ↗
                </a>
              ) : null}
            </div>
          </div>
        </div>
        </Card>

        <Card>
          <h2 className="font-bold text-slate-900">About</h2>
            <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-700">
              {club.description}
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Upcoming events</h2>
              {isOrganizer ? (
                <Link
                  href={`/events/new?club=${club.slug}`}
                  className="text-sm font-semibold text-indigo-600"
                >
                  + Post an event
                </Link>
              ) : null}
            </div>
            {upcoming.length ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {upcoming.map((event) => (
                  <EventCard key={event.id} event={event} variant="compact" />
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                Nothing scheduled yet
                {isOrganizer
                  ? " — post the next meet and members can RSVP."
                  : ". Join to hear when the next one is announced."}
              </p>
            )}
          </Card>

          {past.length ? (
            <Card>
              <h2 className="font-bold text-slate-900">Past events</h2>
              <ul className="mt-2 divide-y divide-slate-100 text-sm">
                {past.map((event) => (
                  <li
                    key={event.id}
                    className="flex justify-between gap-3 py-2"
                  >
                    <Link
                      href={`/events/${event.slug}`}
                      className="font-medium text-slate-800 hover:text-indigo-700"
                    >
                      {event.title}
                    </Link>
                    <span className="shrink-0 text-slate-500">
                      {event.startsAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {club.playlistUrl ? (
            <PlaylistGallery
              url={club.playlistUrl}
              owner={club.name}
              heading="Club playlist"
            />
          ) : null}

          {club.rules ? (
            <Card>
              <h2 className="font-bold text-slate-900">Club rules</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                {splitRules(club.rules).lines.map((line) => (
                  <li key={line} className="break-words">
                    {line}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
      </div>

      <aside
        data-right-rail
        className="w-full shrink-0 space-y-6 lg:w-[280px]"
      >
          {isOrganizer ? <ClubPromote club={club} /> : null}
          {isOrganizer && pending.length ? (
            <Card className="!border-amber-200 bg-amber-50/40">
              <h2 className="font-bold text-slate-900">
                Requests to join ({pending.length})
              </h2>
              <ul className="mt-2 space-y-3">
                {pending.map((m) => (
                  <li key={m.id} className="text-sm">
                    <div className="flex items-center gap-2">
                      <Avatar user={m.user} size="h-8 w-8" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {properName(m.user.name)}
                        </span>
                        {m.note ? (
                          <span className="block truncate text-xs text-slate-500">
                            “{m.note}”
                          </span>
                        ) : null}
                      </span>
                    </div>
                    <div className="mt-1 flex gap-2 pl-10">
                      <form action={moderateMemberAction}>
                        <input type="hidden" name="memberId" value={m.id} />
                        <input type="hidden" name="action" value="approve" />
                        <button className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
                          Approve
                        </button>
                      </form>
                      <form action={moderateMemberAction}>
                        <input type="hidden" name="memberId" value={m.id} />
                        <input type="hidden" name="action" value="decline" />
                        <button className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          Decline
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card>
            <h2 className="font-bold text-slate-900">
              Members ({active.length})
            </h2>
            {showMembers ? (
              <ul className="mt-2 space-y-2">
                {active.map((m) => {
                  const href = profileHref(m.user);
                  const name = properName(m.user.name);
                  return (
                    <li key={m.id} className="flex items-center gap-2 text-sm">
                      <Avatar user={m.user} size="h-8 w-8" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          {href ? (
                            <Link
                              href={href}
                              className="truncate font-semibold text-slate-900 hover:text-indigo-700"
                            >
                              {name}
                            </Link>
                          ) : (
                            <span className="truncate font-semibold">
                              {name}
                            </span>
                          )}
                          {m.role === "ORGANIZER" ? (
                            <Badge tone="indigo">Organiser</Badge>
                          ) : null}
                        </span>
                        {m.note || m.user.headline ? (
                          <span className="block truncate text-xs text-slate-500">
                            {m.note ?? m.user.headline}
                          </span>
                        ) : null}
                      </span>
                      {isOrganizer && m.userId !== viewer?.id ? (
                        <span className="flex shrink-0 gap-1">
                          <form action={moderateMemberAction}>
                            <input type="hidden" name="memberId" value={m.id} />
                            <input
                              type="hidden"
                              name="action"
                              value={
                                m.role === "ORGANIZER" ? "demote" : "promote"
                              }
                            />
                            <button
                              className="text-xs text-indigo-600 hover:underline"
                              title={
                                m.role === "ORGANIZER"
                                  ? "Make a regular member"
                                  : "Make an organiser"
                              }
                            >
                              {m.role === "ORGANIZER" ? "Demote" : "Promote"}
                            </button>
                          </form>
                          <form action={moderateMemberAction}>
                            <input type="hidden" name="memberId" value={m.id} />
                            <input type="hidden" name="action" value="remove" />
                            <button className="text-xs text-rose-600 hover:underline">
                              Remove
                            </button>
                          </form>
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                Members are shown to members of this private club.
              </p>
            )}
          </Card>

          <Card>
            <h2 className="font-bold text-slate-900">Invite friends</h2>
            <p className="mt-1 text-xs text-slate-500">
              Share the club page — they join in one tap.
            </p>
            <ShareButtons
              url={`${siteUrl()}/clubs/${club.slug}`}
              title={`${club.name} on GoDesi Clubs`}
              className="mt-2"
            />
          </Card>
          <SmallBanners show={6} embedded />
      </aside>
    </div>
  );
}
