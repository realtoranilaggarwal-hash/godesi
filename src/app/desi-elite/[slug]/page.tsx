import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Card, LinkButton } from "@/components/ui";
import { ClaimEliteForm } from "@/components/forms/ClaimEliteForm";
import { PlaceLink } from "@/components/PlaceLink";
import { StaffEditLink } from "@/components/StaffEditLink";
import { ElitePhoto } from "@/components/ElitePhoto";
import { ElitePackages } from "@/components/ElitePackages";
import { MemberConnectButton } from "@/components/MemberConnectButton";
import {
  MemberConnectionsCard,
  type ConnectedMember,
} from "@/components/MemberConnectionsCard";
import {
  ELITE_BADGES,
  readEliteBooking,
  resolveEliteBusinessLink,
  showsContact,
} from "@/lib/elite";
import { playlistEmbedUrl, videoEmbedUrl } from "@/lib/video";
import { proxyImage } from "@/lib/proxyImage";
import { whatsappLink } from "@/lib/format";
import { metaDescription, pageTitle } from "@/lib/seo";

export const dynamic = "force-dynamic";

async function getEntry(slug: string) {
  return db.eliteEntry.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      user: {
        select: {
          username: true,
          name: true,
          business: {
            select: {
              slug: true,
              name: true,
              status: true,
            },
          },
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
  const entry = await getEntry(params.slug);
  if (!entry) return { title: "GoDesi Elite — Godesi" };
  return {
    title: pageTitle(`${entry.fullName} — GoDesi Elite | Godesi`),
    description: metaDescription(
      entry.shortBio,
      `${entry.fullName} is a GoDesi Elite member — a recognised desi professional profile with interview, badges and contact details on GoDesi.`,
    ),
    openGraph: entry.photoUrl ? { images: [entry.photoUrl] } : undefined,
  };
}

export default async function EliteProfilePage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { claim?: string };
}) {
  const entry = await getEntry(params.slug);
  if (!entry) notFound();

  const [viewer, talks, followersRaw, followingRaw, followerCount, followingCount] =
    await Promise.all([
      getCurrentUser(),
      db.eventSpeaker.findMany({
        where: {
          eliteEntryId: entry.id,
          event: { status: "APPROVED", startsAt: { gte: new Date() } },
        },
        select: {
          id: true,
          event: {
            select: { slug: true, title: true, startsAt: true, city: true },
          },
        },
        orderBy: { event: { startsAt: "asc" } },
        take: 6,
      }),
      entry.userId
        ? db.chatterFollow.findMany({
            where: { followingId: entry.userId },
            orderBy: { createdAt: "desc" },
            take: 12,
            select: {
              follower: {
                select: {
                  id: true,
                  name: true,
                  username: true,
                  avatarUrl: true,
                  headline: true,
                  eliteEntries: {
                    where: { status: "PUBLISHED" },
                    take: 1,
                    select: { slug: true },
                  },
                },
              },
            },
          })
        : Promise.resolve([]),
      entry.userId
        ? db.chatterFollow.findMany({
            where: { followerId: entry.userId },
            orderBy: { createdAt: "desc" },
            take: 12,
            select: {
              following: {
                select: {
                  id: true,
                  name: true,
                  username: true,
                  avatarUrl: true,
                  headline: true,
                  eliteEntries: {
                    where: { status: "PUBLISHED" },
                    take: 1,
                    select: { slug: true },
                  },
                },
              },
            },
          })
        : Promise.resolve([]),
      entry.userId
        ? db.chatterFollow.count({ where: { followingId: entry.userId } })
        : Promise.resolve(0),
      entry.userId
        ? db.chatterFollow.count({ where: { followerId: entry.userId } })
        : Promise.resolve(0),
    ]);
  const viewerConnected =
    viewer && entry.userId && viewer.id !== entry.userId
      ? Boolean(
          await db.chatterFollow.findUnique({
            where: {
              followerId_followingId: {
                followerId: viewer.id,
                followingId: entry.userId,
              },
            },
            select: { followerId: true },
          }),
        )
      : false;
  const followers: ConnectedMember[] = followersRaw.map((row) => ({
    id: row.follower.id,
    name: row.follower.name,
    username: row.follower.username,
    avatarUrl: row.follower.avatarUrl,
    headline: row.follower.headline,
    eliteSlug: row.follower.eliteEntries?.[0]?.slug ?? null,
  }));
  const following: ConnectedMember[] = followingRaw.map((row) => ({
    id: row.following.id,
    name: row.following.name,
    username: row.following.username,
    avatarUrl: row.following.avatarUrl,
    headline: row.following.headline,
    eliteSlug: row.following.eliteEntries?.[0]?.slug ?? null,
  }));
  const booking = readEliteBooking(entry.storySheet);
  const isEntryOwner = Boolean(viewer && entry.userId && viewer.id === entry.userId);
  // Compiled by our team from public record and nobody has taken it over yet.
  const unclaimed = Boolean(entry.sourceUrl) && entry.userId === null;

  const badge = ELITE_BADGES[entry.badge];
  const embed = videoEmbedUrl(entry.videoUrl ?? entry.interviewUrl);
  const playlistEmbed = playlistEmbedUrl(entry.playlistUrl);
  const achievements = (entry.achievements ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link href="/desi-elite" className="text-sm font-semibold text-indigo-600">
        ← GoDesi Elite
      </Link>

      <Card className={`relative ${badge.card}`}>
        <span
          className={`absolute -top-2.5 left-4 rounded-full px-3 py-0.5 text-xs font-black uppercase tracking-wide shadow ${badge.ribbon}`}
        >
          {badge.label}
        </span>
        <StaffEditLink
          href={`/admin/desi-elite?entry=${entry.id}`}
          className="absolute right-4 top-4"
        />
        <div className="flex flex-col gap-4 pt-3 sm:flex-row sm:items-center">
          <div className="shrink-0">
            <div className="aspect-[4/5] w-28 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:w-36">
              <ElitePhoto
                src={entry.photoUrl ? proxyImage(entry.photoUrl) : null}
                alt={entry.fullName}
                className="h-full w-full object-cover object-top"
                fallbackClassName="h-full w-full object-contain p-5 opacity-90"
              />
            </div>
            {entry.photoCredit ? (
              <p className="mt-1 max-w-[9rem] text-[10px] leading-tight text-slate-500">
                {entry.photoCredit}
              </p>
            ) : null}
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-black sm:text-3xl">{entry.fullName}</h1>
            {entry.businessName ? (
              <p className="text-base font-semibold text-slate-700">
                {entry.businessName}
              </p>
            ) : null}
            <p className="text-sm text-slate-600">
              {entry.category}
              {entry.city || entry.state || entry.country ? " · " : null}
              <PlaceLink city={entry.city} state={entry.state} country={entry.country} />
              {entry.yearsExperience !== null
                ? ` · ${entry.yearsExperience} yrs experience`
                : ""}
            </p>
            {entry.awardTitle ? (
              <p className="mt-1 inline-block rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-3 py-0.5 text-xs font-black text-white">
                🏆 {entry.awardTitle}
                {entry.awardYear ? ` ${entry.awardYear}` : ""}
              </p>
            ) : null}
            {entry.awards.length ? (
              <ul className="mt-1 flex flex-wrap gap-1">
                {entry.awards.map((award) => (
                  <li
                    key={award}
                    className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900"
                  >
                    🏅 {award}
                  </li>
                ))}
              </ul>
            ) : null}
            {entry.availableForEvents ? (
              <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-900">
                🎤 Available for speaking &amp; performances
              </p>
            ) : null}
            {entry.talents.length ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Talent:
                </span>
                {entry.talents.map((talent) => (
                  <span
                    key={talent}
                    className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800"
                  >
                    {talent}
                  </span>
                ))}
              </div>
            ) : null}
            {entry.availableForEvents && entry.talentNote ? (
              <p className="mt-2 rounded-xl bg-emerald-50/70 px-3 py-2 text-xs leading-relaxed text-emerald-950">
                {entry.talentNote}
              </p>
            ) : null}
            {(() => {
              const personalHref = entry.user?.username
                ? `/${entry.user.username}`
                : null;
              const businessLink = resolveEliteBusinessLink(entry);
              const canConnect = Boolean(entry.userId && viewer?.id !== entry.userId);

              if (!personalHref && !businessLink && !canConnect) return null;
              return (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {canConnect && entry.userId ? (
                    <MemberConnectButton
                      targetUserId={entry.userId}
                      initialConnected={viewerConnected}
                      initialCount={followerCount}
                      signedIn={Boolean(viewer)}
                      loginNextPath={`/desi-elite/${entry.slug}`}
                      eliteSlug={entry.slug}
                    />
                  ) : null}
                  {personalHref ? (
                    <Link
                      href={personalHref}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                    >
                      👤 Personal / Professional Profile →
                    </Link>
                  ) : null}
                  {businessLink ? (
                    <Link
                      href={businessLink.href}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-50"
                    >
                      🏢 {businessLink.label} →
                    </Link>
                  ) : null}
                </div>
              );
            })()}
          </div>
        </div>
      </Card>

      {embed ? (
        <Card>
          <h2 className="mb-2 text-lg font-bold">🎥 Interview</h2>
          <div className="aspect-video overflow-hidden rounded-xl border border-slate-200">
            <iframe
              src={embed}
              title={`${entry.fullName} interview`}
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </Card>
      ) : null}

      {playlistEmbed ? (
        <Card>
          <h2 className="mb-2 text-lg font-bold">🎬 Videos &amp; Interviews</h2>
          <div className="aspect-video overflow-hidden rounded-xl border border-slate-200">
            <iframe
              src={playlistEmbed}
              title={`${entry.fullName} videos and interviews`}
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </Card>
      ) : null}

      {talks.length ? (
        <Card>
          <h2 className="mb-2 text-lg font-bold">🎤 Speaking at</h2>
          <ul className="space-y-1 text-sm">
            {talks.map(({ id, event }) => (
              <li key={id}>
                <Link
                  href={`/events/${event.slug}`}
                  className="font-semibold text-indigo-700 hover:underline"
                >
                  {event.title}
                </Link>{" "}
                <span className="text-slate-500">
                  ·{" "}
                  {event.startsAt.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                  {event.city ? ` · ${event.city}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {booking ? (
        <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50/60 via-white to-amber-50/50">
          <h2 className="mb-2 text-lg font-bold text-slate-900">
            🎤 Speaking, Singing &amp; Lecture Booking
          </h2>
          {booking.services.length ? (
            <div className="flex flex-wrap gap-1.5">
              {booking.services.map((service) => (
                <span
                  key={service}
                  className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-900"
                >
                  {service}
                </span>
              ))}
            </div>
          ) : null}
          {booking.fee ? (
            <p className="mt-2 text-sm font-bold text-slate-900">
              Typical fee / rate:{" "}
              <span className="text-emerald-700">{booking.fee}</span>
            </p>
          ) : null}
          {booking.note ? (
            <p className="mt-1 text-xs text-slate-600">{booking.note}</p>
          ) : null}
        </Card>
      ) : null}

      {entry.userId ? (
        <MemberConnectionsCard
          memberName={entry.fullName}
          followers={followers}
          following={following}
          followerCount={followerCount}
          followingCount={followingCount}
        />
      ) : null}

      {isEntryOwner && entry.badge !== "FEATURED" ? (
        <ElitePackages
          entryId={entry.id}
          interviewPaid={entry.interviewPaid}
          videoPackage={entry.videoPackage}
          paidCents={entry.paidCents}
        />
      ) : null}

      <Card>
        <h2 className="mb-2 text-lg font-bold">About</h2>
        <p className="whitespace-pre-line text-sm text-slate-700">{entry.shortBio}</p>
      </Card>

      {achievements.length ? (
        <Card>
          <h2 className="mb-2 text-lg font-bold">🏅 Achievements</h2>
          <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">
            {achievements.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      {entry.socialLinks.length || entry.websiteUrl ? (
        <Card>
          <h2 className="mb-2 text-lg font-bold">Links</h2>
          <div className="flex flex-wrap gap-2 text-sm font-semibold">
            {[entry.websiteUrl, ...entry.socialLinks]
              .filter((url): url is string => Boolean(url))
              .map((url) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-slate-300 px-3 py-1 text-slate-700 hover:bg-slate-50"
                >
                  {new URL(url).hostname.replace(/^www\./, "")}
                </a>
              ))}
          </div>
        </Card>
      ) : null}

      <Card>
        <h2 className="mb-2 text-lg font-bold">Contact</h2>
        {unclaimed ? (
          <p className="text-sm text-slate-600">
            No contact details: GoDesi publishes none for an unclaimed profile.
            Claim it above to choose what is shown.
          </p>
        ) : showsContact(entry.badge) ? (
          <div className="flex flex-wrap gap-2">
            {entry.contactPhone ? (
              <a
                href={whatsappLink(entry.contactPhone)}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white"
              >
                WhatsApp
              </a>
            ) : null}
            {entry.contactEmail ? (
              <a
                href={`mailto:${entry.contactEmail}`}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700"
              >
                Email
              </a>
            ) : null}
            {!entry.contactPhone && !entry.contactEmail ? (
              <p className="text-sm text-slate-600">No contact details shared.</p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            Contact details are shown on Premium and Featured entries.{" "}
            <Link
              href="/desi-elite/apply#upgrade"
              className="font-bold text-indigo-600 underline"
            >
              Upgrade to Premium or Featured
            </Link>{" "}
            to display yours.
          </p>
        )}
      </Card>

      {unclaimed ? (
        <Card className="border-amber-200 bg-amber-50">
          <p className="text-sm font-black text-amber-900">
            Unclaimed profile
          </p>
          <p className="mt-1 text-sm text-amber-900">
            GoDesi wrote this entry from public record — no text was copied and
            no contact number is published. Any picture here is freely licensed
            and credited under it. If this is you, claim it and the page becomes
            yours to correct, complete and add your own photo, video and links
            to.
          </p>
          {entry.sourceUrl ? (
            <p className="mt-2 text-xs text-amber-800">
              Fact checked against{" "}
              <a
                href={entry.sourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="underline"
              >
                {entry.sourceName ?? "a public page"}
              </a>
              . Something wrong?{" "}
              <Link href="/contact" className="underline">
                Tell us and we will fix or remove it
              </Link>
              .
            </p>
          ) : null}
          <div className="mt-3">
            {viewer ? (
              <ClaimEliteForm entryId={entry.id} open={searchParams.claim === "1"} />
            ) : (
              <LinkButton
                href={`/login?next=/desi-elite/${entry.slug}?claim=1`}
              >
                Sign in to claim this profile
              </LinkButton>
            )}
          </div>
        </Card>
      ) : null}

      <Card className="border-amber-200 bg-amber-50">
        <p className="text-sm font-semibold text-amber-900">
          Know someone who belongs in GoDesi Elite?
        </p>
        <LinkButton href="/desi-elite/apply?nominate=other" className="mt-3">
          Nominate them
        </LinkButton>
      </Card>
    </div>
  );
}
