import { readFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";
import { put } from "@vercel/blob";

/**
 * Astrologer Psychic Nakula Ji (astrologerpsychicnakula.com), South Plainfield NJ,
 * set up free by GoDesi for one year: a featured astrologer page (unclaimed until he
 * signs up), supporter of the New Year's Eve party, 320x100 banners on the astrology
 * rail (ASTRO) and the small-banner rail (MOBILE), and $100 of Wall of Fame bricks
 * (10 bricks, 50x20). Images go to Vercel Blob when BLOB_READ_WRITE_TOKEN is set.
 * Re-runnable.
 *
 *   npx tsx scripts/add-astrologer-nakula.ts
 */
const db = new PrismaClient();

const SITE = "https://godesi.com";
const SLUG = "astrologer-psychic-nakula-ji-south-plainfield";
const LINK = `${SITE}/business/${SLUG}`;
const ENDS = new Date("2027-12-08T05:00:00Z"); // end of Dec 7, 2027 ET
const NAME = "Astrologer Psychic Nakula Ji — South Plainfield NJ";
const PHONE = "+18483493681";
const WHATSAPP = "18483493681";
const WEBSITE = "https://astrologerpsychicnakula.com/";
const ADDRESS = "4475 S Clinton Ave, South Plainfield, NJ 07080";
const NYE_SLUG = "new-year-eves-party-2027-edison";
const BRICK_REFERENCE = "manual:wall:astrologer-nakula";
const BRICK = { w: 50, h: 20 }; // 10 bricks = $100 at $10 a brick
const BOARD = 1000;
const FREE_Y = 900;

const description = [
  "Astrologer Psychic Nakula Ji is a Vedic astrologer, palm reader and psychic in South Plainfield, New Jersey.",
  "",
  "Services: horoscope and birth chart readings, palm reading, psychic and future readings, numerology, gemstone guidance, spiritual healing, negative energy removal, and guidance on love, marriage, family, career and money.",
  "",
  `Visit him at ${ADDRESS}, or consult by phone or WhatsApp at (848) 349-3681.`,
  "",
  "Astrology is a matter of personal faith; readings are not a substitute for medical, legal or financial advice.",
].join("\n");

async function upload(file: string, key: string, contentType: string) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return `${SITE}/${file.replace(/^public\//, "")}`;
  const blob = await put(`banners/astrologer-nakula/${key}`, await readFile(file), {
    access: "public",
    addRandomSuffix: true,
    contentType,
  });
  return blob.url;
}

async function freeSpot(w: number, h: number) {
  const taken = await db.wallBlock.findMany({
    where: { status: { in: ["DRAFT", "PENDING", "ACTIVE"] } },
    select: { x: true, y: true, w: true, h: true },
  });
  const overlaps = (x: number, y: number) =>
    taken.some((b) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y);
  for (let y = 0; y + h <= FREE_Y; y += 10)
    for (let x = 0; x + w <= BOARD; x += 10) if (!overlaps(x, y)) return { x, y };
  throw new Error(`No free ${w}x${h} spot left above the free zone`);
}

async function main() {
  const [banner, logo, cover, brick] = await Promise.all([
    upload("public/images/ads/astrologer-nakula-astro.png", "astro-640x200.png", "image/png"),
    upload("public/images/ads/astrologer-nakula-logo.jpg", "logo.jpg", "image/jpeg"),
    upload("public/images/business/astrologer-nakula-cover.jpg", "cover.jpg", "image/jpeg"),
    upload("public/images/wall/astrologer-nakula.jpg", "brick.jpg", "image/jpeg"),
  ]);

  const data = {
    name: NAME,
    profileType: "PROFESSIONAL" as const,
    category: "Astrologers",
    categorySlug: "religious-services",
    subcategorySlug: "religious-services-astrologers",
    description,
    city: "South Plainfield",
    state: "NJ",
    country: "USA",
    address: ADDRESS,
    phone: PHONE,
    whatsappNumber: WHATSAPP,
    websiteUrl: WEBSITE,
    logoUrl: logo,
    coverUrl: cover,
    serviceOptions: ["In person", "Phone call", "WhatsApp / chat"],
    specialties: [
      "Vedic astrology",
      "Horoscope / kundli reading",
      "Palmistry",
      "Numerology",
      "Gemstone consultation",
      "Spiritual healing & meditation guidance",
      "Negative energy & evil eye remedies",
      "Love & relationship reading",
      "Marriage matching / compatibility",
      "Career & job reading",
      "Money & finance prediction",
    ],
    status: "APPROVED" as const,
    featured: true,
    featuredRank: 3,
    featuredUntil: ENDS,
    seoTitle: "Astrologer Psychic Nakula Ji — South Plainfield, NJ | Palm, Psychic & Horoscope Readings",
    seoDescription:
      "Vedic astrologer and psychic in South Plainfield, NJ: horoscope, palm and psychic readings, numerology and spiritual healing. Call or WhatsApp (848) 349-3681.",
  };
  const business = await db.business.upsert({
    where: { slug: SLUG },
    update: data,
    create: { ...data, slug: SLUG, source: "manual", sourceUrl: WEBSITE },
  });

  const event = await db.event.findUniqueOrThrow({ where: { slug: NYE_SLUG }, select: { id: true } });
  await db.eventSponsor.upsert({
    where: { eventId_businessId: { eventId: event.id, businessId: business.id } },
    update: { status: "APPROVED" },
    create: { eventId: event.id, businessId: business.id, status: "APPROVED", approvedAt: new Date() },
  });

  for (const slot of ["ASTRO", "MOBILE"] as const) {
    const fields = { title: NAME, imageUrl: banner, linkUrl: LINK, endsAt: ENDS, active: true, status: "ACTIVE" as const };
    const existing = await db.banner.findFirst({ where: { slot, linkUrl: LINK }, select: { id: true } });
    if (existing) {
      await db.banner.update({ where: { id: existing.id }, data: fields });
      continue;
    }
    const last = await db.banner.aggregate({ where: { slot }, _max: { position: true } });
    await db.banner.create({ data: { ...fields, slot, position: (last._max.position ?? 0) + 1 } });
  }

  const order = await db.adOrder.findUnique({ where: { reference: BRICK_REFERENCE }, include: { wallBlock: true } });
  if (order?.wallBlock) {
    await db.wallBlock.update({ where: { id: order.wallBlock.id }, data: { imageUrl: brick, linkUrl: LINK } });
  } else {
    const admin = await db.user.findUniqueOrThrow({ where: { id: "cms24edsq0000t9gk48f24h5h" }, select: { id: true } });
    const spot = await freeSpot(BRICK.w, BRICK.h);
    await db.$transaction(async (tx) => {
      const block = await tx.wallBlock.create({
        data: {
          ...spot,
          ...BRICK,
          title: NAME,
          imageUrl: brick,
          linkUrl: LINK,
          description:
            "Astrologer Psychic Nakula Ji, 4475 S Clinton Ave, South Plainfield NJ: horoscope, palm and psychic readings, numerology and spiritual healing. Call or WhatsApp (848) 349-3681.",
          status: "ACTIVE",
        },
      });
      // Complimentary $100 of bricks from GoDesi, booked under the admin account.
      await tx.adOrder.create({
        data: {
          userId: admin.id,
          wallBlockId: block.id,
          slot: "WALL",
          amountMinor: 0,
          currency: "USD",
          provider: "comp",
          reference: BRICK_REFERENCE,
          status: "PAID",
        },
      });
    });
  }

  console.log({ business: LINK, banner, brick });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
