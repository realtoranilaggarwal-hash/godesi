import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import {
  normalizeUsername,
  publicProfile,
  RESERVED_USERNAMES,
} from "@/lib/profiles";
import {
  albumPhotoLimit,
  effectivePlan,
  playlistVideoLimit,
  showsAlbumAndPlaylist,
  visibleMediaLink,
} from "@/lib/plans";
import { formatEventDate } from "@/lib/events";
import { siteUrl, whatsappLink } from "@/lib/format";
import { properName } from "@/lib/names";
import { ShareButtons } from "@/components/ShareButtons";
import { Badge, Card, Stars } from "@/components/ui";
import { VideoEmbed } from "@/components/VideoEmbed";
import { PlaylistGallery } from "@/components/PlaylistGallery";
import { PhotoAlbumGallery } from "@/components/PhotoAlbumGallery";
import { ProfileDidYouKnowBonus } from "@/components/ProfileDidYouKnowBonus";
import { dailySky, readingFor } from "@/lib/horoscope";
import {
  birthMonthTrait,
  didYouKnowForProfile,
  extractBirthMonth,
  extractGooglePhotosUrl,
} from "@/lib/birthMonthProfile";
import {
  extractBornIn,
  extractRssFeedUrl,
  placeFactFor,
} from "@/lib/placeFacts";
import {
  fetchMemberRssItems,
  resolveMemberFeedUrl,
} from "@/lib/memberRss";
import { LatestNews } from "@/components/LatestNews";
import { NewsRadioCard } from "@/components/NewsRadioCard";
import { DesiRadioPickerCard } from "@/components/QuickRadioPicker";
import { PERSONAL_SOCIALS } from "@/lib/personalProfile";
import { JournalistBadge } from "@/components/JournalistBadge";
import { PressCard } from "@/components/PressCard";
import { FoundingBadge } from "@/components/FoundingBadge";
import { AmbassadorBadge } from "@/components/AmbassadorBadge";
import { GigCard } from "@/components/gigs/GigCard";
import { journalistStats } from "@/lib/journalistsQueries";
import { alumniFor } from "@/lib/alumniQueries";
import { wallet } from "@/lib/rewardsQueries";
import { ContributionScore } from "@/components/ContributionScore";
import { PostIdeasBanner } from "@/components/PostIdeasBanner";
import { ProfileChatter } from "@/components/chatter/ProfileChatter";
import { RailRectangles } from "@/components/Banners";
import { categoryPickerGroups } from "@/components/CategoryNav";
import { CategoryTree } from "@/components/CategoryTree";
import { isPhoneRequest } from "@/lib/device";
import { MoreOnGodesi } from "@/components/MoreOnGodesi";
import { cachedCurrentUser, isStaff } from "@/lib/auth";
import { clubCategory } from "@/lib/clubs";
import { PixelWall } from "@/components/PixelWall";
import { pixelWallBlocks } from "@/lib/banners";
import { wallCreditMinor } from "@/lib/adOrders";
import { requestCurrency } from "@/lib/currency";
import { db } from "@/lib/db";
import { profileFactsList } from "@/lib/profileQuiz";
import { thumbImage } from "@/lib/proxyImage";
import { metaDescription, pageTitle } from "@/lib/seo";
import { TrackVisit } from "@/components/TrackVisit";
import { BusinessProfileGuide } from "@/components/BusinessProfileGuide";
import { BecomeEliteGuide } from "@/components/BecomeEliteGuide";
import { MemberEbookShelf } from "@/components/MemberEbookShelf";
import { StaffAvatarEditor } from "@/components/StaffAvatarEditor";
import { MemberConnectButton } from "@/components/MemberConnectButton";
import {
  MemberConnectionsCard,
  type ConnectedMember,
} from "@/components/MemberConnectionsCard";
import { ELITE_BADGES } from "@/lib/elite";
import { freePickUsed } from "@/app/actions/memberEbook";
import { memberEbookKey, memberEbooksFor } from "@/lib/memberEbooks";

export const dynamic = "force-dynamic";

const load = cache(async (usernameParam: string) => {
  const username = normalizeUsername(decodeURIComponent(usernameParam));
  if (RESERVED_USERNAMES.has(username)) return null;
  return publicProfile(username);
});

export async function generateMetadata({
  params,
}: {
  params: { username: string };
}): Promise<Metadata> {
  const profile = await load(params.username);
  if (!profile) return { title: "Profile not found" };
  const { user } = profile;
  if (user.personalProfileHidden) {
    return { title: "Private profile", robots: { index: false, follow: false } };
  }
  return {
    title: pageTitle(`${properName(user.name)} on Godesi`),
    description: metaDescription(
      user.bio,
      `${properName(user.name)}${user.location ? ` from ${user.location}` : ""} on Godesi — businesses, events and requirements.`,
      "Member profile on GoDesi — the free desi business and community network.",
    ),
    alternates: { canonical: `/${user.username}` },
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: { username: string };
}) {
  const profile = await load(params.username);
  if (!profile) notFound();

  const { user, events, leads, reviews, listings, gigs, clubs, deals, blogPosts } =
    profile;
  const elite = user.eliteEntries?.[0] ?? null;
  if (user.personalProfileHidden) {
    const visitor = await cachedCurrentUser();
    if (visitor?.id !== user.id && !(visitor && isStaff(visitor))) {
      if (user.business?.status === "APPROVED") {
        redirect(`/business/${user.business.slug}`);
      }
      return <PrivateProfile />;
    }
  }
  const journalist = await journalistStats(user.id, { publicOnly: true });
  const [points, viewer] = await Promise.all([
    wallet(user.id),
    cachedCurrentUser(),
  ]);
  const now = new Date();
  const GENERIC_BANNER_HOSTS = new Set([
    "godesi.com",
    "facebook.com",
    "instagram.com",
    "linkedin.com",
    "youtube.com",
    "youtu.be",
    "twitter.com",
    "x.com",
    "tiktok.com",
    "linktr.ee",
  ]);
  const businessHost = (() => {
    const raw = user.business?.websiteUrl;
    if (!raw) return null;
    try {
      const host = new URL(
        raw.startsWith("http") ? raw : `https://${raw}`,
      ).hostname
        .toLowerCase()
        .replace(/^www\./, "");
      if (!host || GENERIC_BANNER_HOSTS.has(host)) return null;
      return host;
    } catch {
      return null;
    }
  })();
  const [bricks, wallBlocks, sponsorships, userBanners] = await Promise.all([
    db.wallBlock.findMany({
      where: { advertiserId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        x: true,
        y: true,
        w: true,
        h: true,
        title: true,
        linkUrl: true,
        clicks: true,
      },
    }),
    pixelWallBlocks(),
    user.business?.slug
      ? db.eventSponsor.findMany({
          where: {
            status: "APPROVED",
            business: { slug: user.business.slug },
            event: { status: "APPROVED" },
          },
          orderBy: { sortOrder: "asc" },
          take: 6,
          select: {
            id: true,
            offer: true,
            event: { select: { slug: true, title: true } },
          },
        })
      : Promise.resolve([]),
    db.banner.findMany({
      where: {
        active: true,
        status: "ACTIVE",
        AND: [
          {
            OR: [
              { advertiserId: user.id },
              ...(businessHost
                ? [{ linkUrl: { contains: businessHost, mode: "insensitive" as const } }]
                : []),
            ],
          },
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 16,
      select: {
        id: true,
        title: true,
        imageUrl: true,
        linkUrl: true,
        slot: true,
        advertiserId: true,
        impressions: true,
        impressionCap: true,
      },
    }),
  ]);
  const liveBanners = userBanners.filter((b) => {
    if (b.impressionCap !== null && b.impressions >= b.impressionCap) {
      return false;
    }
    if (b.advertiserId === user.id) return true;
    if (!businessHost) return false;
    try {
      const linkHost = new URL(b.linkUrl).hostname
        .toLowerCase()
        .replace(/^www\./, "");
      return linkHost === businessHost || linkHost.endsWith(`.${businessHost}`);
    } catch {
      return false;
    }
  });
  const activeBannerCount = liveBanners.length;
  const totalBricksOwned = bricks.reduce((sum, b) => sum + (b.w * b.h) / 100, 0);
  const facts = profileFactsList(user.profileFacts);
  const viewerFreeBlock = viewer
    ? !!(await db.adOrder.findFirst({
        where: {
          userId: viewer.id,
          wallBlockId: { not: null },
          provider: "free",
        },
        select: { id: true },
      }))
    : false;
  const viewerWallet =
    viewer && viewer.id !== user.id ? await wallet(viewer.id) : null;
  const viewerPoints = viewer ? (viewerWallet ?? points).balance : 0;
  const currency = requestCurrency();
  const viewerCreditUsd = viewer
    ? (await wallCreditMinor(viewer.id, currency)) /
      (currency === "INR" ? 8500 : 100)
    : 0;
  const isOwner = viewer?.id === user.id;
  const viewerIsStaff = Boolean(viewer && isStaff(viewer));
  const [
    profileFollowersRaw,
    profileFollowingRaw,
    profileFollowerCount,
    profileFollowingCount,
    viewerConnected,
  ] = await Promise.all([
    db.chatterFollow.findMany({
      where: { followingId: user.id },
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
    }),
    db.chatterFollow.findMany({
      where: { followerId: user.id },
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
    }),
    db.chatterFollow.count({ where: { followingId: user.id } }),
    db.chatterFollow.count({ where: { followerId: user.id } }),
    viewer && viewer.id !== user.id
      ? db.chatterFollow
          .findUnique({
            where: {
              followerId_followingId: {
                followerId: viewer.id,
                followingId: user.id,
              },
            },
            select: { followerId: true },
          })
          .then(Boolean)
      : Promise.resolve(false),
  ]);
  const profileFollowers: ConnectedMember[] = profileFollowersRaw.map((row) => ({
    id: row.follower.id,
    name: row.follower.name,
    username: row.follower.username,
    avatarUrl: row.follower.avatarUrl,
    headline: row.follower.headline,
    eliteSlug: row.follower.eliteEntries?.[0]?.slug ?? null,
  }));
  const profileFollowing: ConnectedMember[] = profileFollowingRaw.map((row) => ({
    id: row.following.id,
    name: row.following.name,
    username: row.following.username,
    avatarUrl: row.following.avatarUrl,
    headline: row.following.headline,
    eliteSlug: row.following.eliteEntries?.[0]?.slug ?? null,
  }));
  const ebooks = memberEbooksFor(user.username);
  const [ebookPickUsed, ownedEbooks] =
    ebooks.length && viewer
      ? await Promise.all([
          freePickUsed(ebooks[0].owner, viewer.id),
          db.courseEnrollment
            .findMany({
              where: { userId: viewer.id, status: "PAID", courseSlug: { in: ebooks.map((b) => memberEbookKey(b.slug)) } },
              select: { courseSlug: true },
            })
            .then((rows) => new Set(rows.map((r) => r.courseSlug.replace(/^ebook:/, "")))),
        ])
      : [false, new Set<string>()];
  const plan = effectivePlan(user);
  const birthMonth = extractBirthMonth(user.profileFacts);
  const birthTrait = birthMonth ? birthMonthTrait(birthMonth) : null;
  const birthHoroscope = birthTrait
    ? readingFor(birthTrait.signIndex, dailySky())
    : null;
  const didYouKnow = didYouKnowForProfile(user.name, birthMonth);
  const savedGooglePhotosUrl = extractGooglePhotosUrl(user.profileFacts);
  const canShowMedia = showsAlbumAndPlaylist(user);
  const googlePhotosUrl = canShowMedia ? savedGooglePhotosUrl : null;
  const playlistUrl = visibleMediaLink(
    user.playlistUrl,
    user.keptPlaylistUrl,
    canShowMedia,
  );
  const bornIn = extractBornIn(user.profileFacts);
  const bornFact = placeFactFor(bornIn);
  const locationFact = placeFactFor(user.location);
  const placeSpotlights: {
    heading: string;
    placeInput: string;
    fact: NonNullable<typeof bornFact>;
  }[] = [];
  if (bornIn && bornFact) {
    placeSpotlights.push({
      heading: "Born in",
      placeInput: bornIn,
      fact: bornFact,
    });
  }
  if (
    user.location &&
    locationFact &&
    locationFact.label !== bornFact?.label
  ) {
    placeSpotlights.push({
      heading: "Lives in",
      placeInput: user.location,
      fact: locationFact,
    });
  }
  const memberFeedUrl = resolveMemberFeedUrl({
    rssFeedUrl: extractRssFeedUrl(user.profileFacts),
    youtubeUrl: user.youtubeUrl,
  });
  const rssItems = memberFeedUrl
    ? await fetchMemberRssItems(memberFeedUrl, 4)
    : [];
  const shareUrl = `${siteUrl()}/${user.username}`;
  const activity =
    events.length +
    leads.length +
    reviews.length +
    listings.length +
    gigs.length +
    clubs.length +
    (journalist?.approved ?? 0);
  const socialLinks = PERSONAL_SOCIALS.map((social) => ({
    ...social,
    url: user[social.key],
  })).filter((social): social is typeof social & { url: string } =>
    Boolean(social.url),
  );
  const lines = (value: string | null) =>
    (value ?? "")
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  const education = lines(user.education);
  const schools = await alumniFor(user.id);
  const experience = lines(user.experience);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {isOwner || !user.username ? null : <TrackVisit username={user.username} />}
      {isOwner && user.personalProfileHidden ? (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          🔒 <strong>Your personal profile is hidden.</strong> Only you see this
          page; everyone else sees your business card instead. Turn it back on
          in{" "}
          <Link href="/dashboard/me" className="font-semibold underline">
            My profile
          </Link>
          .
        </p>
      ) : null}
      {isOwner ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
          <span className="font-semibold">
            This is your page — this is how everyone sees it.
          </span>
          <span className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/me"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 font-bold text-white hover:bg-indigo-700"
            >
              ✏️ Edit my profile
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-indigo-300 bg-white px-3 py-1.5 font-bold text-indigo-700 hover:bg-indigo-100"
            >
              My dashboard
            </Link>
          </span>
        </div>
      ) : null}
      {viewerIsStaff ? (
        <StaffAvatarEditor
          userId={user.id}
          memberName={properName(user.name)}
          currentAvatarUrl={user.avatarUrl}
          businessLogoUrl={user.business?.logoUrl ?? null}
        />
      ) : null}
      {isOwner && !user.business ? (
        <BusinessProfileGuide
          name={user.name}
          hidden={user.personalProfileHidden}
        />
      ) : null}
      {isOwner && !elite ? (
        <BecomeEliteGuide username={user.username} compact />
      ) : null}
      <Card className="overflow-hidden !p-0">
        <div className="h-2 bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-600" />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex w-24 shrink-0 flex-col items-center gap-3 sm:w-28">
              <div className="relative shrink-0">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className={`h-20 w-20 rounded-full border-4 border-white object-cover shadow sm:h-24 sm:w-24 ${elite ? "ring-4 ring-amber-400" : ""}`}
                  />
                ) : (
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-3xl font-black text-white shadow sm:h-24 sm:w-24 ${elite ? "ring-4 ring-amber-400" : ""}`}
                  >
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                {elite ? (
                  <Link
                    href={`/desi-elite/${elite.slug}`}
                    title="GoDesi Elite · Desi Who's Who"
                    className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-amber-400 to-rose-500 text-base shadow-md transition hover:scale-110"
                  >
                    ⭐
                  </Link>
                ) : null}
              </div>
              <a
                href={`/api/qr/u/${user.username}?download=1`}
                title="Download this QR code"
                className="flex w-full flex-col items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 text-center text-[10px] font-semibold leading-tight text-slate-600 shadow-sm hover:border-indigo-300"
              >
                <Image
                  src={`/api/qr/u/${user.username}`}
                  alt={`QR code for ${user.name}`}
                  width={84}
                  height={84}
                  unoptimized
                  className="rounded-lg"
                />
                Personal QR · download
              </a>
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-black text-slate-900">
                {properName(user.name)}
              </h1>
              {user.headline ? (
                <p className="text-sm font-semibold text-slate-700">
                  {user.headline}
                </p>
              ) : null}
              <p className="text-sm text-slate-500">@{user.username}</p>
              <p className="mt-1.5 rounded-xl bg-amber-50/90 px-3 py-1.5 text-xs font-medium text-amber-950 ring-1 ring-amber-200/80">
                <span className="font-black text-amber-700">✨ Did you know?</span>{" "}
                {didYouKnow}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {elite ? (
                  <Link
                    href={`/desi-elite/${elite.slug}`}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-black shadow-sm hover:brightness-105 ${ELITE_BADGES[elite.badge].ribbon}`}
                  >
                    {ELITE_BADGES[elite.badge].label} · GoDesi Elite →
                  </Link>
                ) : null}
                <span title="Members can hide their personal profile on GoDesi and show only their business.">
                  <Badge tone="amber">👤 Personal profile</Badge>
                </span>
                {user.openToWork ? (
                  <Badge tone="green">✅ Open to work / projects</Badge>
                ) : null}
                {user.location ? <Badge>📍 {user.location}</Badge> : null}
                <FoundingBadge number={user.foundingNumber} />
                <AmbassadorBadge ambassador={user.ambassador} />
                {journalist?.level ? (
                  <JournalistBadge
                    level={journalist.level}
                    beat={journalist.beat}
                  />
                ) : null}
                {plan !== "FREE" ? (
                  <Badge tone="indigo">{plan} member</Badge>
                ) : null}
                <Badge tone="green">
                  Member since {user.createdAt.getFullYear()}
                </Badge>
              </div>
              <div className="mt-3 max-w-sm">
                <ContributionScore earned={points.earned} plan={plan} />
              </div>
            </div>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            {!isOwner ? (
              <MemberConnectButton
                targetUserId={user.id}
                initialConnected={viewerConnected}
                initialCount={profileFollowerCount}
                signedIn={Boolean(viewer)}
                loginNextPath={`/${user.username}`}
                eliteSlug={elite?.slug ?? null}
              />
            ) : null}
            <ShareButtons
              url={shareUrl}
              title={`${properName(user.name)} on Godesi`}
            />
          </div>
        </div>
        {user.bio ? (
          <p className="border-t border-slate-100 px-5 py-4 text-sm text-slate-700">
            {user.bio}
          </p>
        ) : null}

        {socialLinks.length || user.whatsappNumber ? (
          <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-4">
            {user.whatsappNumber ? (
              <a
                href={whatsappLink(
                  user.whatsappNumber,
                  `Hi ${properName(user.name)}, I found you on Godesi.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-[#25D366] px-3 py-2 text-sm font-semibold text-white hover:brightness-95"
              >
                <span aria-hidden>💬</span> WhatsApp
              </a>
            ) : null}
            {socialLinks.map((social) => (
              <a
                key={social.key}
                href={social.url}
                target="_blank"
                rel="noreferrer nofollow"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span aria-hidden>{social.icon}</span> {social.label}
              </a>
            ))}
          </div>
        ) : null}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {user.business && user.business.status === "APPROVED" ? (
            <section className="space-y-2">
              <h2 className="text-xl font-black tracking-tight text-slate-900">
                🏪 Business
              </h2>
              <Link
                href={`/business/${user.business.slug}`}
                className="flex items-center gap-4 rounded-2xl border-2 border-indigo-500 bg-gradient-to-r from-indigo-50/90 via-white to-amber-50/80 p-5 shadow-md ring-1 ring-indigo-200/70 transition hover:-translate-y-0.5 hover:border-indigo-600 hover:shadow-lg"
              >
                {user.business.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.business.logoUrl}
                    alt={user.business.name}
                    className="h-16 w-16 shrink-0 rounded-xl border-2 border-indigo-200 bg-white object-contain p-0.5 shadow-sm"
                  />
                ) : (
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-2xl shadow-sm">
                    🏪
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-lg font-black text-slate-950">
                    {user.business.name}
                  </span>
                  <span className="block break-words text-sm font-bold text-slate-700">
                    {user.business.category} · {user.business.city}
                  </span>
                </span>
                <span className="shrink-0 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-black text-white shadow-sm">
                  View →
                </span>
              </Link>
            </section>
          ) : null}
          {!elite && !isOwner ? (
            <Card className="border-amber-200 bg-gradient-to-r from-amber-50 via-white to-rose-50">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-amber-950">
                    🏆 Nominate {properName(user.name)} for GoDesi Elite
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900">
                    Know {properName(user.name)} as a leader, founder, speaker, or community standout? Nominate them for GoDesi Elite recognition.
                  </p>
                </div>
                <Link
                  href={`/desi-elite/apply?nominate=other&name=${encodeURIComponent(
                    properName(user.name),
                  )}${
                    user.business?.name
                      ? `&business=${encodeURIComponent(user.business.name)}`
                      : ""
                  }`}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:brightness-105"
                >
                  🏆 Nominate for Elite →
                </Link>
              </div>
            </Card>
          ) : null}

          <MemberConnectionsCard
            memberName={user.name}
            followers={profileFollowers}
            following={profileFollowing}
            followerCount={profileFollowerCount}
            followingCount={profileFollowingCount}
          />

          {user.username ? (
            <ProfileChatter
              authorId={user.id}
              firstName={properName(user.name).split(" ")[0]}
              profilePath={`/${user.username}`}
              viewerId={viewer?.id ?? null}
            />
          ) : null}
          {facts.length ? (
            <Card>
              <h2 className="text-lg font-bold">
                Get to know {properName(user.name).split(" ")[0]} ✨
              </h2>
              <dl className="mt-3 space-y-2.5">
                {facts.map((fact) => (
                  <div
                    key={fact.question}
                    className="rounded-2xl bg-slate-50 px-3 py-2"
                  >
                    <dt className="text-xs font-semibold text-slate-500">
                      {fact.emoji} {fact.question}
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                      {fact.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          ) : null}

          {sponsorships.length || bricks.length || activeBannerCount > 0 || plan !== "FREE" ? (
            <Card className="border-amber-200 bg-gradient-to-r from-amber-50 to-rose-50">
              <h2 className="text-lg font-bold text-slate-900">
                🏆 Sponsorship, Wall of Fame Bricks &amp; Packages
              </h2>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                {sponsorships.map((sp) => (
                  <Link
                    key={sp.id}
                    href={`/events/${sp.event.slug}`}
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-3 py-1 text-white shadow-sm hover:brightness-105"
                  >
                    ⭐ {sp.offer ? `${sp.offer} · ${sp.event.title}` : `Official Sponsor · ${sp.event.title}`}
                  </Link>
                ))}
                {plan !== "FREE" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-3 py-1 text-indigo-900">
                    💎 {plan} Member
                  </span>
                ) : null}
                {activeBannerCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-900">
                    📣 {activeBannerCount} active GoDesi{" "}
                    {activeBannerCount === 1 ? "banner" : "banners"}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-950">
                  🧱 {totalBricksOwned.toLocaleString()} lifetime Wall of Fame{" "}
                  {totalBricksOwned === 1 ? "brick" : "bricks"}
                </span>
              </div>
              {bricks.length ? (
                <ul className="mt-3 space-y-2 text-sm">
                  {bricks.map((block) => (
                    <li
                      key={block.id}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <a
                        href={block.linkUrl}
                        target="_blank"
                        rel="noreferrer nofollow"
                        className="font-semibold text-indigo-700 underline"
                      >
                        {block.title}
                      </a>
                      <span className="text-xs text-slate-500">
                        row {block.y / 10 + 1} · col {block.x / 10 + 1} from
                        the left · {block.clicks.toLocaleString()} clicks
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-slate-600">
                  Paid sponsors and advertisers automatically earn lifetime Wall of Fame bricks once payment clears — the larger the banner you want on the Wall, the more bricks you own.
                </p>
              )}
              <Link
                href="/walloffame"
                className="mt-3 inline-block text-sm font-bold text-amber-700 underline"
              >
                {bricks.length ? "See them on the Wall of Fame →" : "Explore the Wall of Fame →"}
              </Link>
            </Card>
          ) : null}

          {user.lookingFor ? (
            <Card className="bg-gradient-to-r from-amber-50 to-rose-50">
              <h2 className="text-lg font-bold">What I am looking for</h2>
              <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                {user.lookingFor}
              </p>
            </Card>
          ) : isOwner ? (
            <Card className="border-amber-200 bg-gradient-to-r from-amber-50 via-white to-rose-50">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-amber-950">
                    ✨ Make your profile stand out — tell members what you&apos;re looking for!
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900">
                    Add your intro, what you&apos;re looking for, your city &amp; birthplace (for fun local facts), or a blog/vlog RSS feed.
                  </p>
                </div>
                <Link
                  href="/dashboard/me"
                  className="shrink-0 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700"
                >
                  Complete my profile →
                </Link>
              </div>
            </Card>
          ) : null}

          {placeSpotlights.length ? (
            <Card className="border-sky-200 bg-gradient-to-br from-sky-50 via-white to-indigo-50">
              <h2 className="text-lg font-bold text-slate-900">
                🗺️ Roots &amp; City Spotlight
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {placeSpotlights.map((spot) => (
                  <div
                    key={spot.heading}
                    className="rounded-xl border border-sky-200/80 bg-white/90 p-3"
                  >
                    <p className="text-xs font-black uppercase tracking-wide text-sky-700">
                      {spot.fact.emoji} {spot.heading}: {spot.placeInput}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {spot.fact.label} — {spot.fact.tagline}
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {spot.fact.facts.map((fact) => (
                        <li key={fact}>{fact}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Card>
          ) : bornIn ? (
            <Card className="border-sky-200 bg-sky-50/60">
              <p className="text-sm font-bold text-sky-950">
                🗺️ Born in / Roots: {bornIn}
              </p>
            </Card>
          ) : null}

          {liveBanners.length > 0 ? (
            <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  📣 Custom Banners Designed on GoDesi ({liveBanners.length})
                </h2>
                <a
                  href="tel:+17328778585"
                  className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  📞 Call (732) 877-8585 for Banners
                </a>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Official banners designed &amp; running across GoDesi and our
                partner network for {user.business?.name ?? user.name}.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {liveBanners.map((banner) => (
                  <a
                    key={banner.id}
                    href={banner.linkUrl}
                    target="_blank"
                    rel="noreferrer nofollow"
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition hover:border-emerald-400"
                  >
                    <div className="flex items-center justify-between gap-2 pb-1.5 text-[11px]">
                      <span className="truncate font-bold text-slate-800 group-hover:text-emerald-700">
                        {banner.title}
                      </span>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-semibold uppercase tracking-wide text-slate-600">
                        {banner.slot}
                      </span>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      loading="lazy"
                      className="max-h-40 w-full rounded-lg bg-slate-50 object-contain"
                    />
                  </a>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-950">
                <span>
                  <strong>Want custom banners &amp; marketing like this for your business?</strong>{" "}
                  Call GoDesi Customer Support at{" "}
                  <a href="tel:+17328778585" className="font-black underline">
                    (732) 877-8585
                  </a>{" "}
                  to get designed banners &amp; 14-site marketing.
                </span>
                <Link
                  href="/advertise"
                  className="font-bold text-emerald-800 underline"
                >
                  Advertising options →
                </Link>
              </div>
            </Card>
          ) : (
            <Card className="border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-teal-50">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-emerald-950">
                    📣 Get Custom-Designed Banners &amp; Marketing on GoDesi
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-900">
                    Stand out across GoDesi and our 14-site South Asian network
                    with professionally designed banners and lifetime Wall of
                    Fame bricks. Call Customer Support at{" "}
                    <a href="tel:+17328778585" className="font-black underline">
                      (732) 877-8585
                    </a>{" "}
                    for banners &amp; marketing.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <a
                    href="tel:+17328778585"
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    📞 Call (732) 877-8585
                  </a>
                  <Link
                    href="/advertise"
                    className="rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    See Packages →
                  </Link>
                </div>
              </div>
            </Card>
          )}

          {deals.length ? (
            <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  🏷️ Deals &amp; Offers Added ({deals.length})
                </h2>
                <Link
                  href="/deals"
                  className="text-xs font-bold text-emerald-700 underline"
                >
                  All GoDesi deals →
                </Link>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {deals.map((deal) => (
                  <div
                    key={deal.id}
                    className="rounded-xl border border-emerald-200/80 bg-white p-3"
                  >
                    <p className="text-sm font-bold text-slate-900">
                      {deal.title}
                    </p>
                    {deal.details ? (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {deal.details}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {deal.code ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono font-bold text-emerald-900">
                          Code: {deal.code}
                        </span>
                      ) : null}
                      {user.business?.slug ? (
                        <Link
                          href={`/business/${user.business.slug}`}
                          className="font-bold text-indigo-700 underline"
                        >
                          Claim offer →
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {blogPosts.length ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  📝 Articles &amp; Guides Added ({blogPosts.length})
                </h2>
                <Link
                  href="/blog"
                  className="text-xs font-bold text-indigo-700 underline"
                >
                  GoDesi Blog →
                </Link>
              </div>
              <div className="mt-3 space-y-2">
                {blogPosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={`/blog/${post.slug}`}
                    className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                  >
                    <p className="text-sm font-bold text-slate-900">
                      {post.title}
                    </p>
                    {post.excerpt ? (
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                        {post.excerpt}
                      </p>
                    ) : null}
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}

          {rssItems.length ? (
            <Card className="border-fuchsia-200 bg-gradient-to-br from-fuchsia-50/60 via-white to-indigo-50/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  📡 Latest Vlogs &amp; Posts (Auto-pulled via RSS)
                </h2>
                {memberFeedUrl ? (
                  <a
                    href={memberFeedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-fuchsia-700 underline"
                  >
                    RSS Feed ↗
                  </a>
                ) : null}
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {rssItems.map((item) => (
                  <a
                    key={item.link}
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-col justify-between rounded-xl border border-fuchsia-200/70 bg-white p-3 transition hover:border-fuchsia-400 hover:shadow-sm"
                  >
                    <p className="line-clamp-2 text-sm font-bold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-1.5 text-[11px] font-semibold text-fuchsia-700">
                      {item.publishedAt ? `${item.publishedAt} · ` : ""}Read / Watch ↗
                    </p>
                  </a>
                ))}
              </div>
            </Card>
          ) : null}

          {journalist?.joined ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Local journalist 🗞️</h2>
                <JournalistBadge
                  level={journalist.level}
                  beat={journalist.beat}
                />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Trust score", value: `${journalist.trust.score}` },
                  { label: "Stories", value: `${journalist.approved}` },
                  {
                    label: "Level",
                    value: journalist.level?.title ?? "Contributor",
                  },
                  {
                    label: "Confirmed",
                    value: `${journalist.trust.confirmed}`,
                  },
                ].map((cell) => (
                  <div
                    key={cell.label}
                    className="rounded-2xl bg-slate-50 px-3 py-2"
                  >
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {cell.label}
                    </dt>
                    <dd className="truncate text-base font-black text-slate-800">
                      {cell.value}
                    </dd>
                  </div>
                ))}
              </dl>
              {journalist.beat ? (
                <p className="mt-2 text-sm text-slate-600">
                  Coverage area: <strong>{journalist.beat}</strong>
                </p>
              ) : null}
              {journalist.pressCard && !journalist.pressCard.expired ? (
                <div className="mt-3 max-w-md">
                  <PressCard card={journalist.pressCard} />
                </div>
              ) : null}
            </Card>
          ) : null}

          {birthTrait && birthHoroscope ? (
            <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-purple-50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {birthTrait.emoji} Born in {birthTrait.month} · {birthTrait.signName} Nature &amp; Today&apos;s Horoscope
                </h2>
                <Link
                  href={`/astrology/horoscope/${birthTrait.signSlug}`}
                  className="text-xs font-bold text-indigo-700 underline"
                >
                  Full {birthTrait.signName} horoscope →
                </Link>
              </div>
              <p className="mt-2 text-sm font-bold text-indigo-900">
                {birthTrait.natureTitle}
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {birthTrait.natureSummary}
              </p>
              <div className="mt-3 rounded-xl border border-indigo-200/80 bg-white/80 p-3 text-sm">
                <p className="text-xs font-black uppercase tracking-wide text-purple-700">
                  🌙 Today&apos;s Updated Horoscope — {birthHoroscope.headline}
                </p>
                <p className="mt-1 text-slate-700">{birthHoroscope.text}</p>
                <p className="mt-1.5 text-xs text-slate-600">
                  <strong className="text-emerald-700">Good for:</strong>{" "}
                  {birthHoroscope.goodFor} ·{" "}
                  <strong className="text-amber-700">Go easy on:</strong>{" "}
                  {birthHoroscope.goEasy}
                </p>
              </div>
            </Card>
          ) : isOwner ? (
            <Card className="border-purple-200 bg-gradient-to-r from-purple-50 via-white to-indigo-50">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-purple-950">
                    🎂 Add your birth month for your personality &amp; daily horoscope
                  </p>
                  <p className="text-xs text-purple-900/80">
                    Pick which month you were born and your GoDesi profile will automatically show your nature and an updated daily horoscope.
                  </p>
                </div>
                <Link
                  href="/dashboard/me#birth-month"
                  className="rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-700"
                >
                  Add Birth Month →
                </Link>
              </div>
            </Card>
          ) : null}

          {playlistUrl ? (
            <PlaylistGallery
              url={playlistUrl}
              owner={user.name}
              limit={playlistVideoLimit(user)}
              showUpgrade={isOwner}
            />
          ) : isOwner && user.playlistUrl ? (
            <Link
              href="/pricing"
              className="block rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
            >
              🔒 Your YouTube playlist is saved but hidden on the Free plan. Go
              Pro to show it to everyone →
            </Link>
          ) : null}

          {googlePhotosUrl ? (
            <PhotoAlbumGallery
              url={googlePhotosUrl}
              heading={`${user.name}'s Photos`}
              limit={albumPhotoLimit(user) ?? undefined}
            />
          ) : isOwner && savedGooglePhotosUrl ? (
            <Link
              href="/pricing"
              className="block rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
            >
              🔒 Your Google Photos album is saved but hidden on the Free plan.
              Upgrade to Pro to show your live photo gallery →
            </Link>
          ) : null}

          {isOwner && (!user.playlistUrl || !savedGooglePhotosUrl) ? (
            <Card className="border-indigo-200 bg-indigo-50/70">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-indigo-950">
                    🎬 Showcase your YouTube Playlist &amp; Google Photos Album
                  </p>
                  <p className="text-xs text-indigo-900">
                    {canShowMedia
                      ? "Your plan supports full live YouTube playlists and Google Photos albums right on your personal profile — add your links anytime."
                      : "Have a YouTube playlist or Google Photos album? Add your links in My Profile and upgrade to Pro to display them live on your page."}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/dashboard/me"
                    className="rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                  >
                    + Add Links
                  </Link>
                  {!canShowMedia ? (
                    <Link
                      href="/pricing"
                      className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      Upgrade to Pro →
                    </Link>
                  ) : null}
                </div>
              </div>
            </Card>
          ) : null}

          {user.videoUrls.length ? (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">
                {playlistUrl ? "More videos" : "Videos"}
              </h2>
              {user.videoUrls.map((url) => (
                <VideoEmbed key={url} url={url} title={`${user.name} video`} />
              ))}
            </section>
          ) : null}

          {experience.length ? (
            <Card>
              <h2 className="text-lg font-bold">Work & achievements</h2>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {experience.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-indigo-500">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {schools.length ? (
            <Card>
              <h2 className="text-lg font-bold">School &amp; college</h2>
              <ul className="mt-2 space-y-2 text-sm text-slate-700">
                {schools.map((school) => (
                  <li
                    key={school.id}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <span className="text-indigo-500">🎓</span>
                    <Link
                      href={`/alumni?institution=${encodeURIComponent(school.institution)}${school.endYear ? `&year=${school.endYear}` : ""}`}
                      className="font-semibold text-indigo-700 underline"
                    >
                      {school.institution}
                    </Link>
                    {school.degree ? <span>· {school.degree}</span> : null}
                    {school.fieldOfStudy ? (
                      <span>· {school.fieldOfStudy}</span>
                    ) : null}
                    {school.endYear ? (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        Batch of {school.endYear}
                      </span>
                    ) : school.current ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        Studying now
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500">
                Looking for batchmates?{" "}
                <Link
                  href={`/alumni?institution=${encodeURIComponent(schools[0].institution)}`}
                  className="font-semibold underline"
                >
                  Find everyone from {schools[0].institution}
                </Link>
              </p>
            </Card>
          ) : null}

          {education.length ? (
            <Card>
              <h2 className="text-lg font-bold">Other education</h2>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {education.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-indigo-500">🎓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <MemberEbookShelf
            books={ebooks}
            ownedSlugs={ownedEbooks}
            pickUsed={ebookPickUsed}
            signedIn={Boolean(viewer)}
          />

          {gigs.length ? (
            <section className="space-y-2">
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-bold">🛠️ Gigs</h2>
                <Link
                  href="/gigs/how-it-works"
                  className="text-xs text-slate-500 underline"
                >
                  Pay safely through Godesi
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {gigs.map((gig) => (
                  <GigCard key={gig.slug} gig={gig} showSeller={false} />
                ))}
              </div>
            </section>
          ) : null}

          {listings.length ? (
            <section className="space-y-2">
              <h2 className="text-lg font-bold">Listings</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {listings.map((listing) => (
                  <Link
                    key={listing.slug}
                    href={`/listings/${listing.slug}`}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <p className="font-bold text-slate-900">{listing.title}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      📍 {listing.city}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {clubs.length ? (
            <section className="space-y-2">
              <h2 className="text-lg font-bold">Clubs</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {clubs.map(({ role, club }) => (
                  <Link
                    key={club.slug}
                    href={`/clubs/${club.slug}`}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-xl">
                      {club.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumbImage(club.imageUrl, 384)}
                          alt={club.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        clubCategory(club.category).emoji
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-slate-900">
                        {club.name}
                      </span>
                      <span className="block text-sm text-slate-600">
                        {club.createdById === user.id
                          ? "Started this club"
                          : role === "ORGANIZER"
                            ? "Organiser"
                            : "Member"}
                        {club.city ? ` · ${club.city}` : ""}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {events.length ? (
            <section className="space-y-2">
              <h2 className="text-lg font-bold">Events</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {events.map((event) => (
                  <Link
                    key={event.slug}
                    href={`/events/${event.slug}`}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <p className="font-bold text-slate-900">{event.title}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      📅 {formatEventDate(event.startsAt, event.timeZone)}
                    </p>
                    <p className="text-sm text-slate-600">📍 {event.city}</p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {leads.length ? (
            <section className="space-y-2">
              <h2 className="text-lg font-bold">Open requirements</h2>
              <div className="space-y-2">
                {leads.map((lead) => (
                  <Link
                    key={lead.id}
                    href={`/leads/${lead.id}`}
                    className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                  >
                    <p className="font-semibold text-slate-900">{lead.title}</p>
                    <p className="text-sm text-slate-600">
                      {lead.category} · {lead.city}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {reviews.length ? (
            <section className="space-y-2">
              <h2 className="text-lg font-bold">Reviews written</h2>
              <div className="space-y-2">
                {reviews.map((review) => (
                  <Card key={review.id} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Stars rating={review.rating} />
                      <Link
                        href={`/business/${review.business.slug}`}
                        className="text-sm font-semibold text-indigo-700 hover:underline"
                      >
                        {review.business.name}
                      </Link>
                    </div>
                    {review.comment ? (
                      <p className="text-sm text-slate-700">{review.comment}</p>
                    ) : null}
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {!activity && !user.business ? (
            <PostIdeasBanner name={user.name} />
          ) : null}

          <MoreOnGodesi city={user.business?.city ?? null} />

          <section className="rounded-2xl border border-fuchsia-200 bg-gradient-to-r from-slate-900 via-indigo-900 to-fuchsia-800 p-4 text-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black sm:text-base">
                🔥 Trending on GoDesi
              </h2>
              <div className="flex items-center gap-2 text-xs font-bold">
                <Link href="/buzz" className="text-amber-300 hover:underline">
                  #godesi buzz →
                </Link>
                <Link
                  href="/trending"
                  className="rounded-full bg-white px-2.5 py-0.5 text-slate-900 hover:bg-slate-100"
                >
                  All trending →
                </Link>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs font-semibold">
              {[
                "#NewYearEve2027",
                "#godesi",
                "#IndiaDayParade",
                "#Diwali",
                "#H1B",
                "#Bollywood",
                "#Cricket",
                "#Edison NJ",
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

          <div className="grid gap-4 md:grid-cols-2">
            <DesiRadioPickerCard />
            <NewsRadioCard />
          </div>

          <LatestNews take={6} />
        </div>

        <aside data-right-rail className="space-y-4">
          {user.skills.length || user.languages.length ? (
            <Card className="space-y-3">
              {user.skills.length ? (
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Skills & interests
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {user.skills.map((skill) => (
                      <Badge key={skill} tone="indigo">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
              {user.languages.length ? (
                <div>
                  <p className="text-sm font-bold text-slate-900">Languages</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {user.languages.map((language) => (
                      <Badge key={language}>{language}</Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </Card>
          ) : null}
          {user.business && user.business.status === "APPROVED" ? (
            <Card className="space-y-3 text-center">
              <p className="text-sm font-bold text-slate-900">
                Business QR code
              </p>
              <Image
                src={`/api/qr/${user.business.slug}`}
                alt={`QR code for ${user.business.name}`}
                width={200}
                height={200}
                unoptimized
                className="mx-auto rounded-xl border border-slate-200"
              />
              <a
                href={`/api/qr/${user.business.slug}?download=1`}
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Download business QR
              </a>
            </Card>
          ) : null}
          <RailRectangles />
          {isPhoneRequest() ? null : (
            <CategoryTree groups={await categoryPickerGroups()} />
          )}
        </aside>
      </div>

      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">🏆 The GoDesi Wall of Fame</h2>
          <Link
            href="/walloffame"
            className="text-sm font-semibold text-indigo-700 underline"
          >
            What is the wall? →
          </Link>
        </div>
        <p className="text-sm text-slate-600">
          10,000 desi bricks at $10 each — every brick a mini banner.
          {bricks.length
            ? ` ${properName(user.name).split(" ")[0]} owns the spots listed above.`
            : ""}{" "}
          Hover a brick to meet the member behind it — drag a box to book yours.
        </p>
        <PixelWall
          blocks={wallBlocks}
          priceUsd={0.1}
          hasFreeBlock={viewerFreeBlock}
          creditUsd={viewerCreditUsd}
          pointsBalance={viewerPoints}
          signedIn={!!viewer}
        />
      </section>

      <ProfileDidYouKnowBonus />
    </div>
  );
}

function PrivateProfile() {
  return (
    <div className="mx-auto max-w-xl">
      <Card className="space-y-2 text-center">
        <p className="text-4xl" aria-hidden>
          🔒
        </p>
        <h1 className="text-xl font-black text-slate-900">
          This member keeps their personal profile private
        </h1>
        <p className="text-sm text-slate-600">
          On GoDesi, members can hide their personal profile and show only
          their business.
        </p>
        <Link
          href="/people"
          className="inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Browse members
        </Link>
      </Card>
    </div>
  );
}
