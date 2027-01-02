import type { Metadata } from "next";
import { Fragment } from "react";
import { LinkedText } from "@/components/LinkedText";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import {
  couponTierLimits,
  describeCoupon,
  isPerSeatFixedCoupon,
  maxTicketsPerBooking,
  normalizeCouponCode,
} from "@/lib/coupons";
import {
  SINGLES_MIN_AGE,
  connectProfileHref,
  isSinglesOnly,
  singlesBlocker,
} from "@/lib/singles";
import { findVenueHall, venueHallPath, venuePath } from "@/lib/venues";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { formatMoney, formatMoneyExact, siteUrl } from "@/lib/format";
import { Money } from "@/components/Money";
import {
  formatEventDate,
  formatEventEnd,
  hasEnded,
  isPast,
  pooledSeatsLeft,
  seatsLeft,
  hidesSeatsLeft,
  tierSeatsLeft,
} from "@/lib/events";
import { TicketForm, TicketTierLink } from "@/components/forms/TicketForm";
import { NyeExtras, NyeWhatsAppGroup, isNye2027 } from "@/components/NyeExtras";
import { NyeRefundPolicy } from "@/components/NyeRefundPolicy";
import { PlaylistGallery } from "@/components/PlaylistGallery";
import { GODESI_PLAYLISTS, nyeVideosLive } from "@/lib/youtubePlaylist";
import { normalizePromoCode } from "@/lib/ambassadorPromo";
import { InContentBanner, SidebarBanners } from "@/components/Banners";
import { EventCard } from "@/components/EventCard";
import { PostedBy } from "@/components/PostedBy";
import { ShareButtons } from "@/components/ShareButtons";
import { EventComments } from "@/components/chatter/EventComments";
import { EventShareKit } from "@/components/EventShareKit";
import { AcademyEventNote } from "@/components/AcademyPromo";
import { ACADEMY, ACADEMY_ORGANIZER_IDS } from "@/lib/academy";
import { AddToCalendar } from "@/components/AddToCalendar";
import { EventEmbed } from "@/components/EventEmbed";
import { EventJumpTabs } from "@/components/EventJumpTabs";
import { EventClaimPitch } from "@/components/EventClaimPitch";
import { VideoEmbed } from "@/components/VideoEmbed";
import { EventPhotoGallery } from "@/components/EventPhotoGallery";
import { isOfficialPhotographer } from "@/lib/officialPartners";
import { eventTheme } from "@/lib/eventTheme";
import { EventPartnerProof } from "@/components/forms/EventPartnerProof";
import { Alert, Badge, Card, LinkButton } from "@/components/ui";
import {
  eventFeatureIcon,
  eventModeIcon,
  eventModeLabel,
} from "@/lib/eventOptions";
import {
  eventCategoryIcon,
  eventCategoryLabel,
  eventLanguageLabel,
} from "@/lib/eventCategories";
import { FreeRibbon } from "@/components/FreeRibbon";
import { StaffEditLink } from "@/components/StaffEditLink";
import { metaDescription, pageTitle } from "@/lib/seo";
import { platformFeePercent } from "@/lib/connect";
import { eventIsThin, robotsFor } from "@/lib/thinContent";
import { CONTENT_TTL, cachedQuery } from "@/lib/cache";
import { matchProfilesByExactName, nameKey } from "@/lib/peopleLookup";
import { EventRsvpPanel } from "@/components/EventRsvpPanel";
import { EventAttendees } from "@/components/EventAttendees";
import { MapEmbed } from "@/components/MapEmbed";
import { GodesiMark } from "@/components/GodesiMark";
import { ScrollTop } from "@/components/ScrollTop";
import { StickyTicketButton } from "@/components/StickyTicketButton";
import { DeleteEventButton } from "@/components/forms/DeleteEventButton";
import { EventSponsors } from "@/components/EventSponsors";
import { NyeMiniBlogButtons } from "@/components/NyeMiniBlogButtons";
import { NyeRaffleAndGifts } from "@/components/NyeRaffleAndGifts";
import { SponsorRequestsPanel } from "@/components/SponsorRequestsPanel";
import { sponsorsForEvent } from "@/lib/sponsors";
import {
  DAILY_BUMP_DOLLARS,
  SINGLES_927_BUMP_AT_ISO,
  SINGLES_927_BUMP_DOLLARS,
  SINGLES_927_SLUG,
  SINGLES_927_TARGET_PRICE,
  earlyExtensionInfo,
  effectiveTierPrice,
  isExtendedEarlyTier,
  tierOnSale,
  tierWindowLabel,
} from "@/lib/ticketTiers";
import { PriceIncreaseNotice } from "@/components/PriceIncreaseNotice";
import { venmoPayUrl, venmoQrDataUrl, zelleQrDataUrl } from "@/lib/offlinePay";
import { assignedBalconyPrice, parseAssignedBalconySeat } from "@/lib/balconySeats";

type SpeakerRow =
  Awaited<ReturnType<typeof loadEvent>> extends infer E
    ? E extends { speakers: (infer S)[] }
      ? S
      : never
    : never;

type SpeakerProfile = {
  href: string;
  avatarUrl: string | null;
  headline: string | null;
  /** A GoDesi Elite profile rather than a member page. */
  elite: boolean;
  /** A GoDesi Business listing (e.g. photographer, DJ company). */
  business?: boolean;
};

type Organizer = {
  name: string;
  username: string | null;
  avatarUrl: string | null;
  headline: string | null;
  emailVerifiedAt: Date | null;
  bannedAt: Date | null;
  personalProfileHidden: boolean;
} | null;

/**
 * A speaker links to the profile the organiser picked. A typed-in name links
 * to the organiser when it is their own name or handle, otherwise to a public
 * member with that name (case, spaces and punctuation ignored). A well-known
 * speaker the organiser picked links to their GoDesi Elite profile.
 */
async function withProfiles(speakers: SpeakerRow[], organizer: Organizer) {
  const unlinked = speakers
    .filter((speaker) => !speaker.user && !speaker.eliteEntry && !speaker.business)
    .map((speaker) => speaker.name);
  const byName = await matchProfilesByExactName(unlinked);
  const host =
    organizer?.username &&
    organizer.emailVerifiedAt &&
    !organizer.bannedAt &&
    !organizer.personalProfileHidden
      ? {
          href: `/${organizer.username}`,
          avatarUrl: organizer.avatarUrl,
          headline: organizer.headline,
          elite: false,
        }
      : null;
  const hostKeys = new Set(
    [nameKey(organizer?.name ?? ""), nameKey(organizer?.username ?? "")].filter(
      Boolean,
    ),
  );
  return speakers.map((speaker) => {
    let profile: SpeakerProfile | null = null;
    const linked = speaker.user;
    const elite = speaker.eliteEntry;
    const biz = speaker.business;
    if (
      linked?.username &&
      linked.emailVerifiedAt &&
      !linked.bannedAt &&
      !linked.personalProfileHidden
    ) {
      profile = {
        href: `/${linked.username}`,
        avatarUrl: linked.avatarUrl,
        headline: linked.headline,
        elite: false,
      };
    } else if (biz?.status === "APPROVED") {
      profile = {
        href: `/business/${biz.slug}`,
        avatarUrl: biz.logoUrl,
        headline: [biz.city, biz.state].filter(Boolean).join(", ") || null,
        elite: false,
        business: true,
      };
    } else if (elite?.status === "PUBLISHED") {
      profile = {
        href: `/desi-elite/${elite.slug}`,
        avatarUrl: elite.photoUrl,
        headline: elite.shortBio,
        elite: true,
      };
    } else if (host && hostKeys.has(nameKey(speaker.name))) {
      profile = host;
    } else {
      const match = byName.get(nameKey(speaker.name));
      if (match?.username) {
        profile = {
          href: `/${match.username}`,
          avatarUrl: match.avatarUrl,
          headline: match.headline,
          elite: false,
        };
      }
    }
    return { ...speaker, profile };
  });
}

export const dynamic = "force-dynamic";

async function loadEvent(slug: string) {
  return db.event.findUnique({
    where: { slug },
    include: {
      tiers: { orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { hidden: false },
        orderBy: [{ featured: "desc" }, { sortOrder: "asc" }],
      },
      speakers: {
        orderBy: { sortOrder: "asc" },
        include: {
          user: {
            select: {
              username: true,
              avatarUrl: true,
              headline: true,
              emailVerifiedAt: true,
              personalProfileHidden: true,
              bannedAt: true,
            },
          },
          eliteEntry: {
            select: {
              slug: true,
              status: true,
              photoUrl: true,
              shortBio: true,
            },
          },
          business: {
            select: {
              slug: true,
              logoUrl: true,
              city: true,
              state: true,
              status: true,
            },
          },
        },
      },
      sessions: { orderBy: { sortOrder: "asc" } },
      category: { select: { slug: true, name: true, icon: true, color: true } },
      organizer: {
        select: {
          name: true,
          username: true,
          avatarUrl: true,
          headline: true,
          emailVerifiedAt: true,
              personalProfileHidden: true,
          bannedAt: true,
        },
      },
      business: {
        select: { slug: true, name: true, logoUrl: true, city: true },
      },
      source: { select: { name: true, websiteUrl: true } },
      venueRef: { select: { id: true, slug: true, halls: true } },
      club: { select: { id: true, slug: true, name: true, visibility: true } },
      rsvps: {
        orderBy: { createdAt: "asc" },
        select: {
          answer: true,
          bringing: true,
          bringingNote: true,
          participating: true,
          amountMinor: true,
          guests: true,
          userId: true,
          user: {
            select: {
              name: true,
              username: true,
              emailVerifiedAt: true,
              personalProfileHidden: true,
              bannedAt: true,
            },
          },
        },
      },
    },
  });
}

const relatedEvents = cachedQuery(
  "event-related",
  CONTENT_TTL,
  (eventId: string, city: string, genres: string[], state: string | null) =>
    db.event.findMany({
      where: {
        status: "APPROVED",
        startsAt: { gte: new Date() },
        id: { not: eventId },
        OR: [
          { city: { equals: city, mode: "insensitive" } },
          ...(genres.length ? [{ genres: { hasSome: genres } }] : []),
          ...(state
            ? [{ state: { equals: state, mode: "insensitive" as const } }]
            : []),
        ],
      },
      orderBy: { startsAt: "asc" },
      take: 8,
      include: {
        category: { select: { name: true, icon: true, color: true } },
        tiers: {
          where: { kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR"] } },
          select: { price: true },
        },
      },
    }),
);

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const event = await loadEvent(params.slug);
  if (!event) return { title: "Event not found" };
  return {
    title: pageTitle(`${event.title} — ${event.city} tickets`),
    description: metaDescription(
      `${formatEventDate(event.startsAt, event.timeZone)} at ${event.venue}, ${event.city}. Buy tickets online and get a QR code for entry.`,
      event.description,
    ),
    robots: robotsFor(eventIsThin(event)),
    alternates: { canonical: `${siteUrl()}/events/${event.slug}` },
    openGraph: { images: event.imageUrl ? [event.imageUrl] : undefined },
  };
}

/** Silver, Gold and Platinum sponsor levels get their own colours; add-ons stay amber. */
function sponsorLevelStyle(name: string) {
  const level = /^(silver|gold|platinum)\b/i.exec(name)?.[1]?.toLowerCase();
  if (level === "platinum")
    return { card: "border-indigo-300 bg-indigo-50/70", name: "uppercase tracking-wide text-indigo-800" };
  if (level === "gold")
    return { card: "border-amber-400 bg-amber-100/70", name: "uppercase tracking-wide text-amber-800" };
  if (level === "silver")
    return { card: "border-slate-300 bg-slate-100/70", name: "uppercase tracking-wide text-slate-700" };
  return { card: "border-amber-200 bg-amber-50/60", name: "text-slate-900" };
}

const SPONSOR_LED_SCREEN_URL = "/venue/nye-2027-led-screen-ballroom.jpg";
const SPONSOR_ELITE_PROPOSAL_URL = "/advertise/proposal#premium-partnership";
const SPONSOR_SHOP_STANDEES_URL = "/marketing-shop?cat=flags";

const SPONSOR_PERK_LINK_RE =
  /(LED screen|\$2,?000 Premium Partnership|GoDesi Elite marketing|standees?|Your banner)/gi;

function sponsorPerkHref(match: string): { href: string; title: string } {
  const lower = match.toLowerCase();
  if (lower === "led screen") {
    return { href: SPONSOR_LED_SCREEN_URL, title: "View ballroom LED screen photo" };
  }
  if (lower.includes("2,000") || lower.includes("2000") || lower.includes("elite")) {
    return {
      href: SPONSOR_ELITE_PROPOSAL_URL,
      title: "View $2,000 GoDesi Elite Partnership package details",
    };
  }
  return {
    href: SPONSOR_SHOP_STANDEES_URL,
    title: "Pick standees and banners in the GoDesi Marketing Shop",
  };
}

function renderSponsorPerk(perk: string) {
  const parts: Array<{ text: string; link?: { href: string; title: string } }> = [];
  let lastIndex = 0;
  for (const match of Array.from(perk.matchAll(SPONSOR_PERK_LINK_RE))) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      parts.push({ text: perk.slice(lastIndex, idx) });
    }
    parts.push({ text: match[0], link: sponsorPerkHref(match[0]) });
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < perk.length) {
    parts.push({ text: perk.slice(lastIndex) });
  }
  if (parts.length === 0) return perk;
  return parts.map((part, i) =>
    part.link ? (
      <a
        key={i}
        href={part.link.href}
        target="_blank"
        rel="noopener noreferrer"
        title={part.link.title}
        className="font-semibold text-amber-800 underline decoration-amber-500 underline-offset-2 hover:text-amber-950"
      >
        {part.text}
      </a>
    ) : (
      <Fragment key={i}>{part.text}</Fragment>
    ),
  );
}

export default async function EventPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { error?: string; promo?: string; comp?: string; coupon?: string; pushed?: string };
}) {
  const event = await loadEvent(params.slug);
  if (!event || event.status === "REJECTED") notFound();

  const user = await getCurrentUser();
  const ambassadorCode = normalizePromoCode(searchParams.promo) ?? undefined;
  const singlesOnly = isSinglesOnly(event);
  const singlesProfile =
    singlesOnly && user
      ? await db.meetupProfile.findUnique({
          where: { userId: user.id },
          select: { marital: true, status: true, adultConfirmedAt: true, age: true },
        })
      : null;
  const singlesBlock = singlesOnly && user ? singlesBlocker(singlesProfile) : null;
  const speakers = await withProfiles(event.speakers, event.organizer);
  const profileFor = (name: string | null) =>
    name
      ? (speakers.find((speaker) => nameKey(speaker.name) === nameKey(name))
          ?.profile ?? null)
      : null;
  const isOwnerOrDesk = Boolean(
    user && (user.id === event.organizerId || can(user, "events")),
  );
  const allSponsors = await sponsorsForEvent(event.id, !isOwnerOrDesk);
  const sponsors = allSponsors.filter(
    (sponsor) => sponsor.status === "APPROVED",
  );
  const organizerJobs =
    event.startsAt > new Date()
      ? await db.job.findMany({
          where: {
            posterId: event.organizerId,
            status: "OPEN",
            category: "events",
            ...(event.city
              ? { city: { contains: event.city, mode: "insensitive" } }
              : {}),
          },
          orderBy: { createdAt: "desc" },
          take: 4,
          select: {
            id: true,
            slug: true,
            title: true,
            description: true,
            city: true,
            openings: true,
          },
        })
      : [];
  const clubMembership =
    user && event.club
      ? await db.clubMember.findUnique({
          where: { clubId_userId: { clubId: event.club.id, userId: user.id } },
          select: { role: true, status: true },
        })
      : null;
  const rsvpOpen =
    Boolean(event.club) ||
    event.bringOptions.length > 0 ||
    event.participateOptions.length > 0 ||
    event.contributionMode !== "NONE";
  const canRsvp = event.club ? clubMembership?.status === "ACTIVE" : true;
  const rsvpRows = event.rsvps.map((r) => ({
    ...r,
    user: {
      name: r.user.name,
      username:
        r.user.username && r.user.emailVerifiedAt && !r.user.bannedAt
          ? r.user.username
          : null,
    },
  }));
  const myRsvp = user
    ? (rsvpRows.find((r) => r.userId === user.id) ?? null)
    : null;
  // An event waiting on moderation is only visible to its organiser and the desk.
  if (event.status !== "APPROVED" && !isOwnerOrDesk) notFound();
  // The join link (and a ticket-only stream) is what an online seat buys, so
  // only a ticket holder, the organiser and the events desk may see it.
  const hasSeat =
    isOwnerOrDesk ||
    (Boolean(user) &&
      Boolean(event.onlineUrl || (event.liveUrl && event.liveTicketOnly)) &&
      (await db.ticket.count({
        where: {
          eventId: event.id,
          userId: user!.id,
          status: "CONFIRMED",
        },
      })) > 0);
  const joinUrl = hasSeat ? event.onlineUrl : null;
  const liveUrl =
    event.liveUrl && (!event.liveTicketOnly || hasSeat) ? event.liveUrl : null;
  // Imported from someone else's public calendar: we list it and send people to
  // the organiser unless it was claimed or staff configured visible ticket tiers.
  const isCalendarImport = event.sourceId !== null;
  const imported =
    isCalendarImport &&
    !event.claimedAt &&
    !event.tiers.some((tier) => !tier.hidden && tier.kind === "TICKET");
  const left = seatsLeft(event);
  const [venmoQr, zelleQr] = await Promise.all([
    venmoQrDataUrl(event.venmoHandle),
    zelleQrDataUrl(event.zelleTo, event.zelleName),
  ]);
  const hideCounts = hidesSeatsLeft(event);
  const paidTicketCount =
    user && (user.id === event.organizerId || can(user, "events"))
      ? await db.ticket.count({
          where: {
            eventId: event.id,
            status: "CONFIRMED",
            amountMinor: { gt: 0 },
          },
        })
      : 0;
  const now = new Date();
  const hasAnyTicketTiers = event.tiers.some(
    (tier) =>
      tier.kind !== "SPONSOR" &&
      tier.kind !== "ARCHIVED" &&
      tier.kind !== "ARCHIVED_SPONSOR",
  );
  const ticketTiers = event.tiers.filter(
    (tier) =>
      !tier.hidden &&
      tier.kind !== "SPONSOR" &&
      tier.kind !== "ARCHIVED" &&
      tier.kind !== "ARCHIVED_SPONSOR",
  );
  const regularTicketTiers = ticketTiers.filter(
    (tier) => !parseAssignedBalconySeat(tier.name),
  );
  const assignedBalconyTiers = ticketTiers.filter((tier) =>
    Boolean(parseAssignedBalconySeat(tier.name)),
  );
  const displayTierCount =
    regularTicketTiers.length + (assignedBalconyTiers.length ? 1 : 0);
  // Pulled in with GoDesi Push and still selling only on the original page.
  const pushedOnly =
    !imported &&
    Boolean(event.pushedFrom) &&
    event.seatsTotal === 0 &&
    !ticketTiers.length;
  const pushedHost = event.pushedFrom
    ? new URL(event.pushedFrom).hostname.replace(/^www\./, "")
    : "";
  const sponsorTiers = event.tiers.filter(
    (tier) => !tier.hidden && tier.kind === "SPONSOR",
  );
  const poolLeft = pooledSeatsLeft(event, event.tiers);
  const ticketSeatsLeft = (tier: (typeof ticketTiers)[number]) =>
    Math.min(tierSeatsLeft(tier, event.tiers), poolLeft ?? Infinity);
  const availableTicketTiers = ticketTiers.filter(
    (tier) => ticketSeatsLeft(tier) > 0,
  );
  const pricedTiers = availableTicketTiers.length
    ? availableTicketTiers
    : ticketTiers;
  const displayFromPrice = pricedTiers.length
    ? Math.min(...pricedTiers.map((tier) => effectiveTierPrice(tier)))
    : event.price;
  const theme = eventTheme(
    event.title,
    event.category?.icon,
    event.category?.color,
  );
  const past = isPast(event);
  const ended = hasEnded(event);
  /**
   * A comp email links here with ?comp=CODE: pre-pick its tickets and allow more than 10.
   * Without the link (e.g. lost while signing up), use an unused code sent to the viewer's verified email.
   */
  const compSelect = { code: true, tierLimits: true, eventId: true, active: true } as const;
  const comp = searchParams.comp
    ? await db.coupon.findUnique({
        where: { code: normalizeCouponCode(searchParams.comp) },
        select: compSelect,
      })
    : user?.email && user.emailVerifiedAt
      ? (
          await db.coupon.findMany({
            where: {
              eventId: event.id,
              active: true,
              sentToEmail: { equals: user.email, mode: "insensitive" },
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            orderBy: { createdAt: "desc" },
            select: { ...compSelect, timesRedeemed: true, maxRedemptions: true },
          })
        ).find(
          (coupon) =>
            couponTierLimits(coupon).length > 0 &&
            (coupon.maxRedemptions === null || coupon.timesRedeemed < coupon.maxRedemptions),
        ) ?? null
      : null;
  const compCounts =
    comp && comp.active && comp.eventId === event.id
      ? Object.fromEntries(
          couponTierLimits(comp).map((limit) => [limit.tierId, limit.maxQuantity]),
        )
      : undefined;
  const requestedCouponCode = searchParams.coupon
    ? normalizeCouponCode(searchParams.coupon)
    : "";
  const rawLinkCoupon =
    !compCounts && requestedCouponCode
      ? await db.coupon.findUnique({ where: { code: requestedCouponCode } })
      : null;
  const linkCoupon =
    rawLinkCoupon &&
    rawLinkCoupon.active &&
    rawLinkCoupon.scope === "TICKETS" &&
    (!rawLinkCoupon.eventId || rawLinkCoupon.eventId === event.id) &&
    (!rawLinkCoupon.expiresAt || rawLinkCoupon.expiresAt > new Date()) &&
    (rawLinkCoupon.maxRedemptions === null ||
      rawLinkCoupon.timesRedeemed < rawLinkCoupon.maxRedemptions) &&
    (!rawLinkCoupon.sentToEmail ||
      (Boolean(user?.email && user.emailVerifiedAt) &&
        rawLinkCoupon.sentToEmail.toLowerCase() === user!.email!.toLowerCase()))
      ? rawLinkCoupon
      : null;
  /** A share-link code's discounted price for a ticket type it covers, shown before checkout. */
  const linkCouponLimits = linkCoupon ? couponTierLimits(linkCoupon) : [];
  const linkCouponCap = (tierId: string) =>
    linkCouponLimits.find((limit) => limit.tierId === tierId)?.maxQuantity ?? null;
  const linkCouponPrice = (tier: { id: string; price: number }) => {
    if (!linkCoupon) return null;
    if (linkCouponLimits.length && !linkCouponLimits.some((limit) => limit.tierId === tier.id)) {
      return null;
    }
    if (linkCoupon.discountKind === "PERCENT") {
      return Math.round(tier.price * (100 - linkCoupon.amount)) / 100;
    }
    if (
      isPerSeatFixedCoupon(linkCoupon) &&
      (linkCoupon.currency ?? "").toUpperCase() === event.currency.toUpperCase()
    ) {
      return Math.max(0, Math.round((tier.price - linkCoupon.amount) * 100) / 100);
    }
    return null;
  };
  const loginReturnQuery = new URLSearchParams();
  if (compCounts && comp) loginReturnQuery.set("comp", comp.code);
  else if (linkCoupon) loginReturnQuery.set("coupon", linkCoupon.code);
  if (ambassadorCode) loginReturnQuery.set("promo", ambassadorCode);
  const loginNext = `/events/${event.slug}${loginReturnQuery.toString() ? `?${loginReturnQuery.toString()}` : ""}#tickets`;
  const maxPerBooking = Math.min(maxTicketsPerBooking(comp, event.id), left);
  /** Somebody else's calendar entry until it is claimed: no network ads on it. */
  const thin = eventIsThin(event);
  const endLabel = event.endsAt
    ? formatEventEnd(event.startsAt, event.endsAt, event.timeZone)
    : null;

  // The page runs out of content well before the ad rail does, so it ends with
  // what the visitor most likely wants next: the same kind of event, or
  // anything else on in their city.
  const related = (
    await relatedEvents(event.id, event.city, event.genres, event.state)
  ).map((item) => ({ ...item, startsAt: new Date(item.startsAt) }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description.slice(0, 500),
    startDate: event.startsAt.toISOString(),
    endDate: event.endsAt?.toISOString(),
    eventAttendanceMode:
      event.mode === "ONLINE"
        ? "https://schema.org/OnlineEventAttendanceMode"
        : event.mode === "HYBRID"
          ? "https://schema.org/MixedEventAttendanceMode"
          : "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    url: `${siteUrl()}/events/${event.slug}`,
    image: event.imageUrl ?? undefined,
    ...(event.mode === "ONLINE"
      ? {
          location: {
            "@type": "VirtualLocation",
            url: `${siteUrl()}/events/${event.slug}`,
          },
        }
      : {
          location: {
            "@type": "Place",
            name: [event.venue, event.hallName].filter(Boolean).join(" — "),
            address: {
              "@type": "PostalAddress",
              streetAddress: event.address ?? undefined,
              addressLocality: event.city,
              addressRegion: event.state ?? undefined,
              addressCountry: event.country ?? undefined,
            },
          },
        }),
    organizer: {
      "@type": "Organization",
      name: event.business?.name ?? event.organizer?.name ?? "Godesi",
      url: event.business
        ? `${siteUrl()}/business/${event.business.slug}`
        : siteUrl(),
    },
    // Imported events are ticketed elsewhere, so no offer is claimed for them.
    ...(imported
      ? {}
      : {
          offers: {
            "@type": "Offer",
            price: event.price,
            priceCurrency: event.currency,
            availability:
              left > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/SoldOut",
            url: `${siteUrl()}/events/${event.slug}`,
          },
        }),
  };

  const foldBox = "group rounded-2xl border border-slate-200 bg-slate-50/60 p-3";
  const foldSummary = "cursor-pointer text-sm font-bold text-slate-800";

  return (
    <div className="flex gap-6">
      <ScrollTop />
      {past ? null : imported ? (
        <StickyTicketButton label="RSVP" />
      ) : pushedOnly || (left > 0 && (ticketTiers.length || event.price)) ? (
        <StickyTicketButton label="Buy tickets" />
      ) : left > 0 ? (
        <StickyTicketButton label="Book free" />
      ) : null}
      <div className="min-w-0 flex-1 space-y-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {searchParams.pushed && user?.id === event.organizerId ? (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">
            🚀 Your event is live on GoDesi. Share it below, or{" "}
            <Link href={`/events/${event.slug}/edit`} className="underline">
              edit it
            </Link>{" "}
            to add GoDesi tickets.
          </p>
        ) : null}
        {searchParams.error === "cancelled" ? (
          <Alert>Payment cancelled — your seats were not booked.</Alert>
        ) : searchParams.error ? (
          <Alert>{searchParams.error}</Alert>
        ) : null}

        {ended ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-800 px-4 py-3 text-white shadow"
          >
            <p className="text-sm">
              <span className="mr-2 rounded bg-white px-2 py-0.5 text-xs font-black uppercase tracking-widest text-slate-900">
                Past event
              </span>
              This event already took place on{" "}
              {formatEventDate(event.startsAt, event.timeZone)}.
            </p>
            <Link
              href="/events"
              className="text-sm font-bold text-amber-300 hover:underline"
            >
              See upcoming events →
            </Link>
          </div>
        ) : null}

        {/* Where the visitor is, and the way back to the list they came from. */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1 text-sm text-slate-500"
        >
          <Link
            href="/events"
            className="font-semibold text-indigo-600 hover:underline"
          >
            ← All events
          </Link>
          {event.genres.length ? (
            <>
              <span aria-hidden>/</span>
              <Link
                href={`/events?genre=${event.genres[0]}`}
                className="font-semibold text-indigo-600 hover:underline"
              >
                {eventCategoryIcon(event.genres[0])}{" "}
                {eventCategoryLabel(event.genres[0])}
              </Link>
            </>
          ) : null}
          {event.category ? (
            <>
              <span aria-hidden>/</span>
              <Link
                href={`/events?category=${event.category.slug}`}
                className="font-semibold text-indigo-600 hover:underline"
              >
                {event.category.icon} {event.category.name}
              </Link>
            </>
          ) : null}
          <span aria-hidden>/</span>
          <Link
            href={`/events?city=${encodeURIComponent(event.city)}`}
            className="font-semibold text-indigo-600 hover:underline"
          >
            {event.city}
          </Link>
        </nav>

        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {event.price || event.tiers.length || imported || pushedOnly ? null : (
            <FreeRibbon large />
          )}
          {event.imageUrl ? (
            <a
              href={event.imageUrl}
              target="_blank"
              rel="noopener"
              title="Open the full-size poster"
              className="relative block max-h-[80vh] w-full overflow-hidden bg-slate-900"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.imageUrl}
                alt=""
                aria-hidden
                className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.imageUrl}
                alt={event.title}
                className="relative mx-auto max-h-[80vh] w-auto max-w-full object-contain"
              />
              <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
                🔍 View full size
              </span>
              <GodesiMark />
            </a>
          ) : null}
          <div className="space-y-3 p-5">
            <div className="flex flex-wrap items-center gap-2">
              {event.category ? (
                <Link href={`/categories/${event.category.slug}`}>
                  <Badge tone="indigo">
                    {event.category.icon} {event.category.name}
                  </Badge>
                </Link>
              ) : null}
              {event.genres.map((slug) => (
                <Link key={slug} href={`/events?genre=${slug}`}>
                  <Badge tone="amber">
                    {eventCategoryIcon(slug)} {eventCategoryLabel(slug)}
                  </Badge>
                </Link>
              ))}
              {event.languages.map((slug) => (
                <Link key={slug} href={`/events?lang=${slug}`}>
                  <Badge tone="green">{eventLanguageLabel(slug)}</Badge>
                </Link>
              ))}
              {event.genres.length || !event.eventType ? null : (
                <Badge tone="amber">{event.eventType}</Badge>
              )}
              <Badge>
                {eventModeIcon(event.mode)} {eventModeLabel(event.mode)}
              </Badge>
              {event.frequency === "RECURRING" ? (
                <Badge tone="green">🔁 {event.recurrence || "Recurring"}</Badge>
              ) : null}
              {event.partnerStatus === "APPROVED" ? (
                <Badge tone="amber">🔥 Godesi Partner Event</Badge>
              ) : null}
              {ended ? <Badge tone="slate">Past event</Badge> : null}
              {left === 0 && !past && !imported && !pushedOnly ? (
                <Badge tone="red">Sold out</Badge>
              ) : null}
              {imported ? (
                <Badge tone="slate">📅 Community calendar</Badge>
              ) : null}
              {event.status === "APPROVED" &&
              (event.reviews.length || event.reviewsAlbumUrl) ? (
                <Link
                  href={`/events/${event.slug}/reviews`}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-slate-900 shadow-sm hover:bg-amber-300"
                >
                  ⭐ Reviews
                  {event.reviews.length ? ` (${event.reviews.length})` : ""} →
                </Link>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="flex items-center gap-2 text-2xl font-black sm:text-3xl">
                {event.imageUrl ? null : <span aria-hidden>{theme.icon}</span>}
                {event.title}
              </h1>
              <StaffEditLink href={`/admin/events/${event.id}`} />
              {user?.id === event.organizerId && !imported ? (
                <Link
                  href={`/events/${event.slug}/edit`}
                  className="rounded-lg border border-indigo-300 bg-white px-2 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                >
                  ✏️ Edit event
                </Link>
              ) : null}
              {user &&
              (user.id === event.organizerId || can(user, "events")) ? (
                <DeleteEventButton
                  eventId={event.id}
                  hasPaidTickets={paidTicketCount > 0}
                />
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <EventJumpTabs
            layout="sidebar"
            tabs={[
              { href: "#tickets", label: "🎟️ Tickets" },
              ...(event.description.trim()
                ? [{ href: "#about", label: "📖 About" }]
                : []),
              ...(sponsors.length
                ? [
                    {
                      href: "#sponsors",
                      label: `🤝 Our sponsors & ticket discounts (${sponsors.length})`,
                    },
                  ]
                : []),
              ...(event.reviews.length
                ? [
                    {
                      href: "#reviews",
                      label: `⭐ Reviews (${event.reviews.length})`,
                    },
                  ]
                : []),
              ...(speakers.length
                ? [{ href: "#speakers", label: "🎤 Speakers" }]
                : []),
              ...(event.status === "APPROVED"
                ? [{ href: "#comments", label: "💬 Comments" }]
                : []),
              ...(!past && isNye2027(event.slug)
                ? [{ href: "#dont-forget", label: "🎒 Don't forget" }]
                : []),
              ...(isNye2027(event.slug)
                ? [
                    { href: "#nye-blogs", label: "📝 Thank You Blog" },
                    { href: "#refund-policy", label: "📜 Refund Policy" },
                  ]
                : []),
              { href: "#organizer", label: "👤 Organizer" },
              { href: "#embed", label: "🌐 Add to your website" },
            ]}
          />
          <div className="min-w-0 flex-1 space-y-6 text-[13px] leading-relaxed">
        <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="space-y-3 p-5">
            <div className="grid gap-1 text-xs text-slate-700 sm:grid-cols-2">
              <p>
                📅 {formatEventDate(event.startsAt, event.timeZone)}
                {endLabel ? ` – ${endLabel}` : ""}
              </p>
              <p>
                📍{" "}
                <Link
                  href={
                    event.venueRef
                      ? venuePath(event.venueRef)
                      : `/events?venue=${encodeURIComponent(event.venue)}`
                  }
                  className="font-semibold text-indigo-600 hover:underline"
                >
                  {event.venue}
                </Link>
                {event.hallName ? ` — ${event.hallName}` : ""},{" "}
                <Link
                  href={`/events?city=${encodeURIComponent(event.city)}`}
                  className="font-semibold text-indigo-600 hover:underline"
                >
                  {event.city}
                </Link>
                {event.state ? (
                  <>
                    ,{" "}
                    <Link
                      href={`/events?state=${encodeURIComponent(event.state)}`}
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      {event.state}
                    </Link>
                  </>
                ) : null}
                {event.country ? `, ${event.country}` : ""}
              </p>
              {event.hallName || event.hallCapacity || event.venueUrl ? (
                <p>
                  🏛️{" "}
                  {event.hallName ? (
                    event.venueRef &&
                    findVenueHall(event.venueRef, event.hallName) ? (
                      <Link
                        href={venueHallPath(
                          event.venueRef,
                          findVenueHall(event.venueRef, event.hallName)!,
                        )}
                        className="font-bold text-indigo-600 hover:underline"
                      >
                        {event.hallName}
                      </Link>
                    ) : (
                      <strong>{event.hallName}</strong>
                    )
                  ) : (
                    "Hall"
                  )}
                  {event.hallCapacity
                    ? ` · holds about ${event.hallCapacity.toLocaleString("en-IN")} people`
                    : ""}
                  {event.venueUrl ? (
                    <>
                      {" · "}
                      <a
                        href={event.venueUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        venue website
                      </a>
                    </>
                  ) : null}
                </p>
              ) : null}
              {event.address ? <p>🏠 {event.address}</p> : null}
              {event.mapsUrl ? (
                <p>
                  🗺️{" "}
                  <a
                    href={event.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    Open the venue in maps
                  </a>
                </p>
              ) : null}
              {joinUrl ? (
                <p className="text-base font-black">
                  🔗{" "}
                  <a
                    href={joinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 underline hover:text-indigo-800"
                  >
                    Join link
                  </a>
                </p>
              ) : event.onlineUrl ? (
                <p className="font-bold">
                  🔗 Join link — shown here once you have a ticket
                </p>
              ) : null}
              {event.bonusNote ? (
                <p className="font-semibold text-emerald-700">
                  🎁 {event.bonusNote}
                </p>
              ) : null}
              {event.websiteUrl ? (
                <p>
                  🌐{" "}
                  <a
                    href={event.websiteUrl}
                    target="_blank"
                    rel="noreferrer nofollow"
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    Event website
                  </a>
                </p>
              ) : null}
              <p>
                🎫{" "}
                {displayFromPrice ? (
                  <>
                    {displayTierCount
                      ? `${displayTierCount} ticket types from `
                      : null}
                    <Money value={displayFromPrice} currency={event.currency} />
                    {displayTierCount ? null : " per seat"}
                  </>
                ) : displayTierCount ? (
                  `${displayTierCount} ticket types from free`
                ) : imported ? (
                  "Entry terms: see the organiser"
                ) : pushedOnly ? (
                  `Tickets on ${pushedHost}`
                ) : (
                  "Free entry"
                )}
              </p>
              {imported || pushedOnly ? null : event.mode === "ONLINE" ? (
                <p>
                  💻 Online —{" "}
                  {hideCounts
                    ? "limited spots"
                    : `${left} of ${event.seatsTotal} spots available`}
                </p>
              ) : (
                <p>
                  🪑{" "}
                  {hideCounts
                    ? "Limited seats"
                    : `${left} of ${event.seatsTotal} seats available`}
                </p>
              )}
            </div>
            {imported && !past ? (
              <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/70 p-3">
                <p className="text-sm font-bold text-slate-900">
                  🎟️ RSVP on GoDesi (External Event)
                </p>
                <p className="mt-1 text-xs text-slate-700">
                  Imported from another website — this is an <strong>RSVP only, not a free ticket</strong>. You must check with the respective organisers before confirming entry, tickets, or pricing.
                </p>
                <a
                  href="#tickets"
                  className="mt-3 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  🎟️ RSVP
                </a>
              </div>
            ) : null}
            {pushedOnly && !past ? (
              <div>
                <LinkButton
                  href={event.pushedFrom!}
                  target="_blank"
                  rel="noopener nofollow"
                >
                  🎟️ Get tickets on {pushedHost} ↗
                </LinkButton>
              </div>
            ) : null}
            {!imported &&
            !past &&
            left > 0 &&
            (ticketTiers.length || event.price) ? (
              <div className="rounded-2xl border-2 border-indigo-100 bg-indigo-50/50 p-3">
                <p className="text-sm font-bold text-indigo-900">🎟️ Tickets</p>
                {(() => {
                  const ext = earlyExtensionInfo();
                  const hasExtendedTier =
                    ext &&
                    ticketTiers.some(
                      (tier) => isExtendedEarlyTier(tier) && tierOnSale(tier),
                    );
                  if (!hasExtendedTier || !ext) return null;
                  return (
                    <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                      <p className="font-bold">
                        Extended to {ext.todayLabel} on public demand!
                      </p>
                      <p className="mt-0.5 text-amber-900">
                        {ext.isLastDay
                          ? `Early-bird tickets (originally ending Dec 15) are on their final extended day today (${ext.todayLabel}). Regular pricing starts Dec 26 — book today to lock in today's rate.`
                          : `Early-bird tickets (originally ending Dec 15) are extended daily through Dec 25 on public demand. Prices increase by $${DAILY_BUMP_DOLLARS} every day until regular pricing starts Dec 26 — book today to lock in today's lower rate.`}
                      </p>
                    </div>
                  );
                })()}
                {event.slug === SINGLES_927_SLUG ? (
                  <PriceIncreaseNotice
                    bumpAtIso={SINGLES_927_BUMP_AT_ISO}
                    fromPrice={SINGLES_927_TARGET_PRICE - SINGLES_927_BUMP_DOLLARS}
                    toPrice={SINGLES_927_TARGET_PRICE}
                    bumpDollars={SINGLES_927_BUMP_DOLLARS}
                    initialPastCutoff={
                      now.getTime() >= Date.parse(SINGLES_927_BUMP_AT_ISO)
                    }
                    timeZone={event.timeZone || "America/New_York"}
                  />
                ) : null}
                {ticketTiers.length ? (
                  <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {regularTicketTiers.map((tier) => {
                      const onSale = tierOnSale(tier);
                      const available = onSale && ticketSeatsLeft(tier) > 0;
                      const livePrice = effectiveTierPrice(tier);
                      const couponedPrice = linkCouponPrice({
                        id: tier.id,
                        price: livePrice,
                      });
                      const rowContent = (
                        <>
                          <span className="min-w-0">
                            <span className="block break-words font-semibold text-slate-900">
                              {tier.name}
                            </span>
                            {tier.note ? (
                              <span className="block break-words text-xs text-slate-600">
                                {tier.note}
                              </span>
                            ) : null}
                            <span className="block text-xs text-slate-500">
                              {(() => {
                                const windowText = tierWindowLabel(
                                  tier,
                                  event.timeZone,
                                  now,
                                  { forBuyer: true },
                                );
                                const seatsText = onSale
                                  ? ticketSeatsLeft(tier)
                                    ? hideCounts
                                      ? null
                                      : `${ticketSeatsLeft(tier)} left`
                                    : "Sold out"
                                  : null;
                                const parts = [
                                  windowText,
                                  seatsText && seatsText !== windowText
                                    ? seatsText
                                    : null,
                                ].filter(Boolean);
                                return parts.join(" · ");
                              })()}
                            </span>
                          </span>
                          <span className="shrink-0 font-black text-indigo-700">
                            {!livePrice ? (
                              "Free"
                            ) : couponedPrice !== null ? (
                              <>
                                <span className="mr-1 text-xs font-semibold text-slate-400 line-through">
                                  {formatMoney(livePrice, event.currency)}
                                </span>
                                {formatMoneyExact(couponedPrice, event.currency)}
                                {linkCouponCap(tier.id) ? (
                                  <span className="ml-1 text-xs font-semibold text-slate-500">
                                    (first {linkCouponCap(tier.id)})
                                  </span>
                                ) : null}
                              </>
                            ) : (
                              formatMoney(livePrice, event.currency)
                            )}
                          </span>
                        </>
                      );
                      return (
                        <li key={tier.id} className="min-w-0">
                          {available ? (
                            <TicketTierLink
                              eventId={event.id}
                              tierId={tier.id}
                              className="flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-indigo-300 bg-white px-3 py-2 transition hover:border-indigo-500 hover:bg-indigo-50/70 hover:shadow-sm"
                            >
                              {rowContent}
                            </TicketTierLink>
                          ) : (
                            <div
                              className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border border-dashed border-indigo-300 bg-white px-3 py-2 ${onSale ? "" : "opacity-60"}`}
                            >
                              {rowContent}
                            </div>
                          )}
                        </li>
                      );
                    })}
                    {assignedBalconyTiers.length ? (
                      <li className="min-w-0">
                        <a
                          href="#tickets"
                          className="flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-amber-400 bg-amber-50/70 px-3 py-2 transition hover:border-amber-500 hover:bg-amber-50 hover:shadow-sm"
                        >
                          <span className="min-w-0">
                            <span className="block break-words font-semibold text-slate-900">
                              Assigned Balcony Seat
                            </span>
                            <span className="block break-words text-xs text-slate-600">
                              $75 till Dec 20 · $85 from Dec 21 · Upstairs balcony seat · pick your seat below
                            </span>
                            {!hideCounts ? (
                              <span className="block text-xs text-slate-500">
                                {assignedBalconyTiers.reduce(
                                  (sum, tier) => sum + ticketSeatsLeft(tier),
                                  0,
                                )}{" "}
                                left
                              </span>
                            ) : null}
                          </span>
                          <span className="shrink-0 font-black text-indigo-700">
                            {formatMoney(assignedBalconyPrice(), event.currency)}
                          </span>
                        </a>
                      </li>
                    ) : null}
                  </ul>
                ) : null}
                <a
                  href="#tickets"
                  className="mt-3 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  🎟️ Buy tickets
                </a>
              </div>
            ) : null}
            {event.mode !== "ONLINE" ? (
              <MapEmbed
                parts={[event.venue, event.address, event.city, event.state]}
                title={event.venue}
                className="mt-3"
              />
            ) : null}

            {past ? null : (
              <AddToCalendar
                slug={event.slug}
                title={event.title}
                startsAt={event.startsAt}
                endsAt={event.endsAt}
                place={[
                  event.hallName,
                  event.venue,
                  event.address,
                  event.city,
                  event.state,
                ]
                  .filter(Boolean)
                  .join(", ")}
                details={`${siteUrl()}/events/${event.slug}`}
              />
            )}

            {event.features.length ? (
              <div className="flex flex-wrap gap-1.5">
                {event.features.map((feature) => (
                  <span
                    key={feature}
                    className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    {eventFeatureIcon(feature)} {feature}
                  </span>
                ))}
              </div>
            ) : null}
            {liveUrl ? (
              <div className="space-y-2">
                <h2 className="font-bold text-rose-600">🔴 Watch live</h2>
                <VideoEmbed url={liveUrl} title={`${event.title} — live`} />
              </div>
            ) : event.liveUrl ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                <p className="font-bold">
                  🔴 This event streams live on GoDesi
                </p>
                <p>
                  Book a ticket below and the live video plays right here on
                  this page.
                </p>
              </div>
            ) : null}
            {event.description.trim() ? (
              <details id="about" open className={`${foldBox} scroll-mt-44`}>
                <summary className={foldSummary}>📖 About this event</summary>
                <p className="mt-3 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">
                  <LinkedText text={event.description} />
                </p>
              </details>
            ) : null}
            {event.tags.length ? (
              <div className="flex flex-wrap gap-1.5">
                {event.tags.map((tag) => (
                  <Link key={tag} href={`/events?tag=${encodeURIComponent(tag)}`}>
                    <Badge tone="slate">#{tag}</Badge>
                  </Link>
                ))}
              </div>
            ) : null}
            {event.videoUrl || event.albumUrl ? (
              <details className={foldBox}>
                <summary className={foldSummary}>
                  🎬 {event.videoUrl && event.albumUrl ? "Event video & photos" : event.videoUrl ? "Event video" : "Event photos"}
                </summary>
                <div className="mt-3 space-y-4">
                  <VideoEmbed url={event.videoUrl} title={event.title} />
                  <EventPhotoGallery
                    eventId={event.id}
                    eventSlug={event.slug}
                    eventTitle={event.title}
                    url={event.albumUrl}
                    heading="Event photos"
                    bypassGate={isOwnerOrDesk}
                    creditOfficialPhotographer={event.speakers.some((s) =>
                      isOfficialPhotographer(s.business?.slug),
                    )}
                  />
                </div>
              </details>
            ) : null}
            {sponsors.length ? (
              <details id="sponsors" className={`${foldBox} scroll-mt-44`}>
                <summary className={foldSummary}>
                  🤝 Our sponsors &amp; ticket discounts ({sponsors.length})
                </summary>
                <div className="mt-3">
                  <EventSponsors
                    sponsors={sponsors}
                    rewardOpen={event.startsAt > new Date()}
                    withAnchor={false}
                  />
                </div>
              </details>
            ) : null}
            {isOwnerOrDesk ? (
              <SponsorRequestsPanel eventId={event.id} sponsors={allSponsors} />
            ) : null}
            {organizerJobs.length ? (
              <section
                id="event-opportunities"
                className="scroll-mt-44 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/50 p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-black text-slate-900">
                    🙋 Volunteer &amp; Job Opportunities for This Event
                  </h2>
                  <Link
                    href="/jobs"
                    className="text-xs font-bold text-emerald-800 underline"
                  >
                    All GoDesi Jobs →
                  </Link>
                </div>
                <div className="mt-3 space-y-2.5">
                  {organizerJobs.map((job) => (
                    <div
                      key={job.id}
                      className="flex flex-col gap-2 rounded-xl border border-emerald-200/80 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900">
                          {job.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                          {job.description}
                        </p>
                        <p className="mt-1 text-[11px] font-semibold text-emerald-800">
                          {job.city ? `📍 ${job.city}` : "On-site"}
                          {job.openings > 1
                            ? ` · ${job.openings} spots open`
                            : ""}
                        </p>
                      </div>
                      <Link
                        href={`/jobs/${job.slug}`}
                        className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                      >
                        Apply / Volunteer →
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
            {event.reviews.length ? (
              <details id="reviews" className={`${foldBox} scroll-mt-44`}>
                <summary className={foldSummary}>
                  ⭐ What guests say ({event.reviews.length})
                </summary>
                <div className="mt-3 space-y-2">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {event.reviews.slice(0, 3).map((review) => (
                      <figure
                        key={review.id}
                        className="min-w-0 rounded-xl border border-amber-200 bg-amber-50/60 p-3"
                      >
                        <p
                          className="text-amber-500"
                          aria-label={`${review.rating} stars`}
                        >
                          {"★".repeat(review.rating)}
                        </p>
                        <blockquote className="mt-1 line-clamp-5 break-words text-sm text-slate-700">
                          “{review.comment}”
                        </blockquote>
                        <figcaption className="mt-1 text-xs font-semibold text-slate-500">
                          — {review.authorName}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="text-right">
                    <Link
                      href={`/events/${event.slug}/reviews`}
                      className="text-sm font-semibold text-indigo-700 hover:underline"
                    >
                      All {event.reviews.length} reviews →
                    </Link>
                  </div>
                </div>
              </details>
            ) : null}
            {!past && isNye2027(event.slug) ? <NyeWhatsAppGroup /> : null}
            {isNye2027(event.slug) && nyeVideosLive() ? (
              <details className={foldBox}>
                <summary className={foldSummary}>
                  🎬 Watch videos: last year&apos;s party &amp; dance moves
                </summary>
                <div className="mt-3 space-y-4">
                  <PlaylistGallery
                    url={GODESI_PLAYLISTS.events}
                    owner="GoDesi"
                    heading="Watch: GoDesi New Year's Eve party"
                  />
                  <PlaylistGallery
                    url={GODESI_PLAYLISTS.nyeDance}
                    owner="NewYearEvesParty.com"
                    heading="💃 Learn the dance moves for New Year's Eve"
                  />
                </div>
              </details>
            ) : null}
            {ACADEMY_ORGANIZER_IDS.includes(event.organizerId) && event.tags.includes(ACADEMY.tag) ? (
              <AcademyEventNote />
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <PostedBy user={event.organizer} />
              <ShareButtons
                url={`${siteUrl()}/events/${event.slug}`}
                title={event.title}
              />
            </div>
            {past ? null : (
              <details className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3">
                <summary className="cursor-pointer text-sm font-bold text-indigo-900">
                  📣 Share kit — WhatsApp & Facebook groups, Nextdoor, Patch
                </summary>
                <div className="mt-3">
                  <EventShareKit
                    url={`${siteUrl()}/events/${event.slug}`}
                    title={event.title}
                    when={formatEventDate(event.startsAt, event.timeZone)}
                    where={
                      event.mode === "ONLINE"
                        ? "Online"
                        : [event.venue, event.address, event.city, event.state]
                            .filter(Boolean)
                            .join(", ")
                    }
                    price={
                      displayFromPrice
                        ? `From ${formatMoney(displayFromPrice, event.currency)}`
                        : event.tiers.length
                          ? "Tickets from free"
                          : imported || pushedOnly
                            ? "Entry terms: see the organiser"
                            : "Free entry"
                    }
                    description={event.description}
                    imageUrl={event.imageUrl}
                  />
                </div>
              </details>
            )}
            {event.status === "APPROVED" ? (
              <EventComments
                eventId={event.id}
                slug={event.slug}
                viewerId={user?.id ?? null}
              />
            ) : null}
          </div>
        </div>

        {pushedOnly ? (
          <Card id="tickets" className="scroll-mt-44">
            <h2 className="font-bold">🎟️ Tickets</h2>
            {past ? (
              <p className="mt-2 text-sm text-slate-600">
                This event has already taken place.
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-slate-600">
                  Tickets for this event are sold on {pushedHost}.
                </p>
                <div className="mt-3">
                  <LinkButton
                  href={event.pushedFrom!}
                  target="_blank"
                  rel="noopener nofollow"
                >
                    Get tickets on {pushedHost} ↗
                  </LinkButton>
                </div>
                {user?.id === event.organizerId ? (
                  <p className="mt-3 text-sm text-slate-600">
                    Want to sell here too, with QR check-in?{" "}
                    <Link
                      href={`/events/${event.slug}/edit`}
                      className="font-semibold text-indigo-600"
                    >
                      Add seats and a price
                    </Link>
                    .
                  </p>
                ) : null}
              </>
            )}
          </Card>
        ) : imported ? (
          <Card id="tickets" className="scroll-mt-44">
            {past ? (
              <>
                <h2 className="font-bold">Tickets and details</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Godesi listed this event from the organiser&apos;s public
                  listing.
                </p>
              </>
            ) : (
              <>
                <h2 className="font-bold">🎟️ RSVP on GoDesi (External Event)</h2>
                <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
                  <strong>Important:</strong> This event was imported from an external website. Submitting an <strong>RSVP</strong> here does <strong>not</strong> guarantee free entry or a paid ticket — you must check with the respective organisers before confirming entry, tickets, and pricing.
                </div>
                {!user ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-sm text-slate-600">
                      Sign in (or join) to submit your RSVP. Your RSVP reference is saved in your
                      account and emailed to you.
                    </p>
                    <LinkButton href={`/login?next=/events/${event.slug}`}>
                      Sign in to RSVP
                    </LinkButton>
                  </div>
                ) : (
                  <div className="mt-3">
                    <TicketForm
                      eventId={event.id}
                      ambassadorCode={ambassadorCode}
                      price={0}
                      currency={event.currency}
                      seatsLeft={99}
                      maxPerBooking={10}
                      tiers={[]}
                      defaultName={user.name}
                      defaultEmail={user.email}
                      importedRsvp
                    />
                  </div>
                )}
                {event.websiteUrl ? (
                  <div className="mt-3">
                    <LinkButton
                      href={event.websiteUrl}
                      target="_blank"
                      variant="secondary"
                    >
                      Organiser&apos;s page ↗
                    </LinkButton>
                  </div>
                ) : null}
              </>
            )}
            <p className="mt-3 text-sm text-emerald-800">
              <span className="font-bold">Is this your event?</span> Claim it
              free and sell these seats here instead — {platformFeePercent()}%
              on the free plan, nothing on a paid one.{" "}
              <a href="#claim-event" className="font-bold underline">
                Claim it below
              </a>{" "}
              or read{" "}
              <Link href="/events/how-it-works" className="font-bold underline">
                how events work on Godesi
              </Link>
              .
            </p>
          </Card>
        ) : (
          <Card id="tickets" className="scroll-mt-44">
            <h2 className="font-bold">🎟️ Get your tickets</h2>
            {event.imageUrl && !past ? (
              <div className="mt-2 flex items-center gap-3 rounded-xl bg-slate-50 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={event.imageUrl}
                  alt={event.title}
                  className="h-20 w-20 shrink-0 rounded-lg object-cover"
                />
                <span className="min-w-0 text-sm">
                  <span className="block font-bold text-slate-900">{event.title}</span>
                  <span className="block text-slate-600">
                    {formatEventDate(event.startsAt, event.timeZone)}
                  </span>
                </span>
              </div>
            ) : null}
            {singlesOnly ? (
              <p className="mt-2 rounded-lg bg-fuchsia-50 px-3 py-2 text-sm text-fuchsia-900">
                💃 <span className="font-bold">
                  Singles only, {SINGLES_MIN_AGE}+.
                </span>{" "}
                Tickets are
                for members with a free{" "}
                <Link href="/connect" className="font-semibold underline">
                  GoDesi Connect
                </Link>{" "}
                profile marked Single, so the balcony is just for singles.{" "}
                Single and {SINGLES_MIN_AGE}+? Tick &ldquo;💛 Open to
                dating&rdquo; on your{" "}
                <Link href="/connect/new#my-profile" className="font-semibold underline">
                  Connect profile
                </Link>{" "}
                to see other singles who are open to meeting someone special.
              </p>
            ) : null}
            {past ? (
              <p className="mt-2 text-sm text-slate-600">
                This event has already taken place.
              </p>
            ) : left === 0 ? (
              <p className="mt-2 text-sm text-slate-600">
                Sold out — all tickets are taken.
              </p>
            ) : !user ? (
              <div className="mt-3 space-y-2">
                {linkCoupon ? (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
                    🎟️ Discount code <span className="font-black">{linkCoupon.code}</span> ({describeCoupon(linkCoupon)}) is applied to your link — it will be pre-filled after you sign in.
                  </p>
                ) : null}
                <p className="text-sm text-slate-600">
                  Sign in (or join free) to buy tickets. Your tickets are saved
                  in your account and emailed to you.
                </p>
                <LinkButton href={`/login?next=${encodeURIComponent(loginNext)}`}>
                  Sign in to buy tickets
                </LinkButton>
              </div>
            ) : singlesBlock ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-slate-600">{singlesBlock}</p>
                <LinkButton href={connectProfileHref(event.slug)}>
                  {singlesProfile ? "Update" : "Create"} my Connect profile
                </LinkButton>
                <p className="text-xs text-slate-500">
                  It takes a minute, and you come straight back here to buy.
                </p>
              </div>
            ) : hasAnyTicketTiers &&
              ticketTiers.filter(
                (tier) => !tier.salesStart || tier.salesStart <= now,
              ).length === 0 ? (
              <p className="mt-3 text-sm font-medium text-slate-600">
                Tickets are currently unavailable. Check back soon.
              </p>
            ) : (
              <div className="mt-3">
                {event.slug === SINGLES_927_SLUG ? (
                  <div className="mb-3">
                    <PriceIncreaseNotice
                      bumpAtIso={SINGLES_927_BUMP_AT_ISO}
                      fromPrice={
                        SINGLES_927_TARGET_PRICE - SINGLES_927_BUMP_DOLLARS
                      }
                      toPrice={SINGLES_927_TARGET_PRICE}
                      bumpDollars={SINGLES_927_BUMP_DOLLARS}
                      initialPastCutoff={
                        now.getTime() >= Date.parse(SINGLES_927_BUMP_AT_ISO)
                      }
                      timeZone={event.timeZone || "America/New_York"}
                    />
                  </div>
                ) : null}
                <TicketForm
                  eventId={event.id}
                  ambassadorCode={ambassadorCode}
                  price={event.price}
                  currency={event.currency}
                  seatsLeft={left}
                  hideSeatsLeft={hideCounts}
                  maxPerBooking={maxPerBooking}
                  initialCounts={compCounts}
                  initialCoupon={compCounts ? comp?.code : linkCoupon?.code}
                  offlinePay={{
                    zelleTo: event.zelleTo,
                    venmoHandle: event.venmoHandle,
                    payContacts: event.payContacts,
                    venmoUrl: event.venmoHandle ? venmoPayUrl(event.venmoHandle) : null,
                    venmoQr,
                    zelleQr,
                  }}
                  tiers={ticketTiers
                    .filter((tier) => !tier.salesStart || tier.salesStart <= now)
                    .map((tier) => ({
                      id: tier.id,
                      name: tier.name,
                      price: effectiveTierPrice(tier),
                      seatsLeft: tierOnSale(tier, now) ? ticketSeatsLeft(tier) : 0,
                    }))}
                  promoCodesHref={
                    sponsors.some((sponsor) => sponsor.coupon?.active)
                      ? "#sponsors"
                      : undefined
                  }
                  defaultName={user.name}
                  defaultEmail={user.email}
                  askReferredBy={event.askReferredBy}
                  askFood={event.askFood}
                  askQuestions={event.askQuestions}
                  minAge={event.minAge}
                />
              </div>
            )}
          </Card>
        )}

        {!imported && !past && sponsorTiers.length ? (
          <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-[#1a1204] via-[#2f2006] to-[#1a1204] p-5 shadow-lg ring-1 ring-amber-300/60">
            <details id="sponsor" className="group scroll-mt-44">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-500 text-2xl shadow-md ring-2 ring-amber-200/80"
                    aria-hidden
                  >
                    👑
                  </span>
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-amber-300">
                      VIP Sponsorship · Royal Spotlight
                    </p>
                    <p className="bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-xl font-black tracking-tight text-transparent sm:text-2xl">
                      Become a Sponsor
                    </p>
                    <p className="text-xs font-bold text-amber-100/90 sm:text-sm">
                      Packages from{" "}
                      <span className="font-black text-amber-300">
                        {formatMoney(
                          Math.min(...sponsorTiers.map((tier) => tier.price)),
                          event.currency,
                        )}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-950 shadow-md transition group-hover:brightness-105">
                  <span>View Packages</span>
                  <span
                    className="inline-block transition group-open:rotate-180"
                    aria-hidden
                  >
                    ▾
                  </span>
                </span>
              </summary>
              <div className="mt-4 rounded-xl bg-white p-4 text-slate-900">
                <p className="text-sm text-slate-600">
                  Put your business in front of every guest. Pick a package below
                  — the organiser will contact you for your logo, clip or name.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-semibold">
                  <a
                    href={SPONSOR_LED_SCREEN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-amber-900 hover:bg-amber-100"
                  >
                    See LED screen &amp; ballroom →
                  </a>
                  <a
                    href={SPONSOR_ELITE_PROPOSAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-amber-900 hover:bg-amber-100"
                  >
                    View $2,000 Elite package →
                  </a>
                  <a
                    href={SPONSOR_SHOP_STANDEES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-amber-900 hover:bg-amber-100"
                  >
                    Pick standees &amp; banners in Shop →
                  </a>
                </div>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {sponsorTiers.map((tier) => (
                    <li
                      key={tier.id}
                      className={`min-w-0 rounded-xl border p-3 ${sponsorLevelStyle(tier.name).card}`}
                    >
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <span
                          className={`min-w-0 break-words font-semibold ${sponsorLevelStyle(tier.name).name}`}
                        >
                          {tier.name}
                        </span>
                        <span className="shrink-0 font-black text-amber-700">
                          {formatMoney(tier.price, event.currency)}
                        </span>
                      </div>
                      {tier.perks.length ? (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                          {tier.perks.map((perk) => (
                            <li key={perk} className="break-words">
                              {renderSponsorPerk(perk)}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <p className="mt-1 text-xs text-slate-500">
                        {seatsLeft(tier)
                          ? hideCounts
                            ? "Available"
                            : `${seatsLeft(tier)} left`
                          : "Taken"}
                      </p>
                    </li>
                  ))}
                </ul>
                {!user ? (
                  <div className="mt-3">
                    <LinkButton
                      href={`/login?next=/events/${event.slug}%23sponsor`}
                    >
                      Sign in to become a sponsor
                    </LinkButton>
                  </div>
                ) : (
                  <div className="mt-3">
                    <TicketForm
                      eventId={event.id}
                      ambassadorCode={ambassadorCode}
                      price={0}
                      currency={event.currency}
                      seatsLeft={left}
                      hideSeatsLeft={hideCounts}
                      maxPerBooking={maxPerBooking}
                      tiers={sponsorTiers
                        .filter((tier) => tierOnSale(tier))
                        .map((tier) => ({
                          id: tier.id,
                          name: tier.name,
                          price: tier.price,
                          seatsLeft: seatsLeft(tier),
                        }))}
                      defaultName={user.name}
                      defaultEmail={user.email}
                      nameLabel="Business name (as it should appear)"
                    />
                  </div>
                )}
              </div>
            </details>
          </div>
        ) : null}

        {speakers.length ? (
          <Card id="speakers" className="scroll-mt-44">
            <h2 className="font-bold">Speakers & guests</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {speakers.map((speaker) => {
                const photo = speaker.photoUrl || speaker.profile?.avatarUrl;
                const href = speaker.profile?.href ?? null;
                const avatar = photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo}
                    alt={speaker.name}
                    className="aspect-square h-14 w-14 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-square h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-lg font-black text-white">
                    {speaker.name.slice(0, 1).toUpperCase()}
                  </div>
                );
                return (
                  <div key={speaker.id} className="flex gap-3">
                    {href ? (
                      <Link href={href} className="shrink-0">
                        {avatar}
                      </Link>
                    ) : (
                      avatar
                    )}
                    <div className="min-w-0">
                      {href ? (
                        <Link
                          href={href}
                          className="font-semibold text-indigo-700 hover:underline"
                        >
                          {speaker.name}
                        </Link>
                      ) : (
                        <p className="font-semibold text-slate-900">
                          {speaker.name}
                        </p>
                      )}
                      {speaker.bio || speaker.profile?.headline ? (
                        <p className="text-sm text-slate-600">
                          {speaker.bio || speaker.profile?.headline}
                        </p>
                      ) : null}
                      {href ? (
                        <Link
                          href={href}
                          className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                            speaker.profile?.elite
                              ? "bg-amber-100 text-amber-900"
                              : speaker.profile?.business
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {speaker.profile?.elite
                            ? "⭐ GoDesi Elite →"
                            : speaker.profile?.business
                              ? "🏢 GoDesi business →"
                              : "✓ GoDesi profile →"}
                        </Link>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        ) : null}

        {!past && isNye2027(event.slug) ? (
          <Card>
            <NyeExtras />
          </Card>
        ) : null}

        {isNye2027(event.slug) ? (
          <Card className="border-amber-300 bg-gradient-to-r from-amber-50 via-rose-50 to-indigo-50">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-amber-800">
                  Live Shared Photo Album
                </p>
                <h2 className="mt-0.5 text-lg font-black text-slate-900">
                  📸 NYE 2027 Party Photos &amp; Live Show on Facebook.com
                </h2>
                <p className="mt-1 text-sm text-slate-700">
                  See pictures from tonight&apos;s Grand New Year&apos;s Eve Party, upload your own photos &amp; videos to our shared Google Photos album, and catch the <strong>Live Show on Facebook.com</strong>!
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/photos/nye-2027"
                  className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
                >
                  📸 Unlock Official 379 Photos →
                </Link>
                <a
                  href="https://www.youtube.com/playlist?list=PLEkVYwxbudfA&jct=Jjj8NavxypEBIDWnhmRr-w"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-rose-700"
                >
                  🎬 Add &amp; Watch YouTube Videos ↗
                </a>
                <a
                  href="https://photos.app.goo.gl/N8J68h9TrekKjgNs7"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm hover:bg-indigo-50"
                >
                  📱 Upload Phone Shots ↗
                </a>
                <a
                  href="https://www.facebook.com/godesicom/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm hover:bg-indigo-50"
                >
                  📺 Live Show on Facebook ↗
                </a>
              </div>
            </div>
          </Card>
        ) : null}

        {isNye2027(event.slug) ? <NyeRaffleAndGifts /> : null}

        {isNye2027(event.slug) ? (
          <NyeMiniBlogButtons eventSlug={event.slug} />
        ) : null}

        {isNye2027(event.slug) ? <NyeRefundPolicy /> : null}

        <Card id="organizer" className="scroll-mt-44">
          <details className="group">
            <summary className="cursor-pointer font-bold text-slate-900">
              👤 Organiser{event.business ? ` — ${event.business.name}` : ""}
            </summary>
            <div className="mt-3">
              {event.business ? (
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={event.business.logoUrl || "/placeholder-logo.svg"}
                    alt={`${event.business.name} logo`}
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div>
                    <Link
                      href={`/business/${event.business.slug}`}
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      {event.business.name}
                    </Link>
                    <p className="text-sm text-slate-500">
                      {event.business.city}
                    </p>
                  </div>
                </div>
              ) : (
                <PostedBy user={event.organizer} />
              )}
              {event.club ? (
                <p className="mt-2 text-sm text-slate-600">
                  Hosted by{" "}
                  <Link
                    href={`/clubs/${event.club.slug}`}
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    {event.club.name}
                  </Link>{" "}
                  · a GoDesi club
                </p>
              ) : null}
              {event.claimedAt && event.importedFrom ? (
                <p className="mt-2 text-xs text-slate-500">
                  Claimed by the organiser. First listed from{" "}
                  {event.importedFrom}.
                </p>
              ) : null}
            </div>
          </details>
        </Card>

        {user?.id === event.organizerId && event.partnerStatus !== "NONE" ? (
          <EventPartnerProof
            eventId={event.id}
            status={event.partnerStatus}
            bannerUrl={event.partnerBannerUrl}
            standeeUrl={event.partnerStandeeUrl}
            salesUrl={event.partnerSalesUrl}
          />
        ) : null}

        {event.sessions.length ? (
          <Card className="!border-2 !border-indigo-200">
            <h2 className="font-bold">Agenda</h2>
            <ol className="mt-3 space-y-2">
              {event.sessions.map((session, index) => {
                const profile = profileFor(session.speaker);
                return (
                  <li
                    key={session.id}
                    className="flex flex-wrap gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    <p className="w-28 shrink-0 text-sm font-semibold text-indigo-700">
                      {session.startTime
                        ? `${session.startTime}${session.endTime ? `–${session.endTime}` : ""}`
                        : `#${index + 1}`}
                    </p>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        {session.title}
                      </p>
                      <p className="text-sm text-slate-500">
                        {session.stage}
                        {session.stage && session.speaker ? " · " : null}
                        {session.speaker ? (
                          profile ? (
                            <Link
                              href={profile.href}
                              className="font-semibold text-indigo-700 hover:underline"
                            >
                              {session.speaker}
                            </Link>
                          ) : (
                            session.speaker
                          )
                        ) : null}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        ) : null}

        {rsvpOpen && !imported ? (
          <EventRsvpPanel
            event={event}
            rsvps={rsvpRows}
            mine={myRsvp}
            viewer={Boolean(user)}
            canRsvp={canRsvp}
            isOrganizer={
              isOwnerOrDesk ||
              (clubMembership?.role === "ORGANIZER" &&
                clubMembership.status === "ACTIVE")
            }
          />
        ) : null}

        {isOwnerOrDesk ? (
          <EventAttendees
            eventId={event.id}
            slug={event.slug}
            askReferredBy={event.askReferredBy}
            askFood={event.askFood}
          />
        ) : null}

        <Card id="embed" className="scroll-mt-44">
          <details className="group">
            <summary className="cursor-pointer font-bold text-slate-900">
              🌐 Add to your website — Put this event on your own website
            </summary>
            <div className="mt-4 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
              <div className="min-w-0">
                <p className="mb-3 text-sm text-slate-600">
                  Copy this code into your site and the card below appears
                  there, always up to date. Visitors tap it and book here —
                  free, no account needed on their side.
                </p>
                <EventEmbed
                  eventUrl={`${siteUrl()}/events/${event.slug}`}
                  title={event.title}
                />
              </div>

              {isCalendarImport && !event.claimedAt ? (
                <EventClaimPitch
                  anchorId="claim-event"
                  eventId={event.id}
                  slug={event.slug}
                  signedIn={Boolean(user)}
                />
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <p className="text-xs font-black uppercase tracking-wide text-slate-500">
                    Organisers
                  </p>
                  <h3 className="mt-1 text-base font-black text-slate-900">
                    Running your own event?
                  </h3>
                  <p className="mt-2">
                    Listing is free and unlimited. We keep{" "}
                    {platformFeePercent()}% of tickets you sell on the free plan
                    and nothing on a paid plan, and free-entry events never cost
                    anything.
                  </p>
                  <div className="mt-3 flex flex-col gap-2">
                    <LinkButton href="/events/new">
                      Post your event free
                    </LinkButton>
                    <Link
                      href="/events/how-it-works"
                      className="text-sm font-bold text-indigo-600 hover:underline"
                    >
                      Fees, tickets and where you get listed →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </details>
        </Card>

        {thin ? null : <InContentBanner size="leaderboard" />}

        {related.length ? (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">More events like this</h2>
              <Link
                href={`/events?city=${encodeURIComponent(event.city)}`}
                className="text-sm font-semibold text-indigo-600 hover:underline"
              >
                All events in {event.city} →
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <EventCard key={item.id} event={item} variant="tile" />
              ))}
            </div>
          </Card>
        ) : null}
          </div>
        </div>
      </div>

      {thin ? null : <SidebarBanners />}
    </div>
  );
}
