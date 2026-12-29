import type { Prisma } from "@prisma/client";
import {
  availableEliteIds,
  ELITE_SPEAKER_FIELDS,
  publicBusinessIds,
  publicProfileIds,
  type BusinessMatch,
  type EliteSpeakerMatch,
  type ProfileMatch,
} from "@/lib/peopleLookup";
import { eliteForFamousSpeaker } from "@/lib/famousPeople";

export type SpeakerInput = {
  name: string;
  bio: string | null;
  photoUrl: string | null;
  userId: string | null;
  eliteEntryId: string | null;
  businessId: string | null;
};

const MAX_SPEAKERS = 12;

/**
 * Repeated speaker rows; rows without a name are skipped. `keepElite` lists
 * the Elite profiles already linked to this event's speakers, so an edit keeps
 * those links without letting a form attach arbitrary Elite profiles (only
 * kept links, published `availableForEvents` Elite suggestions, or famous
 * speaker matches can be attached).
 */
export async function readSpeakers(
  formData: FormData,
  keepElite: Set<string> = new Set(),
  keepBusinesses: Set<string> = new Set(),
): Promise<SpeakerInput[]> {
  const read = (field: string) =>
    formData.getAll(field).map((value) => String(value).trim());
  const names = read("speakerName");
  const bios = read("speakerBio");
  const photos = read("speakerPhoto");
  const users = read("speakerUser");
  const famous = read("speakerWiki");
  const elite = read("speakerElite");
  const businesses = read("speakerBusiness");
  const [linkable, linkableBusinesses, linkableElite] = await Promise.all([
    publicProfileIds(users),
    publicBusinessIds(businesses),
    availableEliteIds(elite),
  ]);

  const speakers: SpeakerInput[] = [];
  const seenElite = new Set<string>();
  for (
    let index = 0;
    index < names.length && speakers.length < MAX_SPEAKERS;
    index += 1
  ) {
    if (!names[index]) continue;
    const userId = linkable.has(users[index]) ? users[index] : null;
    const businessId =
      !userId &&
      businesses[index] &&
      (linkableBusinesses.has(businesses[index]) ||
        keepBusinesses.has(businesses[index]))
        ? businesses[index]
        : null;
    const allowedElite =
      elite[index] &&
      (keepElite.has(elite[index]) || linkableElite.has(elite[index]))
        ? elite[index]
        : null;
    const resolvedEliteId =
      userId || businessId
        ? null
        : famous[index]
          ? await eliteForFamousSpeaker(famous[index]).catch(() => null)
          : allowedElite;
    if (resolvedEliteId) {
      if (seenElite.has(resolvedEliteId)) continue;
      seenElite.add(resolvedEliteId);
    }
    speakers.push({
      name: names[index].slice(0, 120),
      bio: bios[index]?.slice(0, 600) || null,
      photoUrl: photos[index] || null,
      userId,
      businessId,
      eliteEntryId: resolvedEliteId,
    });
  }
  return speakers;
}

/** What the edit forms load for each existing speaker. */
export const EDIT_SPEAKERS = {
  orderBy: { sortOrder: "asc" as const },
  select: {
    name: true,
    bio: true,
    photoUrl: true,
    eliteEntryId: true,
    user: {
      select: {
        id: true,
        name: true,
        username: true,
        avatarUrl: true,
        headline: true,
        location: true,
      },
    },
    business: {
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        state: true,
        logoUrl: true,
      },
    },
    eliteEntry: {
      select: {
        ...ELITE_SPEAKER_FIELDS,
        status: true,
        availableForEvents: true,
      },
    },
  },
} satisfies Prisma.EventSpeakerFindManyArgs;

export type SpeakerDefaults = {
  name: string;
  bio: string;
  photoUrl: string;
  eliteEntryId: string;
  elite: EliteSpeakerMatch | null;
  profile: ProfileMatch | null;
  business: BusinessMatch | null;
};

export function speakerDefaults(
  rows: Prisma.EventSpeakerGetPayload<{
    select: typeof EDIT_SPEAKERS.select;
  }>[],
): SpeakerDefaults[] {
  return rows.map((row) => {
    let elite: EliteSpeakerMatch | null = null;
    if (row.eliteEntry?.status === "PUBLISHED") {
      const { status: _status, availableForEvents, ...fields } = row.eliteEntry;
      void _status;
      elite = {
        ...fields,
        talentNote: availableForEvents ? fields.talentNote : null,
      };
    }
    return {
      name: row.name,
      bio: row.bio ?? "",
      photoUrl: row.photoUrl ?? "",
      eliteEntryId: row.eliteEntryId ?? "",
      elite,
      profile: row.user?.username ? row.user : null,
      business: row.business ?? null,
    };
  });
}
