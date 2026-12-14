import { PrismaClient } from "@prisma/client";

/**
 * Sets up GoDesi DJ profiles for M&D Events (parent company), DJ Shubh, and NYC DJ Dev,
 * updates shubh-mistry's email to djshubhent@gmail.com, links all three to the NYE 2027
 * party lineup (EventSpeaker), and updates the NYE 2027 flyer cache-buster.
 *
 * Re-runnable / idempotent.
 *
 *   DATABASE_URL=... npx tsx scripts/setup-md-events-djs.ts
 */
const db = new PrismaClient();

const SITE = "https://godesi.com";
const NYE_SLUG = "new-year-eves-party-2027-edison";
const FLYER_URL = `${SITE}/flyers/nye-2027-grand-party.jpg?v=dec13`;

const MD_LOGO = `${SITE}/godesi-art/md-events-logo.png`;
const DEV_LOGO = `${SITE}/godesi-art/nyc-dj-dev-logo.png`;
const SHUBH_LOGO = `${SITE}/godesi-art/dj-shubh-logo.png`;
const MD_VIDEO_URL = "https://youtu.be/GTG6GAuL6iI";

const SHUBH_EMAIL = "djshubhent@gmail.com";

async function upsertSpeaker(
  eventId: string,
  spec: { name: string; photoUrl: string; bio: string; userId: string | null; sortOrder: number },
) {
  const existing = await db.eventSpeaker.findFirst({
    where: { eventId, name: { equals: spec.name, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) {
    await db.eventSpeaker.update({
      where: { id: existing.id },
      data: {
        name: spec.name,
        photoUrl: spec.photoUrl,
        bio: spec.bio,
        userId: spec.userId,
        sortOrder: spec.sortOrder,
      },
    });
  } else {
    await db.eventSpeaker.create({
      data: {
        eventId,
        name: spec.name,
        photoUrl: spec.photoUrl,
        bio: spec.bio,
        userId: spec.userId,
        sortOrder: spec.sortOrder,
      },
    });
  }
}

async function upsertOwnedBusiness(
  ownerId: string,
  slug: string,
  data: Parameters<typeof db.business.update>[0]["data"],
) {
  const existing =
    (await db.business.findUnique({ where: { ownerId }, select: { id: true, extraCategorySlugs: true } })) ??
    (await db.business.findUnique({ where: { slug }, select: { id: true, extraCategorySlugs: true } }));
  if (existing) {
    const incomingExtra = Array.isArray(data.extraCategorySlugs) ? data.extraCategorySlugs : [];
    const mergedData = incomingExtra.length
      ? { ...data, extraCategorySlugs: Array.from(new Set([...existing.extraCategorySlugs, ...incomingExtra])) }
      : data;
    return db.business.update({ where: { id: existing.id }, data: mergedData });
  }
  return db.business.create({
    data: { ...(data as Parameters<typeof db.business.create>[0]["data"]), slug, source: "manual" },
  });
}

async function main() {
  // 1. Update shubh-mistry user email & avatar/headline
  const shubhUser = await db.user.findUnique({
    where: { username: "shubh-mistry" },
    select: { id: true, email: true },
  });
  if (!shubhUser) {
    throw new Error("User with username 'shubh-mistry' not found");
  }

  const emailConflict = await db.user.findFirst({
    where: { email: SHUBH_EMAIL, id: { not: shubhUser.id } },
    select: { id: true },
  });
  if (emailConflict) {
    throw new Error(`Another user (${emailConflict.id}) already uses ${SHUBH_EMAIL}`);
  }

  await db.user.update({
    where: { id: shubhUser.id },
    data: {
      email: SHUBH_EMAIL,
      emailCanonical: SHUBH_EMAIL,
      avatarUrl: SHUBH_LOGO,
      headline: "DJ Shubh — M&D Events",
    },
  });

  // 2. Update md-events user avatar/headline
  const mdUser = await db.user.findUnique({
    where: { username: "md-events" },
    select: { id: true, email: true },
  });
  if (!mdUser) {
    throw new Error("User with username 'md-events' not found");
  }

  await db.user.update({
    where: { id: mdUser.id },
    data: {
      avatarUrl: MD_LOGO,
      headline: "M&D Events — DJ Shubh, NYC DJ Dev, DJ Sandy & Live Dhol",
      videoUrls: [MD_VIDEO_URL],
    },
  });

  // 3. Upsert Business profiles for M&D Events, DJ Shubh, and NYC DJ Dev
  const mdBusinessData = {
    name: "M&D Events",
    profileType: "BUSINESS" as const,
    category: "DJ & Sound",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-dj-and-sound",
    extraCategorySlugs: ["events-wedding-dhol-and-baraat"],
    description: [
      "M&D Events is a premier Desi DJ, Live Dhol, sound, and entertainment company serving New Jersey and New York for weddings, sangeets, baraats, receptions, galas, and New Year's Eve celebrations.",
      "",
      "M&D Events roster includes DJ Shubh, NYC DJ Dev, DJ Sandy, and live Dhol players — bringing high-energy Bollywood, Punjabi, Bhangra, Top 40, and club mixes to every dance floor.",
      "",
      "Featured entertainment partner (DJs & Live Dhol) for the Grand New Year's Eve Party 2027 at Royal Albert Palace, Fords, NJ.",
    ].join("\n"),
    city: "Edison",
    state: "NJ",
    country: "USA",
    publicEmail: mdUser.email,
    logoUrl: MD_LOGO,
    videoUrl: MD_VIDEO_URL,
    videoUrls: [MD_VIDEO_URL],
    specialties: [
      "Bollywood & Punjabi DJs",
      "Dhol player",
      "DJ Shubh",
      "NYC DJ Dev",
      "DJ Sandy",
      "Wedding & Sangeet DJ",
      "Sound & Lighting",
      "New Year's Eve & Gala Entertainment",
    ],
    status: "APPROVED" as const,
    ownerId: mdUser.id,
    seoTitle: "M&D Events — Indian & Bollywood DJ & Live Dhol Company in NJ & NY (DJ Shubh, NYC DJ Dev, DJ Sandy)",
    seoDescription:
      "M&D Events provides Indian & Bollywood DJs, live Dhol players, sound, and lighting across NJ & NY, featuring DJ Shubh, NYC DJ Dev, and DJ Sandy.",
  };

  const mdBusiness = await upsertOwnedBusiness(mdUser.id, "md-events", mdBusinessData);

  const shubhBusinessData = {
    name: "DJ Shubh",
    profileType: "PROFESSIONAL" as const,
    category: "DJ & Sound",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-dj-and-sound",
    description: [
      "DJ Shubh (Shubh Mistry) is a Desi & Bollywood DJ with M&D Events, bringing non-stop energy across Bollywood, Punjabi, Hip-Hop, and Top 40 sets.",
      "",
      "Part of the M&D Events team alongside NYC DJ Dev and DJ Sandy. Performing live at the Grand New Year's Eve Party 2027 at Royal Albert Palace, Fords, NJ.",
    ].join("\n"),
    city: "Edison",
    state: "NJ",
    country: "USA",
    publicEmail: SHUBH_EMAIL,
    logoUrl: SHUBH_LOGO,
    specialties: [
      "Bollywood DJ",
      "Punjabi & Bhangra",
      "Top 40 & Club Remixes",
      "M&D Events Roster",
      "Weddings, Sangeets & NYE Parties",
    ],
    status: "APPROVED" as const,
    ownerId: shubhUser.id,
    seoTitle: "DJ Shubh (M&D Events) — Indian & Bollywood DJ in NJ & NY",
    seoDescription:
      "Book DJ Shubh of M&D Events for Bollywood, Punjabi, and Top 40 DJ sets at weddings, sangeets, and parties in NJ & NY.",
  };

  const shubhBusiness = await upsertOwnedBusiness(shubhUser.id, "dj-shubh", shubhBusinessData);

  const devBusinessData = {
    name: "NYC DJ Dev",
    profileType: "PROFESSIONAL" as const,
    category: "DJ & Sound",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-dj-and-sound",
    description: [
      "NYC DJ Dev is a New York & New Jersey Indian/Bollywood and open-format DJ with M&D Events.",
      "",
      "Part of the M&D Events roster alongside DJ Shubh and DJ Sandy. Performing live at the Grand New Year's Eve Party 2027 at Royal Albert Palace, Fords, NJ.",
    ].join("\n"),
    city: "New York",
    state: "NY",
    country: "USA",
    logoUrl: DEV_LOGO,
    specialties: [
      "Bollywood & Desi Club DJ",
      "Hip-Hop & Open Format",
      "M&D Events Roster",
      "Weddings, Receptions & NYE Parties",
    ],
    status: "APPROVED" as const,
    seoTitle: "NYC DJ Dev (M&D Events) — Indian & Bollywood DJ in NYC & NJ",
    seoDescription:
      "NYC DJ Dev of M&D Events brings Bollywood, Punjabi, and open-format DJ sets to NYC & NJ weddings and New Year's Eve parties.",
  };

  const devBusiness = await db.business.upsert({
    where: { slug: "nyc-dj-dev" },
    update: devBusinessData,
    create: { ...devBusinessData, slug: "nyc-dj-dev", source: "manual" },
  });

  // 4. Link all three to NYE 2027 event lineup & update flyer cache-buster
  const event = await db.event.findUniqueOrThrow({
    where: { slug: NYE_SLUG },
    select: { id: true },
  });

  await db.event.update({
    where: { id: event.id },
    data: { imageUrl: FLYER_URL },
  });

  await upsertSpeaker(event.id, {
    name: "M&D Events",
    photoUrl: MD_LOGO,
    bio: "Official DJ, Live Dhol & entertainment company — featuring DJ Shubh, NYC DJ Dev, DJ Sandy & Live Dhol.",
    userId: mdUser.id,
    sortOrder: 2,
  });

  await upsertSpeaker(event.id, {
    name: "DJ Shubh",
    photoUrl: SHUBH_LOGO,
    bio: "Live DJ with M&D Events — Bollywood, Punjabi & Top 40.",
    userId: shubhUser.id,
    sortOrder: 3,
  });

  await upsertSpeaker(event.id, {
    name: "NYC DJ Dev",
    photoUrl: DEV_LOGO,
    bio: "Live DJ with M&D Events — Bollywood, Hip-Hop & Club hits.",
    userId: null,
    sortOrder: 4,
  });

  console.log("Done:", {
    mdBusiness: mdBusiness.slug,
    shubhBusiness: shubhBusiness.slug,
    devBusiness: devBusiness.slug,
    shubhEmail: SHUBH_EMAIL,
    flyerUrl: FLYER_URL,
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
