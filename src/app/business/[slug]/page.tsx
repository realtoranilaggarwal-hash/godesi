import type { Metadata } from "next";
import { LinkedText } from "@/components/LinkedText";
import { cache } from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl, whatsappLink } from "@/lib/format";
import { Money } from "@/components/Money";
import { IconHeading } from "@/components/IconHeading";
import {
  albumPhotoLimit,
  effectivePlan,
  MEDIA_UPGRADE_HREF,
  MEDIA_UPGRADE_PRICE_USD,
  playlistVideoLimit,
  PLANS,
  servicePickLimit,
  showsAlbumAndPlaylist,
  videoLimit,
  visibleMediaLink,
} from "@/lib/plans";
import { maskContactDetails } from "@/lib/moderation";
import { softFor } from "@/lib/categories";
import { listingCover } from "@/lib/cityCovers";
import { citySlug } from "@/lib/citySlug";
import { RecentStrip } from "@/components/RecentStrip";
import { Alert, Badge, Card, LinkButton, Stars } from "@/components/ui";
import { reviewSourceLabel } from "@/lib/reviewSources";
import { ReviewForm } from "@/components/ReviewForm";
import { DigitalCardFace } from "@/components/DigitalCardFace";
import { EventCard } from "@/components/EventCard";
import { CardLeadForm } from "@/components/CardLeadForm";
import { CardShareButton } from "@/components/CardShareButton";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { FoundingBadge } from "@/components/FoundingBadge";
import { TrackVisit } from "@/components/TrackVisit";
import { PostedBy } from "@/components/PostedBy";
import { PlaceLink } from "@/components/PlaceLink";
import { ShareButtons } from "@/components/ShareButtons";
import { BadgeEmbed } from "@/components/BadgeEmbed";
import { ClaimSteps } from "@/components/ClaimSteps";
import { ClaimBusinessForm } from "@/components/forms/ClaimBusinessForm";
import { VideoEmbed } from "@/components/VideoEmbed";
import { PhotoAlbumGallery } from "@/components/PhotoAlbumGallery";
import { PinterestGallery } from "@/components/PinterestGallery";
import { isPinterestGalleryLink } from "@/lib/pinterestGallery";
import { isOfficialPhotographer, OFFICIAL_PHOTOGRAPHER } from "@/lib/officialPartners";
import { PlaylistGallery } from "@/components/PlaylistGallery";
import { InlineBanner, SidebarBanners, SmallBanners } from "@/components/Banners";
import { TrustindexBanner } from "@/components/TrustindexBanner";
import { HiringChecklist, NeedHelpBox } from "@/components/NeedHelp";
import { RecommendedLinks } from "@/components/RecommendedLinks";
import { LogoTile } from "@/components/LogoTile";
import {
  BUSINESS_SOCIALS,
  SOCIAL_ICON_STYLES,
  isMusicSubcategory,
} from "@/lib/businessSocials";
import {
  disclaimerFor,
  specialtySet,
  specialtyTagHref,
  visibleServicePicks,
} from "@/lib/specialties";
import { AgentDetails, SimilarAgents } from "@/components/AgentProfile";
import { isAgentCard } from "@/lib/agents";
import { priceLabel } from "@/lib/listings";
import { StaffEditLink } from "@/components/StaffEditLink";
import { metaDescription, pageTitle } from "@/lib/seo";
import {
  businessIsBookable,
  bookingSplits,
  bookingCurrency,
  formatBookingMoney,
} from "@/lib/bookings";
import { businessIsThin, robotsFor } from "@/lib/thinContent";
import { liveDealWhere, hasGoldBanner } from "@/lib/deals";
import { DealCard } from "@/components/DealCard";
import { GoldBarPrice } from "@/components/GoldBarPrice";
import { GoldPriceForm } from "@/components/forms/GoldPriceForm";
import { MoreOnGodesi } from "@/components/MoreOnGodesi";
import { GodesiMark } from "@/components/GodesiMark";
import { CardSearchStrip } from "@/components/CardSearchStrip";
import { CardCompleteness } from "@/components/CardCompleteness";
import { MapEmbed } from "@/components/MapEmbed";
import { getCategoryTree } from "@/lib/directory";
import { AUTHOR_PROFILE_HREF } from "@/lib/courses/types";
import { sponsorCodesForBusiness } from "@/lib/sponsors";
import { LOCAL_FEATURE_MIN_USD, localFeaturePath } from "@/lib/localFeature";
import { businessCanShowFeed, businessFeedItems } from "@/lib/businessFeed";
import { STATIC_BLOG_POSTS } from "@/lib/blog";
import { NYE_2027_MINI_BLOGS } from "@/lib/nyeBlogPosts";
import { FitBeside } from "@/components/FitBeside";

export const dynamic = "force-dynamic";

/** Shared by generateMetadata and the page, so each visit reads the card once. */
const getBusiness = cache((slug: string) =>
  db.business.findUnique({
    where: { slug },
    include: {
      owner: {
        select: {
          id: true,
          plan: true,
          planExpiresAt: true,
          name: true,
          username: true,
          avatarUrl: true,
          foundingNumber: true,
          personalProfileHidden: true,
          eliteEntries: {
            where: { status: "PUBLISHED" },
            orderBy: [{ rankCents: "desc" }, { publishedAt: "desc" }],
            take: 1,
            select: { slug: true, fullName: true, badge: true },
          },
        },
      },
      categoryRef: {
        select: { slug: true, name: true, icon: true, color: true },
      },
      subcategoryRef: { select: { slug: true, name: true } },
      media: { orderBy: { sortOrder: "asc" } },
      packages: { orderBy: { sortOrder: "asc" } },
      deals: { where: liveDealWhere(), orderBy: { createdAt: "desc" } },
      reviews: { where: { hidden: false }, orderBy: { createdAt: "desc" } },
      agentProfile: {
        include: { sales: { orderBy: { soldOn: "desc" }, take: 12 } },
      },
      vehicle: true,
      _count: {
        select: {
          sponsorships: { where: { status: "APPROVED" } },
        },
      },
    },
  }),
);

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const business = await getBusiness(params.slug);
  if (!business) return { title: "Business not found" };

  const title = pageTitle(
    business.seoTitle ||
      `${business.name} — ${business.category} in ${business.city}`,
  );
  const description = metaDescription(
    business.seoDescription,
    business.description ? maskContactDetails(business.description) : null,
    `${business.name} is a ${business.category.toLowerCase()} in ${business.city}.`,
    "Message on WhatsApp, call, see photos, opening hours and reviews, or scan the free QR business card on Godesi.",
  );

  return {
    title,
    description,
    robots: robotsFor(
      businessIsThin({
        ...business,
        sponsorCount: business._count.sponsorships,
        mediaCount: business.media.length,
        reviewCount: business.reviews.length,
      }),
    ),
    alternates: { canonical: `/business/${params.slug}` },
    openGraph: {
      title,
      description,
      url: `${siteUrl()}/business/${params.slug}`,
      images: [listingCover(business)],
    },
  };
}

/** A free-text price that is just a whole number ("5000", "1,200"), so it can be shown with its currency. */
function plainAmount(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d[\d,]*$/.test(trimmed)) return null;
  const amount = Number(trimmed.replace(/,/g, ""));
  return Number.isFinite(amount) ? amount : null;
}

export default async function BusinessProfilePage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { src?: string; claim?: string };
}) {
  const [business, viewer, categories] = await Promise.all([
    getBusiness(params.slug),
    getCurrentUser(),
    getCategoryTree(),
  ]);
  if (!business) {
    const moved = await db.business.findFirst({
      where: { previousSlugs: { has: params.slug } },
      select: { slug: true },
    });
    if (!moved) notFound();
    const query = new URLSearchParams(
      Object.entries(searchParams).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ).toString();
    permanentRedirect(`/business/${moved.slug}${query ? `?${query}` : ""}`);
  }

  const extraCategories = business.extraCategorySlugs.length
    ? await db.category.findMany({
        where: { slug: { in: business.extraCategorySlugs } },
        select: { slug: true, name: true },
        orderBy: { name: "asc" },
      })
    : [];

  // Every event tied to this card: at the venue, posted by the owner, or with
  // the owner on the bill — upcoming first, then recent past ones.
  const now = new Date();
  const linkedEvents = await db.event.findMany({
    where: {
      status: "APPROVED",
      OR: [
        { businessId: business.id },
        ...(business.ownerId
          ? [
              { organizerId: business.ownerId },
              { speakers: { some: { userId: business.ownerId } } },
            ]
          : []),
      ],
    },
    orderBy: { startsAt: "desc" },
    take: 24,
    include: {
      category: { select: { name: true, icon: true, color: true } },
      tiers: { select: { price: true } },
    },
  });
  const upcomingEvents = linkedEvents
    .filter((event) => event.startsAt >= now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const pastEvents = linkedEvents
    .filter((event) => event.startsAt < now)
    .slice(0, 6);

  const agentListings =
    business.ownerId && isAgentCard(business.subcategorySlug)
      ? await db.listing.findMany({
          where: {
            ownerId: business.ownerId,
            status: "APPROVED",
            kind: { in: ["PROPERTY_SALE", "PROPERTY_RENT"] },
          },
          orderBy: { createdAt: "desc" },
          take: 6,
          select: {
            id: true,
            slug: true,
            title: true,
            city: true,
            area: true,
            price: true,
            currency: true,
            perMonth: true,
          },
        })
      : [];

  const isOwner = viewer?.id === business.ownerId;
  const matchedEliteByBizUrl = !business.owner?.eliteEntries?.[0]
    ? await db.eliteEntry.findFirst({
        where: {
          status: "PUBLISHED",
          profileUrl: {
            contains: `/business/${business.slug}`,
            mode: "insensitive",
          },
        },
        orderBy: [{ badge: "desc" }, { rankCents: "desc" }],
        select: { slug: true, fullName: true, badge: true },
      })
    : null;
  const businessElite =
    business.owner?.eliteEntries?.[0] ?? matchedEliteByBizUrl ?? null;
  const sponsorCodes = isOwner ? [] : await sponsorCodesForBusiness(business.id);
  const feedItems =
    business.rssFeedUrl && businessCanShowFeed(business)
      ? await businessFeedItems(business.rssFeedUrl)
      : [];
  /**
   * Phone and email are only rendered for paid listings (or to the owner/admin), so a
   * free listing never exposes them in the HTML. A paid member can still switch the
   * details off. WhatsApp chat stays open to everyone, as promised by the Free plan.
   */
  const ownerPlan = business.owner ? effectivePlan(business.owner) : "FREE";
  const activeFeatured = Boolean(
    business.featured && (!business.featuredUntil || business.featuredUntil > now),
  );
  const paidContact =
    (business.owner
      ? effectivePlan(business.owner) !== "FREE"
      : activeFeatured) && !business.hideContact;
  const contactVisible = isOwner || viewer?.role === "ADMIN" || paidContact;
  const isJeweler = [
    business.category,
    business.categoryRef?.name,
    business.categoryRef?.slug,
    business.subcategoryRef?.name,
    business.subcategoryRef?.slug,
    ...extraCategories.flatMap((c) => [c.name, c.slug]),
  ].some((value) => Boolean(value && /jewel/i.test(value)));
  const goldDeal = isJeweler
    ? business.deals.find((deal) => deal.goldPriceCents)
    : undefined;
  const showGoldBar =
    isJeweler && (Boolean(goldDeal) || (await hasGoldBanner(business)));
  const businessBanners = await db.banner.findMany({
    where: {
      active: true,
      status: "ACTIVE",
      NOT: { imageUrl: { contains: "/api/banners/gold-price" } },
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        {
          OR: [
            { title: { startsWith: business.name, mode: "insensitive" } },
            { linkUrl: { contains: `/business/${business.slug}`, mode: "insensitive" } },
          ],
        },
      ],
    },
    orderBy: [{ slot: "asc" }, { createdAt: "desc" }],
    take: 10,
    select: {
      id: true,
      slot: true,
      title: true,
      imageUrl: true,
      linkUrl: true,
    },
  });
  const needleName = business.name.toLowerCase();
  const needleSlug = business.slug.toLowerCase();
  const relatedBlogLinks: { href: string; title: string; excerpt: string; badge: string }[] = [
    ...STATIC_BLOG_POSTS.filter(
      (post) =>
        post.title.toLowerCase().includes(needleName) ||
        post.body.toLowerCase().includes(needleSlug) ||
        post.body.toLowerCase().includes(needleName),
    ).map((post) => ({
      href: `/blog/${post.slug}`,
      title: post.title,
      excerpt: post.excerpt,
      badge: "GoDesi Blog",
    })),
    ...NYE_2027_MINI_BLOGS.filter(
      (post) =>
        post.title.toLowerCase().includes(needleName) ||
        post.buttonLabel.toLowerCase().includes(needleName),
    ).map((post) => ({
      href: `/events/new-year-eves-party-2027-edison/blog/${post.slug}`,
      title: post.title,
      excerpt: post.excerpt,
      badge: "NYE 2027 Sponsor Story",
    })),
  ];
  // Free listings agreed to WhatsApp-only contact, so details typed into the
  // description are masked rather than left as a paid-field workaround.
  const description = business.description
    ? contactVisible
      ? business.description
      : maskContactDetails(business.description)
    : null;
  /** Older cards saved a single link before the showreel field existed. */
  const maxVideos = business.owner
    ? ownerPlan === "PREMIUM"
      ? 15
      : videoLimit(business.owner)
    : activeFeatured
      ? 15
      : 1;
  const videos = (
    business.videoUrls.length
      ? business.videoUrls
      : business.videoUrl
        ? [business.videoUrl]
        : []
  ).slice(0, maxVideos);
  const mediaUnlocked = showsAlbumAndPlaylist(business.owner);
  const picks = visibleServicePicks(
    business.subcategorySlug,
    business,
    business.owner
      ? servicePickLimit(business.owner)
      : Number.POSITIVE_INFINITY,
  );
  const playlistUrl = visibleMediaLink(
    business.playlistUrl,
    business.keptPlaylistUrl,
    mediaUnlocked,
  );
  const albumUrl = visibleMediaLink(
    business.albumUrl,
    business.keptAlbumUrl,
    mediaUnlocked,
  );
  const isPremiumOwner = Boolean(
    business.owner && effectivePlan(business.owner) === "PREMIUM",
  );
  const pinterestGalleryUrl =
    isPremiumOwner &&
    business.pinterestUrl &&
    isPinterestGalleryLink(business.pinterestUrl)
      ? business.pinterestUrl
      : null;
  const pinterestGalleryLocked =
    !isPremiumOwner &&
    Boolean(business.pinterestUrl && isPinterestGalleryLink(business.pinterestUrl));
  const mediaHidden =
    (business.playlistUrl && !playlistUrl) || (business.albumUrl && !albumUrl);
  const isAgent = isAgentCard(business.subcategorySlug);
  /** Performer listings pitch bookings, not "share your contact". */
  const isMusic = isMusicSubcategory(business.subcategorySlug);
  const reviewCount = business.reviews.length;
  const rating = reviewCount
    ? business.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
    : 0;
  /** An unfilled card carries no network ads, per the publisher policies. */
  const thin = businessIsThin({
    ...business,
    sponsorCount: business._count.sponsorships,
    mediaCount: business.media.length,
    reviewCount,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    description: description ?? undefined,
    image: business.logoUrl ?? undefined,
    url: `${siteUrl()}/business/${business.slug}`,
    ...(contactVisible && (business.phone || business.whatsappNumber)
      ? { telephone: business.phone ?? `+${business.whatsappNumber}` }
      : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: business.address ?? undefined,
      addressLocality: business.city,
      addressRegion: business.state ?? undefined,
      addressCountry: business.country ?? undefined,
    },
    ...(reviewCount
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.toFixed(1),
            reviewCount,
          },
        }
      : {}),
  };

  // The digital card and its tools — beside the info on desktop (right rail),
  // stacked under the header card on phones.
  const renderCardColumn = (quoteId: string) => (
    <>
      <DigitalCardFace
        business={business}
        featured={business.featured || ownerPlan !== "FREE"}
        paidContact={paidContact}
        extraCategories={extraCategories}
      />

      <div className="grid grid-cols-2 gap-2">
        <a
          href={`/card/${business.slug}/vcf`}
          className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
        >
          ⬇️ Save contact
        </a>
        <CardShareButton
          url={`${siteUrl()}/business/${business.slug}`}
          name={business.name}
          className="flex items-center justify-center gap-2 rounded-2xl border-2 border-indigo-200 bg-white px-3 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
        />
        <Link
          href={`/card/${business.slug}/poster`}
          className="col-span-2 flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          🖨️ Print shop poster
        </Link>
        {businessIsBookable(business) ? (
          <Link
            href={`/book/${business.slug}`}
            className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 px-3 py-3 text-sm font-bold text-white shadow-sm hover:from-rose-700 hover:to-pink-700"
          >
            📅 Book now — {formatBookingMoney(bookingSplits(business.bookingPriceMinor, business.bookingDepositPct).depositMinor, bookingCurrency(business))} deposit
          </Link>
        ) : null}
      </div>

      {/* Vendor's referral offer — scissors-style coupon to clip */}
      {business.referralOffer ? (
        <div className="relative mt-6 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 px-4 py-3">
          <div className="absolute -top-3 left-4 flex items-center gap-1.5 bg-amber-50 px-2">
            <span aria-hidden>✂️</span>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-700">
              Clip this coupon
            </span>
          </div>
          <p className="mt-1 text-center text-sm font-extrabold text-slate-900">
            {business.referralOffer}
          </p>
          <p className="mt-1 text-center text-[11px] font-semibold text-amber-700">
            Show this card or mention GoDesi at {business.name} to redeem
          </p>
        </div>
      ) : null}

      {/* Anil's profile promotes his GoDesi course catalog */}
      {`/b/${business.slug}` === AUTHOR_PROFILE_HREF ? (
        <Link
          href="/course"
          className="group mt-6 block rounded-2xl border border-slate-800 bg-slate-900 p-4 text-white shadow transition hover:shadow-lg"
        >
          <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">
            GoDesi Courses
          </p>
          <p className="mt-1 text-sm font-black leading-tight">
            📚 {business.name.split(" ")[0]}&apos;s courses — online income,
            real estate, insurance &amp; more
          </p>
          <p className="mt-1 text-xs text-slate-300">
            20 short courses · $9 each · taught by {business.name}
          </p>
          <p className="mt-2 text-xs font-bold text-amber-400 group-hover:underline">
            Browse the catalog →
          </p>
        </Link>
      ) : null}

      {/* Lead capture — a booking request on performer listings */}
      <div
        id={quoteId}
        className="scroll-mt-24 rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-amber-50 to-white p-4 shadow-sm"
      >
        <h2 className="text-center text-sm font-bold text-slate-900">
          {isMusic
            ? `📅 Book ${business.name}`
            : contactVisible
              ? `Share your card with ${business.name}`
              : `📩 Request a Quote from ${business.name}`}
        </h2>
        <p className="mt-1 text-center text-xs text-slate-500">
          {isMusic
            ? "Tell them your event date and details — they'll get in touch."
            : contactVisible
              ? "Leave your details and they'll get in touch."
              : "Send your inquiry here — GoDesi Concierge routes it to the business or matches you with responsive local providers."}
        </p>
        <div className="mt-3">
          <CardLeadForm
            slug={business.slug}
            submitLabel={isMusic ? "Send booking request" : undefined}
            pendingLabel={isMusic ? "Sending…" : undefined}
          />
        </div>
      </div>
    </>
  );

  /** Address + free OpenStreetMap — sits inside the header card, right side.
   *  No street address? The town still gets a map pin. */
  const locationBlock =
    business.address || business.mapsUrl || business.city ? (
      <div className="biz-head-map min-w-0">
        <h2 className="mb-2 text-sm font-bold text-slate-700">📍 Location</h2>
        {business.address ? (
          <p className="mb-2 text-xs text-slate-600">{business.address}</p>
        ) : (
          <p className="mb-2 text-xs text-slate-600">
            {business.city}
            {business.state ? `, ${business.state}` : ""}
          </p>
        )}
        <MapEmbed
          parts={[business.address, business.city, business.state]}
          title={business.name}
        />
        {business.mapsUrl ? (
          <a
            href={business.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-block text-xs font-semibold text-indigo-600"
          >
            Open in Google Maps
          </a>
        ) : null}
      </div>
    ) : null;

  return (
    <div className="flex items-start gap-6">
      <div className="min-w-0 flex-1 space-y-5">
        <TrackVisit
          slug={business.slug}
          fromQr={searchParams.src === "qr"}
          source={searchParams.src === "sponsor" ? "sponsor" : undefined}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />

        <CardSearchStrip categories={categories} />

        <RecentStrip />

        {isOwner ? <CardCompleteness business={business} /> : null}

        {business.status !== "APPROVED" ? (
          <Alert tone="info">
            This listing is {business.status.toLowerCase()} — it is reachable by
            direct link and QR, but does not appear in search yet.
          </Alert>
        ) : null}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-5">
          <Card className="biz-head">
            {/* eslint-disable-next-line @next/next/no-img-element -- member-supplied URL */}
            <img
              src={listingCover(business)}
              alt={`${business.name} cover photo`}
              className="-mx-5 -mt-5 mb-4 h-36 w-[calc(100%+2.5rem)] max-w-none rounded-t-2xl object-cover sm:h-52"
            />
            {/* The map floats beside the name row only when the card is wide
                enough (globals.css .biz-head); the text below wraps around and
                under it, so neither side leaves an empty strip. */}
            <div className="biz-head-body">
            {locationBlock}
            <div className="biz-head-name flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex items-center gap-3 sm:block">
                <div className="relative shrink-0">
                  <LogoTile
                    name={business.name}
                    icon={business.categoryRef?.icon}
                    imageUrl={business.logoUrl}
                    categorySlug={business.categorySlug}
                    className={`h-20 w-20 ${
                      ownerPlan === "PREMIUM" || businessElite
                        ? "ring-4 ring-amber-400 ring-offset-2"
                        : ""
                    }`}
                    emojiClassName="text-4xl"
                  />
                  {businessElite ? (
                    <Link
                      href={`/desi-elite/${businessElite.slug}`}
                      title="GoDesi Elite · Desi Who's Who"
                      aria-label="GoDesi Elite profile"
                      className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 via-yellow-400 to-orange-500 text-sm text-white shadow-md ring-2 ring-white transition hover:scale-110"
                    >
                      ⭐
                    </Link>
                  ) : null}
                </div>
                {businessElite ||
                (business.owner?.username && !business.owner.personalProfileHidden) ? (
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:hidden">
                    {businessElite ? (
                      <Link
                        href={`/desi-elite/${businessElite.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-3 py-1.5 text-xs font-black text-white shadow-sm hover:brightness-105"
                      >
                        ⭐ GoDesi Elite Member →
                      </Link>
                    ) : null}
                    {business.owner?.username && !business.owner.personalProfileHidden ? (
                      <Link
                        href={`/${business.owner.username}`}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        👤 {business.owner.name} →
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="min-w-0 break-words text-2xl font-bold">{business.name}</h1>
                <StaffEditLink href={`/admin/business/${business.slug}`} />
                {isOwner ? (
                  <Link
                    href="/dashboard/profile"
                    className="rounded-lg bg-indigo-600 px-2 py-1 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    ✏️ Edit my card
                  </Link>
                ) : null}
                <span title="This is a business profile. On GoDesi, owners can keep their personal profile hidden.">
                  <Badge tone="indigo">🏢 Business profile</Badge>
                </span>
                {ownerPlan !== "FREE" ? (
                  <Badge tone="indigo">{PLANS[ownerPlan].name}</Badge>
                ) : null}
                {business.owner ? (
                  <FoundingBadge number={business.owner.foundingNumber} />
                ) : (
                  <Badge tone="slate">Unclaimed</Badge>
                )}
                {businessElite ? (
                  <Link
                    href={`/desi-elite/${businessElite.slug}`}
                    className="hidden items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-2.5 py-0.5 text-xs font-black text-white shadow-sm hover:brightness-105 sm:inline-flex"
                  >
                    ⭐ GoDesi Elite Member →
                  </Link>
                ) : (
                  <Link
                    href={`/desi-elite/apply?nominate=other&name=${encodeURIComponent(
                      business.owner?.name ?? business.name,
                    )}&business=${encodeURIComponent(business.name)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    🏆 Nominate for GoDesi Elite →
                  </Link>
                )}
                {business.owner?.username && !business.owner.personalProfileHidden ? (
                  <Link
                    href={`/${business.owner.username}`}
                    className="hidden items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:inline-flex"
                  >
                    👤 {business.owner.name} →
                  </Link>
                ) : null}
                {business.profileType === "PROFESSIONAL" ? (
                  <Badge tone="green">Professional</Badge>
                ) : null}
                {business.featured ? (
                  <Badge tone="amber">Featured</Badge>
                ) : null}
              </div>
              <p className="text-slate-600">
                {business.category} ·{" "}
                <PlaceLink
                  city={business.city}
                  state={business.state}
                  country={business.country}
                />
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {isOfficialPhotographer(business.slug) ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-gradient-to-r from-amber-50 to-indigo-50 px-3 py-0.5 text-xs font-extrabold text-indigo-900 shadow-sm">
                    📸 {OFFICIAL_PHOTOGRAPHER.title}
                  </span>
                ) : null}
                {(() => {
                  // "#VendorName" → /trending shows every mention of the business.
                  const tag = business.name
                    .replace(/[^a-zA-Z0-9 ]/g, "")
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 3)
                    .join("")
                    .slice(0, 24);
                  return tag ? (
                    <Link
                      href={`/trending?tag=${encodeURIComponent(`#${tag}`)}`}
                      className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-800"
                    >
                      🏷️ #{tag}
                    </Link>
                  ) : null;
                })()}
                {business.city ? (
                    <Link
                      href={`/city/${citySlug(business.city)}`}
                      className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                    >
                      📍 {business.city}
                    </Link>
                  ) : null}
                  {business.state ? (
                    <Link
                      href={`/search?state=${encodeURIComponent(business.state)}`}
                      className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800"
                    >
                      🗺️ {business.state}
                    </Link>
                  ) : null}
                  {business.categoryRef ? (
                    <>
                      <Link
                        href={`/categories/${business.categoryRef.slug}`}
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${softFor(business.categoryRef.color)}`}
                      >
                        {business.categoryRef.icon} {business.categoryRef.name}
                      </Link>
                  {business.subcategoryRef ? (
                    <Link
                      href={`/categories/${business.subcategoryRef.slug}`}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${softFor(business.categoryRef.color)}`}
                    >
                      {business.subcategoryRef.name}
                    </Link>
                  ) : null}
                  {extraCategories.map((extra) => (
                    <Link
                      key={extra.slug}
                      href={`/categories/${extra.slug}`}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${softFor(business.categoryRef?.color ?? "indigo")}`}
                    >
                      {extra.name}
                    </Link>
                  ))}
                    </>
                  ) : null}
              </div>
              <div className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                <Stars rating={rating} />
                <span>
                  {reviewCount
                    ? `${rating.toFixed(1)} (${reviewCount} reviews)`
                    : "No reviews yet"}
                </span>
              </div>
            </div>
            </div>
            <div className="biz-head-rest min-w-0">
              {description ? (
                <p className="mt-3 whitespace-pre-line break-words text-slate-700">
                  <LinkedText
                    text={description}
                    exclude={[
                      business.categorySlug && `/categories/${business.categorySlug}`,
                      business.subcategorySlug &&
                        `/categories/${business.subcategorySlug}`,
                    ]}
                  />
                </p>
              ) : null}

              {picks.specialties.length ? (
                <div className="mt-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    {specialtySet(business.subcategorySlug)?.title ??
                      "Services"}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {business.featuredSpecialty ? (
                      <Link
                        href={specialtyTagHref(
                          business.featuredSpecialty,
                          business.subcategorySlug,
                        )}
                        className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-200"
                      >
                        ⭐ {business.featuredSpecialty}
                      </Link>
                    ) : null}
                    {picks.specialties
                      .filter((item) => item !== business.featuredSpecialty)
                      .map((item) => (
                        <Link
                          key={item}
                          href={specialtyTagHref(item, business.subcategorySlug)}
                          className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
                        >
                          {item}
                        </Link>
                      ))}
                  </div>
                </div>
              ) : null}

              {business.vehicle ? (
                <div className="mt-3 rounded-2xl border border-lime-300 bg-lime-50/60 p-4">
                  <h2 className="text-sm font-bold text-lime-900">
                    Vehicle details
                  </h2>
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-slate-700 sm:grid-cols-3">
                    {[
                      ["Type", business.vehicle.vehicleType],
                      [
                        "Make & model",
                        `${business.vehicle.make} ${business.vehicle.model}`,
                      ],
                      ["Year", String(business.vehicle.year)],
                      [
                        "Mileage",
                        business.vehicle.mileage === null
                          ? null
                          : `${business.vehicle.mileage.toLocaleString()} ${business.vehicle.mileageUnit}`,
                      ],
                      ["Fuel", business.vehicle.fuelType],
                      ["Transmission", business.vehicle.transmission],
                      ["Ownership", business.vehicle.ownership],
                      ["Condition", business.vehicle.condition],
                      [
                        "Price",
                        business.vehicle.price === null
                          ? null
                          : `${business.vehicle.currency === "INR" ? "₹" : "$"}${business.vehicle.price.toLocaleString()}${business.vehicle.negotiable ? " (negotiable)" : ""}`,
                      ],
                    ]
                      .filter((row): row is [string, string] => Boolean(row[1]))
                      .map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-xs font-semibold text-lime-900/70">
                            {label}
                          </dt>
                          <dd className="font-semibold">{value}</dd>
                        </div>
                      ))}
                  </dl>
                  {business.vehicle.features.length ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {business.vehicle.features.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-lime-900"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {business.vehicle.documents.length ? (
                    <p className="mt-2 text-xs font-semibold text-lime-900">
                      ✅ {business.vehicle.documents.join(" · ")}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {picks.serviceOptions.length ||
              business.priceFrom ||
              business.priceHourly ||
              business.priceExtra ||
              business.availability ? (
                <div className="mt-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
                  <h2 className="text-sm font-bold text-violet-900">
                    Service details
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {business.verifiedProvider ? (
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                        ✅ Verified provider
                      </span>
                    ) : null}
                    {picks.serviceOptions.map((option) => (
                      <Link
                        key={option}
                        href={`/categories/${business.subcategorySlug}?opt=${encodeURIComponent(option)}`}
                        className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-violet-800 hover:bg-violet-100"
                      >
                        {option}
                      </Link>
                    ))}
                  </div>
                  <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm text-slate-700 sm:grid-cols-2">
                    {[
                      // Skip when "Packages from" below already shows this same price.
                      [
                        "Starting price",
                        business.priceFrom &&
                        business.startingPrice !== null &&
                        plainAmount(business.priceFrom) === business.startingPrice
                          ? null
                          : business.priceFrom,
                        true,
                      ],
                      ["Per hour", business.priceHourly, true],
                      ["Home visit extra", business.priceExtra, true],
                      ["Availability", business.availability, false],
                    ]
                      .filter((row): row is [string, string, boolean] => Boolean(row[1]))
                      .map(([label, value, isPrice]) => {
                        // Rates only carry a currency when a marketplace price set one.
                        const amount =
                          isPrice && business.priceCurrency ? plainAmount(value) : null;
                        return (
                          <div key={label}>
                            <dt className="text-xs font-semibold text-violet-900/70">
                              {label}
                            </dt>
                            <dd>
                              {amount !== null ? (
                                <Money value={amount} currency={business.priceCurrency ?? "USD"} />
                              ) : (
                                value
                              )}
                            </dd>
                          </div>
                        );
                      })}
                  </dl>
                </div>
              ) : null}

              {business.certifications.length ||
              business.licenseNumber ||
              business.feeStructure ||
              business.carriers ||
              business.yearsExperience !== null ? (
                <div className="mt-3 space-y-1 text-sm text-slate-700">
                  {business.yearsExperience !== null ? (
                    <p>
                      <span className="font-semibold">Experience:</span>{" "}
                      {business.yearsExperience} years
                    </p>
                  ) : null}
                  {business.licenseNumber ? (
                    <p>
                      <span className="font-semibold">Licence:</span>{" "}
                      {business.licenseNumber}
                    </p>
                  ) : null}
                  {business.certifications.length ? (
                    <p>
                      <span className="font-semibold">Certifications:</span>{" "}
                      {business.certifications.join(", ")}
                    </p>
                  ) : null}
                  {business.feeStructure ? (
                    <p>
                      <span className="font-semibold">Fees:</span>{" "}
                      {business.feeStructure}
                    </p>
                  ) : null}
                  {business.carriers ? (
                    <p>
                      <span className="font-semibold">Carriers:</span>{" "}
                      {business.carriers}
                    </p>
                  ) : null}
                  <p className="text-xs text-slate-500">
                    {disclaimerFor(business.subcategorySlug)}
                  </p>
                </div>
              ) : null}

              {videos.length ? (
                <div
                  className={`mt-3 grid gap-3 ${videos.length > 1 ? "sm:grid-cols-2" : ""}`}
                >
                  {videos.map((video) => (
                    <VideoEmbed key={video} url={video} title={business.name} />
                  ))}
                </div>
              ) : null}

              {playlistUrl ? (
                <div className="mt-3">
                  <PlaylistGallery
                    url={playlistUrl}
                    owner={business.name}
                    limit={playlistVideoLimit(business.owner)}
                  />
                </div>
              ) : null}

              {isOwner && mediaHidden ? (
                <Link
                  href="/pricing"
                  className="mt-3 block rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                >
                  🔒 Your Google Photos album or YouTube playlist is saved but
                  hidden. Go Pro to show it to everyone →
                </Link>
              ) : null}

              {isOwner &&
              (playlistUrl || albumUrl) &&
              playlistVideoLimit(business.owner) !== null ? (
                <Link
                  href={MEDIA_UPGRADE_HREF}
                  className="mt-3 block rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                >
                  🔓 Free plan: your card shows {albumPhotoLimit(business.owner)}{" "}
                  photos from your Google Photos album and the{" "}
                  {playlistVideoLimit(business.owner)} newest videos from your
                  YouTube playlist. Upgrade to Featured for $
                  {MEDIA_UPGRADE_PRICE_USD} a year to show every photo and the
                  whole playlist →
                </Link>
              ) : null}

              {albumUrl ? (
                <div className="mt-3">
                  <PhotoAlbumGallery
                    url={albumUrl}
                    heading="Photos"
                    limit={albumPhotoLimit(business.owner)}
                  />
                </div>
              ) : null}

              {pinterestGalleryUrl ? (
                <div className="mt-3">
                  <PinterestGallery
                    url={pinterestGalleryUrl}
                    heading="Pinterest Gallery"
                    limit={12}
                  />
                </div>
              ) : null}

              {isOwner && pinterestGalleryLocked ? (
                <Link
                  href="/pricing"
                  className="mt-3 block rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                >
                  🔒 Premium feature: Upgrade to Premium to pull your Pinterest
                  pins into a live photo grid on your GoDesi page →
                </Link>
              ) : null}

              {business.startingPrice !== null || business.customQuote ? (
                <p className="mt-3 text-sm font-bold text-emerald-700">
                  {business.startingPrice !== null ? (
                    <>
                      Packages from{" "}
                      <Money
                        value={business.startingPrice}
                        currency={business.priceCurrency ?? "USD"}
                      />
                    </>
                  ) : (
                    "Custom quote for every booking"
                  )}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                {business.owner ? (
                  <PostedBy user={business.owner} prefix="Listed by" />
                ) : (
                  <p className="text-sm text-slate-500">Not claimed yet</p>
                )}
                <ShareButtons
                  url={`${siteUrl()}/business/${business.slug}`}
                  title={business.name}
                  heading="Share me"
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {!contactVisible ? (
                  <div className="w-full rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-left">
                    <p className="text-xs font-bold text-indigo-950">
                      Want pricing or availability from {business.name}?
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Direct phone/email unlock once the owner claims this page
                      — send a quote request below and GoDesi Concierge will
                      follow up for free.
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <a
                        href="#request-quote-mobile"
                        className="inline-flex items-center rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 lg:hidden"
                      >
                        📩 Request a Quote / Callback
                      </a>
                      <a
                        href="#request-quote-desktop"
                        className="hidden items-center rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 lg:inline-flex"
                      >
                        📩 Request a Quote / Callback
                      </a>
                      <Link
                        href={`/leads/new?q=${encodeURIComponent(business.name)}&city=${encodeURIComponent(business.city)}`}
                        className="inline-flex items-center rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                      >
                        ✨ Post a Service Request (Free)
                      </Link>
                    </div>
                  </div>
                ) : null}
                {contactVisible && business.whatsappNumber ? (
                  <WhatsAppButton
                    slug={business.slug}
                    href={whatsappLink(
                      business.whatsappNumber,
                      `Hi ${business.name}, I found you on Godesi.`,
                    )}
                    label="Chat with me on WhatsApp"
                    nudge="👋 Say hi!"
                  />
                ) : null}
                {contactVisible && business.phone ? (
                  <a
                    href={`tel:${business.phone}`}
                    className="inline-flex items-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"
                  >
                    Call {business.phone}
                  </a>
                ) : null}
                {contactVisible && business.publicEmail ? (
                  <a
                    href={`mailto:${business.publicEmail}`}
                    className="inline-flex items-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"
                  >
                    Email
                  </a>
                ) : null}
              </div>
              {BUSINESS_SOCIALS.some(({ key }) => business[key]) ? (
                <div className="mt-4">
                  <IconHeading icon="👀">See me on social media</IconHeading>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {BUSINESS_SOCIALS.map(({ key, label, icon }) => {
                      if (!business[key]) return null;
                      const brand = SOCIAL_ICON_STYLES[key];
                      return (
                        <a
                          key={key}
                          href={business[key] as string}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={label}
                          aria-label={label}
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold leading-none hover:brightness-110 ${brand?.style ?? "border border-slate-300 bg-white"}`}
                        >
                          <span aria-hidden>{brand?.glyph ?? icon}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
            </div>
          </Card>

          {showGoldBar ? (
            <Card id="gold-price" className="border-amber-300 bg-gradient-to-br from-amber-50 to-yellow-50">
              <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold">🪙 Today&apos;s gold price at {business.name}</h2>
                  <p className="text-sm text-slate-600">
                    Price for a 1 oz gold bar, updated by the store every morning. Call or visit to buy.
                  </p>
                  {contactVisible && business.phone ? (
                    <a href={`tel:${business.phone}`} className="inline-block font-semibold text-amber-800 underline">
                      📞 {business.phone}
                    </a>
                  ) : null}
                  {isOwner || viewer?.role === "ADMIN" ? (
                    <Link href={isOwner ? "/dashboard/deals" : "#deals"} className="block text-sm font-semibold text-indigo-700 hover:underline">
                      Update today&apos;s price →
                    </Link>
                  ) : null}
                </div>
                <GoldBarPrice
                  cents={goldDeal?.goldPriceCents ?? null}
                  updatedAt={goldDeal?.goldPriceUpdatedAt ?? null}
                  size="lg"
                />
              </div>
            </Card>
          ) : null}

          {relatedBlogLinks.length ? (
            <Card id="featured-articles" className="border-indigo-200 bg-indigo-50/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  📝 Featured Articles &amp; Blog Stories ({relatedBlogLinks.length})
                </h2>
                <Link
                  href="/blog"
                  className="text-xs font-bold text-indigo-700 underline"
                >
                  All GoDesi Blog →
                </Link>
              </div>
              <div className="mt-3 space-y-2.5">
                {relatedBlogLinks.map((article) => (
                  <Link
                    key={article.href}
                    href={article.href}
                    className="block rounded-xl border border-indigo-200/80 bg-white p-3 transition hover:border-indigo-400"
                  >
                    <span className="inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-800">
                      {article.badge}
                    </span>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {article.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                      {article.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}

          {businessBanners.length ? (
            <Card id="custom-banners" className="border-amber-200 bg-gradient-to-br from-amber-50/60 via-white to-rose-50/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  🎨 Custom Banners Designed on GoDesi ({businessBanners.length})
                </h2>
                <a
                  href="tel:+17328778585"
                  className="text-xs font-bold text-indigo-700 underline"
                >
                  Need banners? Call (732) 877-8585
                </a>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {businessBanners.map((b) => (
                  <a
                    key={b.id}
                    href={b.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition hover:border-amber-400"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.imageUrl}
                      alt={b.title}
                      loading="lazy"
                      className="max-h-44 w-full rounded-lg object-contain"
                    />
                    <p className="mt-1.5 truncate text-[11px] font-semibold text-slate-600 group-hover:text-slate-900">
                      {b.slot} · {b.title}
                    </p>
                  </a>
                ))}
              </div>
            </Card>
          ) : null}

          {/* Card face + tools under the info on phones */}
          <div className="space-y-4 lg:hidden">{renderCardColumn("request-quote-mobile")}</div>

        {feedItems.length ? (
          <Card id="latest">
            <h2 className="mb-3 text-lg font-bold">
              📰 Latest from {business.name}
            </h2>
            <ul className="space-y-3">
              {feedItems.map((item) => (
                <li key={item.link}>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener"
                    className="font-semibold text-indigo-700 hover:underline"
                  >
                    {item.title}
                  </a>
                  {item.publishedAt ? (
                    <p className="text-xs text-slate-500">
                      {new Date(item.publishedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  ) : null}
                  {item.summary ? (
                    <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">
                      {item.summary}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
            <Link
              href="/automated-content"
              className="mt-4 block rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm font-semibold text-indigo-800 hover:bg-indigo-100"
            >
              🔄 Want automated content from your website on your GoDesi card? See how →
            </Link>
          </Card>
        ) : null}

        {linkedEvents.length ? (
          <Card id="events">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">🎟️ Events &amp; activities</h2>
              <Link
                href={`/events?venue=${encodeURIComponent(business.name)}`}
                className="text-sm font-semibold text-indigo-700 hover:underline"
              >
                All events →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {[...upcomingEvents, ...pastEvents].map((event) => (
                <EventCard key={event.id} event={event} variant="tile" />
              ))}
            </div>
          </Card>
        ) : null}

        {business.deals.length || isOwner || viewer?.role === "ADMIN" ? (
          <Card id="deals">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">🏷️ Deals &amp; offers</h2>
              {isOwner ? (
                <Link
                  href="/dashboard/deals"
                  className="text-sm font-semibold text-indigo-700 hover:underline"
                >
                  {business.deals.length ? "Manage deals" : "Post a deal →"}
                </Link>
              ) : null}
            </div>
            {isJeweler && viewer?.role === "ADMIN" && !isOwner ? (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="mb-2 text-sm font-semibold text-amber-900">
                  🪙 Admin: today&apos;s gold price for this jeweler
                </p>
                <GoldPriceForm businessId={business.id} />
              </div>
            ) : null}
            {business.deals.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {business.deals.map((deal) => (
                  <DealCard
                    key={deal.id}
                    title={deal.title}
                    details={
                      deal.details
                        ? contactVisible
                          ? deal.details
                          : maskContactDetails(deal.details)
                        : null
                    }
                    code={deal.code}
                    linkUrl={deal.linkUrl}
                    expiresAt={deal.expiresAt}
                    goldPriceCents={isJeweler ? deal.goldPriceCents : null}
                    goldPriceUpdatedAt={isJeweler ? deal.goldPriceUpdatedAt : null}
                    imageUrl={deal.imageUrl}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Only you can see this: post an offer for GoDesi visitors and it
                shows here and on godesi.com/deals.
              </p>
            )}
          </Card>
        ) : null}

        {!business.owner ? (
          <Card className="space-y-3 border-amber-200 bg-amber-50">
            <p className="text-sm text-amber-900">
              🏷️ This is a starter listing — nobody has claimed it yet. If you
              run {business.name}, claim it to add photos, packages, WhatsApp
              and your contact details.
            </p>
            {business.source === "osm" ? (
              <p className="text-xs text-amber-800">
                Basic details from{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  OpenStreetMap contributors
                </a>{" "}
                (ODbL).
              </p>
            ) : null}
            {business.sourceUrl ? (
              <p className="text-xs text-amber-800">
                Listed from{" "}
                <a
                  href={business.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="underline"
                >
                  a public page
                </a>
                . Claiming replaces these basics with your own.
              </p>
            ) : null}
            {(business.state ?? "").toUpperCase() === "NJ" &&
            !(business.featuredUntil && business.featuredUntil > new Date()) ? (
              <p className="text-xs text-amber-800">
                Local NJ business?{" "}
                <Link href={localFeaturePath(business.slug)} className="font-semibold underline">
                  Pay what you want (from ${LOCAL_FEATURE_MIN_USD}) to be featured for a year
                </Link>{" "}
                and support GoDesi&apos;s New Year&apos;s Eve party.
              </p>
            ) : null}
            <ClaimSteps signedIn={!!viewer} slug={business.slug} />
            {viewer ? (
              <ClaimBusinessForm
                businessId={business.id}
                open={searchParams.claim === "1"}
              />
            ) : (
              <LinkButton href={`/login?next=/business/${business.slug}?claim=1`}>
                Sign in to claim this business
              </LinkButton>
            )}
          </Card>
        ) : null}

        {!paidContact && (business.phone || business.publicEmail) ? (
          <Card className="flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50">
            <p className="text-sm text-amber-900">
              {business.owner
                ? "📞 Pro and Featured members can show their phone and email here, and switch them off again whenever they like. Meanwhile you can chat on WhatsApp."
                : `📞 Contact details are hidden. We hold a phone number and email for ${business.name} but we only show them once the owner has claimed this page — claim it to put your number and email up.`}
            </p>
            {isOwner ? (
              <LinkButton href="/dashboard/profile">
                {business.hideContact
                  ? "Show my contact"
                  : "Upgrade to show contact"}
              </LinkButton>
            ) : null}
          </Card>
        ) : null}

        {isAgent && business.agentProfile ? (
          <div className="space-y-5">
            <AgentDetails
              profile={business.agentProfile}
              reviews={business.reviews}
            />
          </div>
        ) : null}

        {isAgent && isOwner && !business.agentProfile ? (
          <Card className="border-indigo-200 bg-indigo-50">
            <p className="text-sm text-indigo-900">
              Add your licence, service areas, specialties and closed sales so
              buyers can see you know their area.
            </p>
            <LinkButton href="/dashboard/agent" className="mt-2">
              Complete my agent profile
            </LinkButton>
          </Card>
        ) : null}

        {isAgent && agentListings.length ? (
          <Card>
            <h2 className="mb-3 text-lg font-bold">Available listings</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {agentListings.map((listing) => (
                <Link
                  key={listing.id}
                  href={`/listings/${listing.slug}`}
                  className="rounded-2xl border border-slate-200 p-3 transition hover:border-indigo-300 hover:bg-indigo-50/50"
                >
                  <p className="font-semibold text-slate-900">
                    {listing.title}
                  </p>
                  <p className="text-sm text-emerald-700">
                    {priceLabel(listing)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {listing.city}
                    {listing.area ? ` · ${listing.area}` : ""}
                  </p>
                </Link>
              ))}
            </div>
          </Card>
        ) : null}

        <div className="space-y-5">
            {business.packages.length ? (
              <Card>
                <h2 className="mb-3 text-lg font-bold">Packages & pricing</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {business.packages.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-rose-50 p-4"
                    >
                      <p className="font-bold">{item.name}</p>
                      <p className="text-xl font-black text-emerald-700">
                        <Money value={item.price} currency={item.currency} />
                      </p>
                      {item.description ? (
                        <p className="mt-1 text-sm text-slate-600">
                          {item.description}
                        </p>
                      ) : null}
                      {item.includes ? (
                        <ul className="mt-2 space-y-0.5 text-sm text-slate-600">
                          {item.includes
                            .split("\n")
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .map((line) => (
                              <li key={line}>✓ {line}</li>
                            ))}
                        </ul>
                      ) : null}
                      {item.linkUrl?.startsWith("/") &&
                      !item.linkUrl.startsWith("//") ? (
                        <LinkButton href={item.linkUrl} className="mt-3">
                          Order now →
                        </LinkButton>
                      ) : null}
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}

            {business.media.length ? (
              <Card>
                <h2 className="mb-3 text-lg font-bold">Gallery</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {business.media.map((item) =>
                    item.type === "VIDEO" ? (
                      <video
                        key={item.id}
                        src={item.url}
                        controls
                        className="h-48 w-full rounded-xl bg-black object-cover"
                      />
                    ) : (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener"
                        title="View full size"
                        className="relative block h-48 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt=""
                          aria-hidden
                          loading="lazy"
                          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-lg"
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.caption ?? business.name}
                          loading="lazy"
                          className="relative h-full w-full object-contain"
                        />
                        <GodesiMark />
                      </a>
                    ),
                  )}
                </div>
              </Card>
            ) : null}

            <div id="review" className="scroll-mt-24" />
            <Card>
              <h2 className="mb-3 text-lg font-bold">
                Reviews {reviewCount ? `(${reviewCount})` : ""}
              </h2>
              <div className="space-y-4">
                {business.reviews.length ? (
                  business.reviews.map((review) => (
                    <div
                      key={review.id}
                      className="border-b border-slate-100 pb-3 last:border-0"
                    >
                      <div className="flex items-center gap-2">
                        <Stars rating={review.rating} />
                        <span className="text-sm font-semibold">
                          {review.authorName}
                        </span>
                        <span className="text-xs text-slate-400">
                          {review.createdAt.toLocaleDateString("en-IN")}
                        </span>
                      </div>
                      {review.comment ? (
                        <p className="mt-1 text-sm text-slate-700">
                          {review.comment}
                        </p>
                      ) : null}
                      {reviewSourceLabel(review.source) ? (
                        <p className="mt-1 text-xs text-slate-400">
                          {reviewSourceLabel(review.source)}
                        </p>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">
                    Be the first to leave a review.
                  </p>
                )}
              </div>

              {!isOwner ? (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <h3 className="mb-3 font-semibold">Leave a review</h3>
                  {sponsorCodes.length ? (
                    <p className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                      🎟️ Post a review and get{" "}
                      {sponsorCodes
                        .map((c) => `${c.label} for ${c.eventTitle}`)
                        .join(", ")}
                      . The code shows here right after you post and is emailed
                      to you. Good or bad, any honest review gets it.
                    </p>
                  ) : null}
                  {viewer ? (
                    <ReviewForm
                      businessId={business.id}
                      defaultName={viewer.name}
                      detailed={isAgent}
                    />
                  ) : (
                    <div className="space-y-2">
                      <p className="text-sm text-slate-600">
                        Reviews run under a real Godesi account, so businesses
                        are not judged by anonymous strangers.
                      </p>
                      <LinkButton href={`/login?next=/business/${business.slug}`}>
                        Sign in to review
                      </LinkButton>
                    </div>
                  )}
                </div>
              ) : null}
            </Card>
          </div>
          </div>

          {/* Desktop right rail — the digital card and all its tools. It
              stretches to the main column's height and the banners below
              fill exactly the space left, so neither column ends in a gap. */}
          <div className="hidden min-w-0 flex-col gap-4 self-stretch lg:flex [&>*]:shrink-0">
            {renderCardColumn("request-quote-desktop")}

            {isOwner ? (
              <Card>
                <h2 className="font-bold">Show it off on your website 🏅</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Paste this badge on your own site — customers can jump
                  straight to your Godesi page.
                </p>
                <div className="mt-3">
                  <BadgeEmbed listingUrl={`${siteUrl()}/business/${business.slug}`} />
                </div>
              </Card>
            ) : null}

            {isOwner ? (
              <Card>
                <p className="text-sm text-slate-600">This is your card.</p>
                <Link
                  href="/dashboard"
                  className="mt-2 inline-block text-sm font-semibold text-indigo-600"
                >
                  Go to dashboard →
                </Link>
              </Card>
            ) : null}

            {/* Rotating 320x100 sponsors fill the rail's empty stretch;
                start=5 picks a different slice than the left rail's set.
                Absolutely placed, so the banners never make the row taller. */}
            <div className="relative min-h-0 flex-1 !shrink">
              <div className="absolute inset-0">
                <SmallBanners embedded fill tree={false} show={5} start={5} />
              </div>
            </div>
          </div>
        </div>

        {isAgent && business.agentProfile ? (
          <SimilarAgents
            businessId={business.id}
            city={business.city}
            subcategorySlug={business.subcategorySlug ?? ""}
          />
        ) : null}

        <RecommendedLinks categorySlug={business.categoryRef?.slug ?? null} />

        <HiringChecklist />

        <MoreOnGodesi
          categorySlug={business.categoryRef?.slug ?? null}
          categoryName={business.categoryRef?.name ?? null}
          city={business.city}
          state={business.state}
          country={business.country}
          excludeBusinessId={business.id}
        />

        {thin ? null : <InlineBanner />}
      </div>

      {/* Trimmed to the main column's height: a rail taller than the page
          left a big empty gap under the content. */}
      <FitBeside
        keep={2}
        className="hidden w-[260px] shrink-0 space-y-4 lg:order-first lg:block"
      >
        <NeedHelpBox about={business.name} />
        <TrustindexBanner variant="sidebar" />
        <SidebarBanners network={!thin} />
      </FitBeside>
    </div>
  );
}
