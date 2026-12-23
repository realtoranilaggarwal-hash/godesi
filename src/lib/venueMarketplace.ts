import { slugify } from "@/lib/slug";

export type UsStateInfo = {
  code: string;
  name: string;
  slug: string;
  phase: 1 | 2 | 3 | 4;
};

export const US_STATES: UsStateInfo[] = [
  { code: "AL", name: "Alabama", slug: "alabama", phase: 4 },
  { code: "AK", name: "Alaska", slug: "alaska", phase: 4 },
  { code: "AZ", name: "Arizona", slug: "arizona", phase: 4 },
  { code: "AR", name: "Arkansas", slug: "arkansas", phase: 4 },
  { code: "CA", name: "California", slug: "california", phase: 3 },
  { code: "CO", name: "Colorado", slug: "colorado", phase: 4 },
  { code: "CT", name: "Connecticut", slug: "connecticut", phase: 2 },
  { code: "DE", name: "Delaware", slug: "delaware", phase: 2 },
  { code: "DC", name: "District of Columbia", slug: "district-of-columbia", phase: 4 },
  { code: "FL", name: "Florida", slug: "florida", phase: 3 },
  { code: "GA", name: "Georgia", slug: "georgia", phase: 3 },
  { code: "HI", name: "Hawaii", slug: "hawaii", phase: 4 },
  { code: "ID", name: "Idaho", slug: "idaho", phase: 4 },
  { code: "IL", name: "Illinois", slug: "illinois", phase: 3 },
  { code: "IN", name: "Indiana", slug: "indiana", phase: 4 },
  { code: "IA", name: "Iowa", slug: "iowa", phase: 4 },
  { code: "KS", name: "Kansas", slug: "kansas", phase: 4 },
  { code: "KY", name: "Kentucky", slug: "kentucky", phase: 4 },
  { code: "LA", name: "Louisiana", slug: "louisiana", phase: 4 },
  { code: "ME", name: "Maine", slug: "maine", phase: 4 },
  { code: "MD", name: "Maryland", slug: "maryland", phase: 4 },
  { code: "MA", name: "Massachusetts", slug: "massachusetts", phase: 4 },
  { code: "MI", name: "Michigan", slug: "michigan", phase: 4 },
  { code: "MN", name: "Minnesota", slug: "minnesota", phase: 4 },
  { code: "MS", name: "Mississippi", slug: "mississippi", phase: 4 },
  { code: "MO", name: "Missouri", slug: "missouri", phase: 4 },
  { code: "MT", name: "Montana", slug: "montana", phase: 4 },
  { code: "NE", name: "Nebraska", slug: "nebraska", phase: 4 },
  { code: "NV", name: "Nevada", slug: "nevada", phase: 4 },
  { code: "NH", name: "New Hampshire", slug: "new-hampshire", phase: 4 },
  { code: "NJ", name: "New Jersey", slug: "new-jersey", phase: 1 },
  { code: "NM", name: "New Mexico", slug: "new-mexico", phase: 4 },
  { code: "NY", name: "New York", slug: "new-york", phase: 2 },
  { code: "NC", name: "North Carolina", slug: "north-carolina", phase: 4 },
  { code: "ND", name: "North Dakota", slug: "north-dakota", phase: 4 },
  { code: "OH", name: "Ohio", slug: "ohio", phase: 4 },
  { code: "OK", name: "Oklahoma", slug: "oklahoma", phase: 4 },
  { code: "OR", name: "Oregon", slug: "oregon", phase: 4 },
  { code: "PA", name: "Pennsylvania", slug: "pennsylvania", phase: 2 },
  { code: "RI", name: "Rhode Island", slug: "rhode-island", phase: 4 },
  { code: "SC", name: "South Carolina", slug: "south-carolina", phase: 4 },
  { code: "SD", name: "South Dakota", slug: "south-dakota", phase: 4 },
  { code: "TN", name: "Tennessee", slug: "tennessee", phase: 4 },
  { code: "TX", name: "Texas", slug: "texas", phase: 3 },
  { code: "UT", name: "Utah", slug: "utah", phase: 4 },
  { code: "VT", name: "Vermont", slug: "vermont", phase: 4 },
  { code: "VA", name: "Virginia", slug: "virginia", phase: 4 },
  { code: "WA", name: "Washington", slug: "washington", phase: 4 },
  { code: "WV", name: "West Virginia", slug: "west-virginia", phase: 4 },
  { code: "WI", name: "Wisconsin", slug: "wisconsin", phase: 4 },
  { code: "WY", name: "Wyoming", slug: "wyoming", phase: 4 },
];

const STATE_BY_KEY = new Map<string, UsStateInfo>();
for (const s of US_STATES) {
  STATE_BY_KEY.set(s.code.toLowerCase(), s);
  STATE_BY_KEY.set(s.name.toLowerCase(), s);
  STATE_BY_KEY.set(s.slug.toLowerCase(), s);
}

export function findUsState(raw?: string | null): UsStateInfo | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  return STATE_BY_KEY.get(cleaned) ?? STATE_BY_KEY.get(slugify(cleaned)) ?? null;
}

export function normalizeCitySlug(city?: string | null): string | null {
  if (!city) return null;
  const s = slugify(city.trim());
  return s || null;
}

export type VenueCategoryInfo = {
  slug: string;
  label: string;
  emoji: string;
};

export const VENUE_CATEGORIES: VenueCategoryInfo[] = [
  { slug: "banquet-halls", label: "Banquet Halls", emoji: "🏛️" },
  { slug: "wedding-venues", label: "Wedding Venues", emoji: "💍" },
  { slug: "convention-centers", label: "Convention Centers", emoji: "🏟️" },
  { slug: "hotels-resorts", label: "Hotels & Resorts", emoji: "🏨" },
  { slug: "restaurants-private-dining", label: "Restaurants & Private Dining", emoji: "🍽️" },
  { slug: "country-clubs", label: "Country Clubs", emoji: "⛳" },
  { slug: "outdoor-venues", label: "Outdoor Venues", emoji: "🌿" },
  { slug: "farms-barns", label: "Farms & Barns", emoji: "🌾" },
  { slug: "party-halls", label: "Party Halls", emoji: "🎉" },
  { slug: "community-centers", label: "Community Centers", emoji: "🤝" },
  { slug: "corporate-event-spaces", label: "Corporate Event Spaces", emoji: "💼" },
  { slug: "conference-centers", label: "Conference Centers", emoji: "🎤" },
  { slug: "religious-cultural-spaces", label: "Religious & Cultural Event Spaces", emoji: "🛕" },
  { slug: "rooftop-venues", label: "Rooftop Venues", emoji: "🌆" },
  { slug: "waterfront-venues", label: "Waterfront Venues", emoji: "🌊" },
  { slug: "stadiums-large-spaces", label: "Stadiums & Large Event Spaces", emoji: "🎪" },
];

export const VENUE_CATEGORY_MAP = new Map(
  VENUE_CATEGORIES.map((c) => [c.slug, c]),
);

export function venueCategoryLabel(slug: string): string {
  return VENUE_CATEGORY_MAP.get(slug)?.label ?? slug;
}

export const VENUE_EVENT_TYPES = [
  "Weddings",
  "Receptions",
  "Engagements",
  "Birthdays",
  "Anniversaries",
  "Baby Showers",
  "Graduation Parties",
  "Corporate Meetings",
  "Conferences",
  "Fundraisers",
  "Cultural Events",
  "Religious Events",
  "Private Parties",
] as const;

export const VENUE_FACILITIES = [
  "Parking Available",
  "Valet Parking",
  "Wheelchair Accessible",
  "Bridal Suite",
  "Changing Rooms",
  "Restrooms",
  "Dance Floor",
  "Stage",
  "Professional Lighting",
  "Sound System",
  "Projector & Screens",
  "Wi-Fi",
  "Hotel Accommodation",
] as const;

export const VENUE_CATERING_OPTIONS = [
  "In-House Catering",
  "Outside Catering Allowed",
  "Vegetarian",
  "Vegan",
  "Jain Food",
  "Swaminarayan Food",
  "Halal",
  "Kosher",
  "Gluten-Free",
  "Indian Cuisine",
  "Gujarati Cuisine",
  "Punjabi Cuisine",
  "South Indian Cuisine",
  "American Cuisine",
  "Other Cuisines",
] as const;

export const VENUE_CAPACITY_RANGES = [
  { value: "", label: "Any guest count", min: 0 },
  { value: "50", label: "50+ guests", min: 50 },
  { value: "100", label: "100+ guests", min: 100 },
  { value: "250", label: "250+ guests", min: 250 },
  { value: "500", label: "500+ guests", min: 500 },
  { value: "1000", label: "1,000+ guests", min: 1000 },
] as const;

export function venueStatePath(stateSlug: string): string {
  return `/venues/usa/${encodeURIComponent(stateSlug)}`;
}

export function venueCityPath(stateSlug: string, citySlug: string): string {
  return `/venues/${encodeURIComponent(stateSlug)}/${encodeURIComponent(citySlug)}`;
}

export function venueSeoPath(venue: {
  id: string;
  slug?: string | null;
  state?: string | null;
  stateSlug?: string | null;
  city?: string | null;
  citySlug?: string | null;
}): string {
  const sSlug = findUsState(venue.state)?.slug || venue.stateSlug || null;
  const cSlug = normalizeCitySlug(venue.city) || venue.citySlug || null;
  const vSlug = venue.slug || null;
  if (sSlug && cSlug && vSlug && cSlug !== "halls") {
    return `/venues/${encodeURIComponent(sSlug)}/${encodeURIComponent(cSlug)}/${encodeURIComponent(vSlug)}`;
  }
  return `/venues/${encodeURIComponent(vSlug ?? venue.id)}`;
}

export function formatMoneyCents(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

export function buildVenueJsonLd(
  venue: {
    id: string;
    slug?: string | null;
    name: string;
    description?: string | null;
    address?: string | null;
    city: string;
    state?: string | null;
    stateSlug?: string | null;
    citySlug?: string | null;
    zipCode?: string | null;
    country?: string | null;
    bookingPhone?: string | null;
    website?: string | null;
    coverPhotoUrl?: string | null;
    maxCapacity?: number | null;
  },
  origin: string,
) {
  const url = `${origin}${venueSeoPath(venue)}`;
  return {
    "@context": "https://schema.org",
    "@type": ["EventVenue", "LocalBusiness"],
    name: venue.name,
    url,
    description:
      venue.description ||
      `${venue.name} in ${venue.city}${venue.state ? `, ${venue.state}` : ""} — wedding, banquet, and event venue on GoDesi.`,
    ...(venue.coverPhotoUrl
      ? {
          image: venue.coverPhotoUrl.startsWith("http")
            ? venue.coverPhotoUrl
            : `${origin}${venue.coverPhotoUrl}`,
        }
      : {}),
    ...(venue.bookingPhone ? { telephone: venue.bookingPhone } : {}),
    ...(venue.website ? { sameAs: [venue.website] } : {}),
    ...(venue.maxCapacity ? { maximumAttendeeCapacity: venue.maxCapacity } : {}),
    address: {
      "@type": "PostalAddress",
      ...(venue.address ? { streetAddress: venue.address } : {}),
      addressLocality: venue.city,
      ...(venue.state ? { addressRegion: venue.state } : {}),
      ...(venue.zipCode ? { postalCode: venue.zipCode } : {}),
      addressCountry: venue.country || "US",
    },
  };
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildBreadcrumbJsonLd(
  items: { name: string; url: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
