import type {
  Furnishing,
  GenderPreference,
  ListingKind,
  Prisma,
} from "@prisma/client";
import { formatMoney } from "@/lib/format";

export type ListingSection = "real-estate" | "rooms" | "marketplace";

export const KIND_LABELS: Record<ListingKind, string> = {
  PROPERTY_SALE: "Property for sale",
  PROPERTY_RENT: "Property for rent",
  ROOM_WANTED: "Looking for a room",
  ROOM_OFFERED: "Room available",
  MARKETPLACE: "Item for sale",
};

/** The Buy & sell tree lives under this directory category. */
export const MARKETPLACE_ROOT = "buy-sell";

/** Buy & sell categories for things that change hands online, not in person. */
export const DIGITAL_CATEGORIES = [
  { slug: "buy-sell-domains-and-websites", name: "Domains & websites", icon: "🌐" },
  { slug: "buy-sell-digital-products-and-downloads", name: "Digital products & downloads", icon: "💾" },
  { slug: "buy-sell-nfts-and-digital-collectibles", name: "NFTs & digital collectibles", icon: "🖼️" },
  { slug: "buy-sell-event-tickets", name: "Event tickets", icon: "🎟️" },
  { slug: "buy-sell-gift-cards-and-vouchers", name: "Gift cards & vouchers", icon: "🎁" },
] as const;

/** Resold tickets and gift cards are where most buy & sell scams happen. */
const SCAM_PRONE = new Set<string>([
  "buy-sell-event-tickets",
  "buy-sell-gift-cards-and-vouchers",
]);

export function isDigitalCategory(slug?: string | null) {
  return !!slug && DIGITAL_CATEGORIES.some((category) => category.slug === slug);
}

export function isScamProneCategory(slug?: string | null) {
  return !!slug && SCAM_PRONE.has(slug);
}

export const FURNISHING_LABELS: Record<Furnishing, string> = {
  FURNISHED: "Furnished",
  SEMI_FURNISHED: "Semi-furnished",
  UNFURNISHED: "Unfurnished",
};

export const GENDER_LABELS: Record<GenderPreference, string> = {
  ANY: "Anyone",
  MALE: "Male only",
  FEMALE: "Female only",
};

export const SECTION_KINDS: Record<ListingSection, ListingKind[]> = {
  "real-estate": ["PROPERTY_SALE", "PROPERTY_RENT"],
  rooms: ["ROOM_WANTED", "ROOM_OFFERED"],
  marketplace: ["MARKETPLACE"],
};

/** Rooms are always monthly; sales and items are one-off prices. */
export function isMonthly(kind: ListingKind) {
  return (
    kind === "PROPERTY_RENT" ||
    kind === "ROOM_OFFERED" ||
    kind === "ROOM_WANTED"
  );
}

export function priceLabel(listing: {
  price: number;
  currency: string;
  perMonth: boolean;
}) {
  if (!listing.price) return "Price on request";
  const amount = formatMoney(listing.price, listing.currency);
  return listing.perMonth ? `${amount}/month` : amount;
}

/** Buy & sell items are checked with the seller after this many days. */
export const LISTING_CHECK_DAYS = 30;
/** An item drops off the marketplace this long after an unanswered check. */
export const LISTING_REPLY_DAYS = 14;

export type ListingFilters = {
  kind?: string;
  city?: string;
  max?: string;
  furnishing?: string;
  gender?: string;
  bedrooms?: string;
  category?: string;
  q?: string;
};

function intOrNull(value?: string) {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  // Clamped to int4 so a long number pasted into a filter box cannot reach
  // Prisma, which rejects anything wider than the column.
  return Math.min(parsed, 2_147_483_647);
}

/** Builds the Prisma filter for a section page from URL search params. */
export function listingWhere(
  section: ListingSection,
  filters: ListingFilters,
): Prisma.ListingWhereInput {
  const kinds = SECTION_KINDS[section];
  const kind =
    filters.kind && kinds.includes(filters.kind as ListingKind)
      ? (filters.kind as ListingKind)
      : null;
  const max = intOrNull(filters.max);
  const bedrooms = intOrNull(filters.bedrooms);

  const replyCutoff = new Date(Date.now() - LISTING_REPLY_DAYS * 86_400_000);

  return {
    status: "APPROVED",
    kind: kind ? kind : { in: kinds },
    ...(section === "marketplace"
      ? {
          AND: [
            {
              OR: [
                { availabilityAskedAt: null },
                { availabilityAskedAt: { gt: replyCutoff } },
              ],
            },
          ],
        }
      : {}),
    ...(filters.city
      ? { city: { contains: filters.city, mode: "insensitive" } }
      : {}),
    ...(max ? { price: { lte: max, gt: 0 } } : {}),
    ...(bedrooms ? { bedrooms: { gte: bedrooms } } : {}),
    ...(filters.category ? { categorySlug: filters.category } : {}),
    ...(filters.furnishing && filters.furnishing in FURNISHING_LABELS
      ? { furnishing: filters.furnishing as Furnishing }
      : {}),
    ...(filters.gender &&
    filters.gender in GENDER_LABELS &&
    filters.gender !== "ANY"
      ? { genderPref: { in: [filters.gender as GenderPreference, "ANY"] } }
      : {}),
    ...(filters.q
      ? {
          OR: [
            { title: { contains: filters.q, mode: "insensitive" } },
            { description: { contains: filters.q, mode: "insensitive" } },
            { area: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}

export const LISTING_INCLUDE = {
  images: { orderBy: { sortOrder: "asc" } },
  vehicle: true,
  owner: {
    select: {
      name: true,
      username: true,
      avatarUrl: true,
      plan: true,
      planExpiresAt: true,
    },
  },
} satisfies Prisma.ListingInclude;
