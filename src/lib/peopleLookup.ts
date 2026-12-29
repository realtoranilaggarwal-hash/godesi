import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ELITE_TALENTS } from "@/lib/elite";

/** Members a speaker or tag may stay linked to, even while their page is hidden. */
const LINKABLE_PROFILE = {
  emailVerifiedAt: { not: null },
  bannedAt: null,
  username: { not: null },
} satisfies Prisma.UserWhereInput;

/** Only profiles that resolve to a public godesi.com/<username> page. */
export const PUBLIC_PROFILE = {
  ...LINKABLE_PROFILE,
  personalProfileHidden: false,
} satisfies Prisma.UserWhereInput;

const MATCH_FIELDS = {
  id: true,
  name: true,
  username: true,
  avatarUrl: true,
  headline: true,
  location: true,
} as const;

export type ProfileMatch = Prisma.UserGetPayload<{
  select: typeof MATCH_FIELDS;
}>;

/** "Jason Miller", "jasonmiller" and "jason-miller" all reduce to "jasonmiller". */
export function nameKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9\u00c0-\uffff]/g, "");
}

/** Users whose name or handle, with spaces and punctuation removed, matches. */
async function idsBySquashedName(keys: string[], partial: boolean) {
  if (!keys.length) return [];
  const patterns = partial ? keys.map((key) => `%${key}%`) : keys;
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM "User"
    WHERE regexp_replace(lower(name), '[^[:alnum:]]', '', 'g') LIKE ANY(${patterns})
       OR regexp_replace(lower(coalesce(username, '')), '[^[:alnum:]]', '', 'g') LIKE ANY(${patterns})
    LIMIT 50`;
  return rows.map((row) => row.id);
}

/**
 * Members whose name contains every word typed, for the speaker picker —
 * plus members whose name or handle matches with the spaces left out.
 */
export async function findProfilesByName(
  query: string,
  take = 5,
): Promise<ProfileMatch[]> {
  const words = query.trim().split(/\s+/).filter(Boolean).slice(0, 4);
  if (!words.length || words.join("").length < 3) return [];
  const key = nameKey(query);
  const squashed = key.length >= 4 ? await idsBySquashedName([key], true) : [];
  return db.user.findMany({
    where: {
      ...PUBLIC_PROFILE,
      OR: [
        {
          AND: words.map((word) => ({
            name: { contains: word, mode: "insensitive" as const },
          })),
        },
        { id: { in: squashed } },
      ],
    },
    select: MATCH_FIELDS,
    orderBy: [{ avatarUrl: "desc" }, { createdAt: "asc" }],
    take,
  });
}

/**
 * Same-name match (ignoring case, spaces and punctuation, or the member's
 * handle) for speakers typed in without picking a profile. Keyed by `nameKey`.
 */
export async function matchProfilesByExactName(
  names: string[],
): Promise<Map<string, ProfileMatch>> {
  const wanted = Array.from(
    new Set(names.map(nameKey).filter((key) => key.length >= 4)),
  );
  if (!wanted.length) return new Map();
  const ids = await idsBySquashedName(wanted, false);
  if (!ids.length) return new Map();
  const users = await db.user.findMany({
    where: { ...PUBLIC_PROFILE, id: { in: ids } },
    select: MATCH_FIELDS,
    orderBy: { createdAt: "asc" },
  });
  const byName = new Map<string, ProfileMatch>();
  for (const user of users) {
    for (const key of [nameKey(user.name), nameKey(user.username ?? "")]) {
      if (key && !byName.has(key)) byName.set(key, user);
    }
  }
  return byName;
}

/** Confirms a picked profile id still points at a linkable member. */
export async function publicProfileIds(ids: string[]): Promise<Set<string>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return new Set();
  const users = await db.user.findMany({
    where: { ...LINKABLE_PROFILE, id: { in: unique } },
    select: { id: true },
  });
  return new Set(users.map((user) => user.id));
}

const BUSINESS_MATCH_FIELDS = {
  id: true,
  name: true,
  slug: true,
  city: true,
  state: true,
  logoUrl: true,
} as const;

export type BusinessMatch = Prisma.BusinessGetPayload<{
  select: typeof BUSINESS_MATCH_FIELDS;
}>;

/** Approved GoDesi businesses matching the typed name/slug, for speaker/guest pickers. */
export async function findBusinessesByName(
  query: string,
  take = 5,
): Promise<BusinessMatch[]> {
  const words = query.trim().split(/\s+/).filter(Boolean).slice(0, 4);
  if (!words.length || words.join("").length < 3) return [];
  const key = nameKey(query);
  const squashed =
    key.length >= 3
      ? (
          await db.$queryRaw<{ id: string }[]>`
            SELECT id FROM "Business"
            WHERE status = 'APPROVED'
              AND (
                regexp_replace(lower(name), '[^[:alnum:]]', '', 'g') LIKE ${`%${key}%`}
                OR regexp_replace(lower(slug), '[^[:alnum:]]', '', 'g') LIKE ${`%${key}%`}
              )
            LIMIT 30`
        ).map((row) => row.id)
      : [];
  return db.business.findMany({
    where: {
      status: "APPROVED",
      OR: [
        {
          AND: words.map((word) => ({
            name: { contains: word, mode: "insensitive" as const },
          })),
        },
        ...(squashed.length ? [{ id: { in: squashed } }] : []),
      ],
    },
    select: BUSINESS_MATCH_FIELDS,
    orderBy: [{ featuredRank: "desc" }, { createdAt: "asc" }],
    take,
  });
}

/** Confirms a picked business id points at an approved GoDesi business. */
export async function publicBusinessIds(ids: string[]): Promise<Set<string>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return new Set();
  const rows = await db.business.findMany({
    where: { status: "APPROVED", id: { in: unique } },
    select: { id: true },
  });
  return new Set(rows.map((row) => row.id));
}

export const ELITE_SPEAKER_FIELDS = {
  id: true,
  slug: true,
  fullName: true,
  businessName: true,
  category: true,
  city: true,
  state: true,
  photoUrl: true,
  talents: true,
  talentNote: true,
} as const;

export type EliteSpeakerMatch = Prisma.EliteEntryGetPayload<{
  select: typeof ELITE_SPEAKER_FIELDS;
}>;

const ELITE_SPEAKER_ORDER: Prisma.EliteEntryOrderByWithRelationInput[] = [
  { badge: "desc" },
  { rankCents: "desc" },
  { publishedAt: "desc" },
];

/**
 * Published GoDesi Elite members who opted in (`availableForEvents: true`) to
 * be suggested to event organizers as speakers or performers.
 */
export async function findAvailableEliteSpeakers({
  query = "",
  city = "",
  category = "",
  take = 6,
}: {
  query?: string;
  city?: string;
  category?: string;
  take?: number;
} = {}): Promise<EliteSpeakerMatch[]> {
  const baseWhere: Prisma.EliteEntryWhereInput = {
    status: "PUBLISHED",
    availableForEvents: true,
  };
  const trimmedQuery = query.trim();
  const trimmedCity = city.trim();
  const trimmedCategory = category.trim();

  if (trimmedQuery) {
    const words = trimmedQuery.split(/\s+/).filter(Boolean).slice(0, 4);
    if (!words.length || words.join("").length < 2) return [];
    const matchingTalents = ELITE_TALENTS.filter((talent) =>
      words.some((word) => talent.toLowerCase().includes(word.toLowerCase())),
    );
    return db.eliteEntry.findMany({
      where: {
        ...baseWhere,
        OR: [
          {
            AND: words.map((word) => ({
              fullName: { contains: word, mode: "insensitive" as const },
            })),
          },
          { businessName: { contains: trimmedQuery, mode: "insensitive" } },
          { talentNote: { contains: trimmedQuery, mode: "insensitive" } },
          { category: { contains: trimmedQuery, mode: "insensitive" } },
          { city: { contains: trimmedQuery, mode: "insensitive" } },
          ...(matchingTalents.length
            ? [{ talents: { hasSome: matchingTalents } }]
            : []),
        ],
      },
      select: ELITE_SPEAKER_FIELDS,
      orderBy: ELITE_SPEAKER_ORDER,
      take,
    });
  }

  // Suggestion mode: prioritize matches for the event's city/category, then
  // backfill with other opted-in Elite speakers so organizers always see picks.
  const localMatches =
    trimmedCity || trimmedCategory
      ? await db.eliteEntry.findMany({
          where: {
            ...baseWhere,
            OR: [
              ...(trimmedCity
                ? [{ city: { equals: trimmedCity, mode: "insensitive" as const } }]
                : []),
              ...(trimmedCategory
                ? [
                    {
                      category: {
                        contains: trimmedCategory,
                        mode: "insensitive" as const,
                      },
                    },
                  ]
                : []),
            ],
          },
          select: ELITE_SPEAKER_FIELDS,
          orderBy: ELITE_SPEAKER_ORDER,
          take,
        })
      : [];

  if (localMatches.length >= take) return localMatches;

  const fallback = await db.eliteEntry.findMany({
    where: {
      ...baseWhere,
      ...(localMatches.length
        ? { id: { notIn: localMatches.map((item) => item.id) } }
        : {}),
    },
    select: ELITE_SPEAKER_FIELDS,
    orderBy: ELITE_SPEAKER_ORDER,
    take: take - localMatches.length,
  });
  return [...localMatches, ...fallback];
}

/** Confirms picked Elite IDs are published and opted in for event suggestions. */
export async function availableEliteIds(ids: string[]): Promise<Set<string>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return new Set();
  const rows = await db.eliteEntry.findMany({
    where: {
      status: "PUBLISHED",
      availableForEvents: true,
      id: { in: unique },
    },
    select: { id: true },
  });
  return new Set(rows.map((row) => row.id));
}
