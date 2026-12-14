import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { canonicalEmail } from "../src/lib/signupGuard";

/**
 * Sets up Aisha Dance (https://aisha-dance.com/) as a public GoDesi belly dancer
 * member (/aisha-dance) and professional listing (/business/aisha-dance-nj), and
 * replaces Liz Leyla with Aisha Dance in the NYE 2027 event lineup on GoDesi.
 *
 * Re-runnable / idempotent:
 *   npx tsx scripts/setup-aisha-dance-profile.ts
 */
const db = new PrismaClient();

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://godesi.com").replace(/\/$/, "");
const EMAIL = "aishadancer1@aol.com";
const USERNAME = "aisha-dance";
const BUSINESS_SLUG = "aisha-dance-nj";
const NYE_EVENT_SLUG = "new-year-eves-party-2027-edison";
const LIZ_USERNAME = "liz-leyla";

const PHOTO_URL = `${SITE}/images/performers/aisha-dance.jpg`;
const COVER_URL = `${SITE}/images/performers/aisha-dance-wings.jpg`;
const PLAYLIST_URL = "https://youtube.com/playlist?list=PLBZ7cGmO6Y3M&si=o9yWpoqXCl0jWbWb";

const GALLERY_PHOTOS: Array<{ url: string; caption: string; sortOrder: number }> = [
  { url: `${SITE}/images/performers/aisha-dance-fire.jpg`, caption: "Aisha Dance — Fire & Crown Belly Dance", sortOrder: 0 },
  { url: `${SITE}/images/performers/aisha-dance-feathers.jpg`, caption: "Aisha Dance — Cabaret & Feather Show", sortOrder: 1 },
  { url: `${SITE}/images/performers/aisha-dance-samba.jpg`, caption: "Aisha Dance — Samba & Carnival Showgirl", sortOrder: 2 },
  { url: PHOTO_URL, caption: "Aisha Dance — Silk Veil Belly Dance", sortOrder: 3 },
  { url: COVER_URL, caption: "Aisha Dance — Wings of Isis Performance", sortOrder: 4 },
];

const USER_BIO =
  "Professional NY/NJ belly dancer, model, actress, and 'Miss Charming' winner (Miss Belly Dance of Russia 2007). Featured in Sex & the City 2 and The Real Housewives of New Jersey, with shows at Waldorf Astoria, Madison Square Garden, Webster Hall, and international stages. Performs with candles, sword, veils, zills, fan veils, and Wings of Isis — plus Bollywood, Samba, Hawaiian, Fire, and Cabaret.";

const BUSINESS_DESCRIPTION = [
  "Aisha Dance is a professional belly dancer in New Jersey and New York offering live belly dance and specialty dance entertainment for weddings, receptions, New Year's Eve galas, corporate events, birthdays, and private celebrations.",
  "",
  "Highlights:",
  "• Winner of 'Miss Charming' at Miss Belly Dance of Russia 2007",
  "• Featured in Sex & the City 2 and The Real Housewives of New Jersey",
  "• Performed at Waldorf Astoria Grand Ballroom, Madison Square Garden, Webster Hall, and international stages",
  "• Props & acts: candles, sword, silk veils, zills, fan veils, feather fans, and Wings of Isis",
  "• Additional dance styles: Bollywood, Samba, Hawaiian / Luau, Fire, Great Gatsby, Cabaret, and Burlesque",
  "",
  "Bookings & inquiries: (201) 952-9665 · aishadancer1@aol.com · https://aisha-dance.com/",
].join("\n");

const YOUTUBE_VIDEOS = [
  "https://www.youtube.com/watch?v=Pw-RkH4QR20",
  "https://www.youtube.com/watch?v=ND4HnIytp-g",
  "https://www.youtube.com/watch?v=Z22PPUHqRTA",
];

async function upsertAishaUser() {
  const existing = await db.user.findFirst({
    where: {
      OR: [{ email: EMAIL }, { emailCanonical: canonicalEmail(EMAIL) }],
    },
  });

  const usernameHolder = await db.user.findUnique({
    where: { username: USERNAME },
    select: { id: true },
  });
  const canSetUsername = !usernameHolder || (existing != null && usernameHolder.id === existing.id);

  const profileData = {
    name: "Aisha Dance",
    ...(canSetUsername ? { username: USERNAME } : {}),
    role: "BUSINESS" as const,
    avatarUrl: PHOTO_URL,
    headline: "Professional Belly Dancer & Entertainer",
    bio: USER_BIO,
    location: "New Jersey & New York",
    phone: "+12019529665",
    websiteUrl: "https://aisha-dance.com/",
    instagramUrl: "https://www.instagram.com/aishadancer1/",
    youtubeUrl: "https://www.youtube.com/user/aishadancer1",
    facebookUrl: "https://www.facebook.com/287756427992273",
    skills: [
      "Belly Dancer",
      "Entertainer",
      "Bollywood Dance",
      "Samba",
      "Hawaiian Dance",
      "Fire Dance",
      "Cabaret & Burlesque",
    ],
    languages: ["English"],
    playlistUrl: PLAYLIST_URL,
    videoUrls: YOUTUBE_VIDEOS,
    openToWork: true,
    personalProfileHidden: false,
  };

  if (existing) {
    return db.user.update({
      where: { id: existing.id },
      data: {
        ...profileData,
        emailVerifiedAt: existing.emailVerifiedAt ?? new Date(),
      },
    });
  }

  return db.user.create({
    data: {
      email: EMAIL,
      emailCanonical: canonicalEmail(EMAIL),
      passwordHash: await bcrypt.hash(randomBytes(24).toString("hex"), 10),
      emailVerifiedAt: new Date(),
      plan: "FREE",
      ...profileData,
    },
  });
}

async function upsertAishaBusiness(ownerId: string) {
  const data = {
    name: "Aisha Dance",
    profileType: "PROFESSIONAL" as const,
    category: "Dance Choreographers",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-dance-choreographers",
    extraCategorySlugs: ["education-dance-classes"],
    description: BUSINESS_DESCRIPTION,
    city: "New Jersey",
    state: "NJ",
    country: "USA",
    logoUrl: PHOTO_URL,
    coverUrl: COVER_URL,
    websiteUrl: "https://aisha-dance.com/",
    phone: "+12019529665",
    publicEmail: EMAIL,
    instagramUrl: "https://www.instagram.com/aishadancer1/",
    youtubeUrl: "https://www.youtube.com/user/aishadancer1",
    facebookUrl: "https://www.facebook.com/287756427992273",
    playlistUrl: PLAYLIST_URL,
    videoUrls: YOUTUBE_VIDEOS,
    specialties: [
      "Belly dance & Arabic act",
      "Wings of Isis & Veil Dance",
      "Sword & Candle Belly Dance",
      "Bollywood Dance",
      "Samba",
      "Hawaiian / Luau",
      "Fire Dance",
      "Cabaret & Great Gatsby",
    ],
    serviceOptions: [
      "Wedding ceremony",
      "Reception",
      "Engagement",
      "Birthday party",
      "Anniversary",
      "Corporate event & conference",
      "New Year's Eve party",
      "Solo performance",
      "Duo or small group",
      "Costumes & props included",
      "Works alongside your DJ",
      "Travel within the metro",
      "Travel across the state",
      "English",
    ],
    customQuote: true,
    status: "APPROVED" as const,
    ownerId,
  };

  const ownedListing = await db.business.findUnique({
    where: { ownerId },
    select: { id: true, slug: true },
  });
  if (ownedListing) {
    return db.business.update({
      where: { id: ownedListing.id },
      data,
    });
  }

  const slugListing = await db.business.findUnique({
    where: { slug: BUSINESS_SLUG },
    select: { id: true, ownerId: true },
  });
  if (slugListing) {
    if (slugListing.ownerId && slugListing.ownerId !== ownerId) {
      throw new Error(`Business slug "${BUSINESS_SLUG}" is already owned by another user (${slugListing.ownerId}).`);
    }
    return db.business.update({
      where: { id: slugListing.id },
      data,
    });
  }

  return db.business.create({
    data: { slug: BUSINESS_SLUG, ...data },
  });
}

async function replaceLizWithAishaOnNyeEvent(aishaUserId: string) {
  const event = await db.event.findUnique({
    where: { slug: NYE_EVENT_SLUG },
    select: { id: true, title: true },
  });
  if (!event) {
    console.log(`NYE event not found (${NYE_EVENT_SLUG}); skipping speaker update.`);
    return;
  }

  const liz = await db.user.findUnique({
    where: { username: LIZ_USERNAME },
    select: { id: true },
  });

  // Remove Liz Leyla / generic "Belly dancer" speaker row from the NYE event.
  const removed = await db.eventSpeaker.deleteMany({
    where: {
      eventId: event.id,
      OR: [
        ...(liz ? [{ userId: liz.id }] : []),
        { name: { equals: "Belly dancer", mode: "insensitive" } },
        { name: { contains: "Liz", mode: "insensitive" } },
      ],
    },
  });
  console.log(`Removed ${removed.count} previous belly-dancer speaker row(s) from ${event.title}`);

  const existingAisha = await db.eventSpeaker.findFirst({
    where: {
      eventId: event.id,
      OR: [
        { userId: aishaUserId },
        { name: { contains: "Aisha", mode: "insensitive" } },
      ],
    },
  });

  const speakerData = {
    name: "Aisha Dance",
    bio: "Live Belly Dance Performance — NY/NJ professional belly dancer & entertainer (featured in Sex & the City 2 and The Real Housewives of New Jersey).",
    photoUrl: PHOTO_URL,
    userId: aishaUserId,
    sortOrder: 0,
  };

  if (existingAisha) {
    await db.eventSpeaker.update({
      where: { id: existingAisha.id },
      data: speakerData,
    });
  } else {
    await db.eventSpeaker.create({
      data: { eventId: event.id, ...speakerData },
    });
  }
  console.log(`Linked Aisha Dance (/${USERNAME}) as Belly Dancer speaker on ${event.title}`);
}

async function upsertAishaGallery(businessId: string) {
  for (const photo of GALLERY_PHOTOS) {
    const existing = await db.media.findFirst({
      where: { businessId, url: photo.url },
      select: { id: true },
    });
    if (existing) {
      await db.media.update({
        where: { id: existing.id },
        data: { caption: photo.caption, sortOrder: photo.sortOrder, type: "IMAGE" },
      });
    } else {
      await db.media.create({
        data: { businessId, url: photo.url, caption: photo.caption, sortOrder: photo.sortOrder, type: "IMAGE" },
      });
    }
  }
  console.log(`Synced ${GALLERY_PHOTOS.length} gallery photo(s) for Aisha Dance`);
}

async function ensureLizSearchableAsBellyDancer() {
  const lizBiz = await db.business.findUnique({
    where: { slug: "liz-leyla-edison" },
    select: {
      id: true,
      description: true,
      owner: { select: { bio: true, personalProfileHidden: true } },
    },
  });
  if (!lizBiz) return;
  if (lizBiz.description?.toLowerCase().includes("belly dancer")) return;

  const ownerBio = lizBiz.owner?.personalProfileHidden ? "" : (lizBiz.owner?.bio?.trim() ?? "");
  const baseBio = (lizBiz.description?.trim() || ownerBio).trim();
  const nextDescription = baseBio
    ? `Professional belly dancer in New Jersey. ${baseBio}`
    : "Professional belly dancer in New Jersey offering live belly dance performances for weddings, parties, and events.";

  await db.business.update({
    where: { id: lizBiz.id },
    data: { description: nextDescription },
  });
  console.log("Updated Liz Leyla business description so 'belly dancer' search returns both Liz and Aisha");
}

async function main() {
  const user = await upsertAishaUser();
  console.log(`User ready: ${user.name} (/${user.username}, id=${user.id})`);

  const business = await upsertAishaBusiness(user.id);
  console.log(`Business ready: ${business.name} (/business/${business.slug}, id=${business.id})`);

  await upsertAishaGallery(business.id);
  await ensureLizSearchableAsBellyDancer();
  await replaceLizWithAishaOnNyeEvent(user.id);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
