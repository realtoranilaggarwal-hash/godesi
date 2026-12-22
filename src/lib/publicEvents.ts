import { siteUrl } from "@/lib/format";
import { tierOnSale } from "@/lib/ticketTiers";
import {
  type EventSponsorRow,
  sponsorDiscountLabel,
  sponsorPhoto,
} from "@/lib/sponsors";

export const FEED_HEADERS = {
  "access-control-allow-origin": "*",
  "cache-control": "public, s-maxage=600, stale-while-revalidate=3600",
};

type PublicEvent = {
  slug: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date | null;
  venue: string;
  hallName: string | null;
  address: string | null;
  mapsUrl: string | null;
  city: string;
  state: string | null;
  country: string | null;
  features: string[];
  tags: string[];
  eventType: string | null;
  mode: string;
  onlineUrl: string | null;
  websiteUrl: string | null;
  bonusNote: string | null;
  recurrence: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  albumUrl: string | null;
  price: number;
  currency: string;
  seatsTotal: number;
  seatsBooked: number;
  categorySlug: string | null;
  categorySlugs: string[];
  updatedAt: Date;
  createdAt: Date;
  speakers: { name: string; photoUrl: string | null; bio: string | null }[];
  sessions: {
    title: string;
    stage: string | null;
    speaker: string | null;
    startTime: string | null;
    endTime: string | null;
  }[];
  tiers: {
    name: string;
    price: number;
    seatsTotal: number;
    seatsBooked: number;
    kind?: string | null;
    salesStart?: Date | string | null;
    salesEnd?: Date | string | null;
    soldOut?: boolean | null;
    hidden?: boolean | null;
  }[];
  organizer: { name: string | null } | null;
  business: { name: string; slug: string } | null;
  sponsors?: EventSponsorRow[];
};

/**
 * The whole public record of an event, so a Godesi network site can publish a
 * full page of its own instead of a teaser. `ref` tags the links back to
 * godesi.com, where every booking is completed.
 */
export function eventJson(event: PublicEvent, ref?: string) {
  const base = siteUrl();
  const suffix = ref ? `?ref=${encodeURIComponent(ref)}` : "";
  const now = new Date();
  const visibleTiers = event.tiers.filter(
    (tier) =>
      !tier.hidden &&
      tier.kind !== "ARCHIVED" &&
      tier.kind !== "ARCHIVED_SPONSOR",
  );
  const serializedTiers = visibleTiers.map((tier) => ({
    name: tier.name,
    price: tier.price,
    salesStart: tier.salesStart ?? null,
    seatsLeft: tierOnSale(
      {
        salesStart: tier.salesStart ?? null,
        salesEnd: tier.salesEnd ?? null,
        kind: tier.kind,
        soldOut: tier.soldOut,
        hidden: tier.hidden,
      },
      now,
    )
      ? Math.max(tier.seatsTotal - tier.seatsBooked, 0)
      : 0,
  }));
  const rawSeatsLeft = Math.max(event.seatsTotal - event.seatsBooked, 0);
  const hasUpcomingTier =
    rawSeatsLeft > 0 &&
    visibleTiers.some((tier) => {
      if (tier.soldOut) return false;
      const start = tier.salesStart ? new Date(tier.salesStart) : null;
      return (
        Boolean(start && start > now) &&
        Math.max(tier.seatsTotal - tier.seatsBooked, 0) > 0
      );
    });
  const seatsLeft = visibleTiers.length
    ? Math.min(
        rawSeatsLeft,
        serializedTiers.reduce((sum, tier) => sum + tier.seatsLeft, 0),
      )
    : rawSeatsLeft;
  const soldOut = visibleTiers.length
    ? seatsLeft === 0 && !hasUpcomingTier
    : event.seatsTotal > 0 && seatsLeft === 0;

  return {
    slug: event.slug,
    title: event.title,
    description: event.description,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    venue: event.venue,
    hallName: event.hallName,
    address: event.address,
    mapsUrl: event.mapsUrl,
    city: event.city,
    state: event.state,
    country: event.country,
    features: event.features,
    tags: event.tags,
    eventType: event.eventType,
    mode: event.mode,
    onlineUrl: event.onlineUrl,
    organizerWebsite: event.websiteUrl,
    bonusNote: event.bonusNote,
    recurrence: event.recurrence,
    imageUrl: event.imageUrl,
    videoUrl: event.videoUrl,
    albumUrl: event.albumUrl,
    price: event.price,
    currency: event.currency,
    seatsTotal: event.seatsTotal,
    seatsLeft,
    soldOut,
    categorySlug: event.categorySlug,
    categorySlugs: event.categorySlugs,
    organizer: event.business?.name ?? event.organizer?.name ?? null,
    organizerUrl: event.business
      ? `${base}/business/${event.business.slug}`
      : null,
    speakers: event.speakers,
    sessions: event.sessions,
    tiers: serializedTiers,
    /** Organiser-approved sponsors only; no private contact details. */
    sponsors: (event.sponsors ?? [])
      .filter((sponsor) => sponsor.status === "APPROVED")
      .map((sponsor) => {
        const coupon = sponsor.coupon?.active ? sponsor.coupon : null;
        const photo = sponsorPhoto(sponsor);
        return {
          name: sponsor.business.name,
          category: sponsor.business.category,
          city: sponsor.business.city,
          photoUrl: photo && photo.startsWith("/") ? `${base}${photo}` : photo,
          url: `${base}/business/${sponsor.business.slug}`,
          offer: sponsor.offer,
          buyerGift: sponsor.buyerGift,
          discountKind: coupon?.discountKind ?? null,
          discountAmount: coupon?.amount ?? null,
          discountLabel: coupon ? sponsorDiscountLabel(sponsor) : null,
          /** When the code stops working, for a countdown; null if it never expires. */
          discountEndsAt:
            coupon && sponsorDiscountLabel(sponsor) ? coupon.expiresAt : null,
        };
      }),
    sponsorSignupUrl: `${base}/dashboard/sponsor`,
    updatedAt: event.updatedAt,
    createdAt: event.createdAt,
    url: `${base}/events/${event.slug}${suffix}`,
    ticketUrl: `${base}/events/${event.slug}${suffix}`,
  };
}
