import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { venueNameKey } from "@/lib/venueNames";
import { findUsState, normalizeCitySlug } from "@/lib/venueMarketplace";

/** How many venues the event form's dropdown offers. */
const SUGGESTION_LIMIT = 500;

/** Unique public slug for a venue, e.g. royal-alberts-palace-fords. */
export async function uniqueVenueSlug(name: string, city: string, skipId?: string) {
  const base = slugify(`${name} ${city}`).slice(0, 80) || "venue";
  let slug = base;
  for (let n = 2; ; n++) {
    const clash = await db.venue.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!clash || clash.id === skipId) return slug;
    slug = `${base}-${n}`;
  }
}

/**
 * Saves the venue an organiser picked or typed so the next one can pick it
 * instead of retyping it, and remembers each hall used there. Existing details
 * are only filled in, never overwritten with blanks. Matching ignores case so a
 * venue picked from the list is found again after the form title-cases it.
 */
/**
 * The venue already listed under this name in this city, ignoring spelling
 * differences like "Royal Albert's Palace" vs "Royal Albert Palace".
 */
export async function findSameVenue(name: string, city: string) {
  const inCity = await db.venue.findMany({
    where: { city: { equals: city, mode: "insensitive" } },
  });
  const lower = name.trim().toLowerCase();
  const key = venueNameKey(name);
  return (
    inCity.find((venue) => venue.name.toLowerCase() === lower) ??
    (key
      ? inCity.find((venue) => venueNameKey(venue.name) === key)
      : undefined) ??
    null
  );
}

function mergeHalls(existing: string[], incoming: string[]) {
  if (!incoming.length) return existing;
  const maxHalls = Math.max(30, existing.length);
  const seen = new Set(existing.map((item) => item.trim().toLowerCase()));
  const merged = [...existing];
  for (const raw of incoming) {
    if (merged.length >= maxHalls) break;
    const hall = raw.trim().slice(0, 80);
    const key = hall.toLowerCase();
    if (!hall || seen.has(key)) continue;
    seen.add(key);
    merged.push(hall);
  }
  return merged;
}

export async function rememberVenue({
  name,
  city,
  state,
  country,
  address,
  mapsUrl,
  website,
  hall,
  halls: incomingHalls,
  bookable,
  bookingEmail,
  bookingPhone,
}: {
  name: string;
  city: string;
  state?: string | null;
  country?: string | null;
  address?: string | null;
  mapsUrl?: string | null;
  website?: string | null;
  hall?: string | null;
  halls?: string[];
  bookable?: boolean;
  bookingEmail?: string | null;
  bookingPhone?: string | null;
}) {
  const existing = await findSameVenue(name, city);
  const requestedHalls = [
    ...(incomingHalls ?? []),
    ...(hall ? [hall] : []),
  ];

  const resolvedState = findUsState(state);
  const resolvedStateSlug = resolvedState?.slug ?? (state ? slugify(state) || null : null);
  const resolvedCitySlug = normalizeCitySlug(city);

  if (!existing) {
    return db.venue.create({
      data: {
        name,
        city,
        citySlug: resolvedCitySlug,
        slug: await uniqueVenueSlug(name, city),
        state: resolvedState?.code ?? state ?? null,
        stateSlug: resolvedStateSlug,
        country: country ?? (resolvedState ? "USA" : null),
        address: address ?? null,
        mapsUrl: mapsUrl ?? null,
        website: website ?? null,
        halls: mergeHalls([], requestedHalls),
        bookable: bookable ?? true,
        bookingEmail: bookingEmail ?? null,
        bookingPhone: bookingPhone ?? null,
      },
    });
  }

  const halls = mergeHalls(existing.halls, requestedHalls);
  const existingStateSlug =
    existing.stateSlug ??
    findUsState(existing.state)?.slug ??
    resolvedStateSlug;
  const existingCitySlug =
    existing.citySlug ?? normalizeCitySlug(existing.city) ?? resolvedCitySlug;

  return db.venue.update({
    where: { id: existing.id },
    data: {
      slug:
        existing.slug ??
        (await uniqueVenueSlug(existing.name, existing.city, existing.id)),
      state: existing.state ?? resolvedState?.code ?? state ?? null,
      stateSlug: existingStateSlug,
      citySlug: existingCitySlug,
      country: existing.country ?? country ?? null,
      address: existing.address ?? address ?? null,
      mapsUrl: existing.mapsUrl ?? mapsUrl ?? null,
      website: existing.website ?? website ?? null,
      halls,
    },
  });
}

/** Venues already on Godesi, for the event form's dropdown. */
export function venueSuggestions() {
  return db.venue.findMany({
    orderBy: [{ city: "asc" }, { name: "asc" }],
    take: SUGGESTION_LIMIT,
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
}

/** Where a venue's own page lives; older rows without a slug use their id. */
export function venuePath(venue: { slug: string | null; id: string }) {
  return `/venues/${venue.slug ?? venue.id}`;
}

/** URL slug for a hall name, e.g. "Royal Grand Ballroom" -> "royal-grand-ballroom". */
export function hallSlug(hall: string) {
  return slugify(hall).slice(0, 80) || "hall";
}

/** Dedicated page URL for a specific hall inside a venue. */
export function venueHallPath(
  venue: { slug: string | null; id: string },
  hall: string,
) {
  return `${venuePath(venue)}/halls/${hallSlug(hall)}`;
}

/** Matches a URL hallSlug back to the venue's stored hall name. */
export function findVenueHall(
  venue: { halls: string[] },
  hallKey: string,
): string | null {
  let decoded = hallKey;
  try {
    decoded = decodeURIComponent(hallKey);
  } catch {
    decoded = hallKey;
  }
  const trimmed = decoded.trim();
  const keySlug = hallSlug(trimmed);
  return (
    venue.halls.find((hall) => hallSlug(hall) === keySlug) ??
    venue.halls.find((hall) => hall.toLowerCase() === trimmed.toLowerCase()) ??
    null
  );
}

/** Pre-filled /events/new URL that selects this venue (and optionally this hall). */
export function eventPostUrlForVenue(
  venue: { slug: string | null; id: string },
  hall?: string | null,
) {
  const params = new URLSearchParams({ venue: venue.slug ?? venue.id });
  if (hall) params.set("hall", hall);
  return `/events/new?${params.toString()}`;
}

/** Finds a venue by its slug, or by id for links made before slugs existed. */
export function findVenue(key: string) {
  return db.venue.findFirst({
    where: { OR: [{ slug: key }, { id: key }] },
    include: {
      photos: { orderBy: { sortOrder: "asc" } },
      hallRecords: {
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      },
    },
  });
}

/** Finds a venue for the SEO route /venues/[stateSlug]/[citySlug]/[venueSlug]. */
export async function findVenueBySeoSlug(
  stateSlug: string,
  citySlug: string,
  venueSlug: string,
) {
  const byExact = await db.venue.findFirst({
    where: {
      slug: venueSlug,
      stateSlug,
      citySlug,
    },
    include: {
      photos: { orderBy: { sortOrder: "asc" } },
      hallRecords: {
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      },
    },
  });
  if (byExact) return byExact;

  // Fallback for venues whose slug exists before stateSlug/citySlug backfill.
  const candidate = await findVenue(venueSlug);
  if (!candidate) return null;
  const cState = candidate.stateSlug ?? findUsState(candidate.state)?.slug;
  const cCity = candidate.citySlug ?? normalizeCitySlug(candidate.city);
  if (cState === stateSlug && cCity === citySlug) return candidate;
  return null;
}

/** Venue owners (approved claim) and staff may edit a venue page. */
export function canEditVenue(
  user: { id: string; role: string } | null,
  venue: { ownerId: string | null },
) {
  if (!user) return false;
  return (
    user.role === "ADMIN" ||
    user.role === "MODERATOR" ||
    venue.ownerId === user.id
  );
}
