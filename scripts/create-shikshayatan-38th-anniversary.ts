/**
 * Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan,
 * Friday Dec 18, 2026 6 PM – 10 PM at The Community Center (Parvati and Lakshmi Hall),
 * 143-09 Holly Avenue, Flushing, NY 11355.
 * Two ticket tiers: General Admission $25, VIP $50 (seat counts hidden).
 * Safe to re-run (upserts by slug + tier name).
 *
 *   DATABASE_URL=... npx tsx scripts/create-shikshayatan-38th-anniversary.ts [flyerUrl]
 */
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { HIDE_SEATS_LEFT_TAG } from "@/lib/events";
import { canonicalEmail } from "@/lib/signupGuard";
import { ensureUsername } from "@/lib/profiles";

const SLUG = "shikshayatan-38th-anniversary";
const ORG_BUSINESS_SLUG = "shikshayatan-cultural-center-flushing";
const ORG_EMAIL = "shikshayatanculturalcenter@gmail.com";
const DEFAULT_FLYER =
  "https://wui097wknpuic6dl.public.blob.vercel-storage.com/events/shikshayatan-38th-anniversary/flyer.jpg";
const FLYER = process.argv[2] || DEFAULT_FLYER;

const TIERS = [
  { name: "General Admission", price: 25, seats: 200 },
  { name: "VIP", price: 50, seats: 50 },
];

const DESCRIPTION = [
  "Join Shikshayatan Cultural Center in celebrating its 38th Anniversary with the Shyama Shyam Shashtriya Sugam Sangeet Sammelan — an evening of Indian classical and semi-classical music, devotional recitation, and community performances.",
  "Friday, December 18, 2026 · 6:00 PM – 10:00 PM\nThe Community Center — Parvati and Lakshmi Hall\n143-09 Holly Avenue, Flushing, NY 11355",
  "Featured Artists:\n• Vidushi Purnima A. Desai (Founder & President, Vocal)\n• Rosy Dutta Pandit (Vocal)\n• Sanchari Bhattacharyya (Vocal)\n• Satyaki Dutta (Sarod)\n• Rajendra Persaud (Tabla)\n• Ravi Misra (Harmonium)\n• Azam Ali Khan (Tabla)\n• Manik Malhotra (Saregama Desi Beats)\n• Suresh Ketwaroe (Popular Vocalist & Guitarist)",
  "Srimad Bhagvad Geeta Recitation & Discourse:\n• Scholar Narinder Kapoor Ji",
  "Local Top Artists:\nVirendra Banker, Chandrakant Shah, Divesh Tripathi, Jay & Arpita Shah, Rajesh Pandya, Navin Shah, Jyoti Gupta, Asha Dharawat, Kirti Shukla, Dr. Hari Shukla, Raj Dhingra, Tejal A. Desai, and Suresh Ketwaroe.",
  "Child Artists:\nPihu & Parth Gathoria, Sonali Saxena, Avantika Shah, Yashswini Malhotra, Sia Gupta, Sana Gupta, Rhea Sumit Koparde, Archim Shah, Shravni Shah, Navya & Rushil Ranjeet Patil, Aarnav & Aanay Sutaria, Kaira Adeshara, Kaira Pragnesh Pandya, and Arjun Guru.",
  "Senior Citizens:\nJyoti Mandavia, Rasila Sheth, Nina Sheth, Misirdai Roghubir, Nirmala Hansoty — Directed by Usha B. Mehta Ji.",
  "Admission: $25 General Admission · $50 VIP. Book your tickets online on GoDesi.com — your QR ticket arrives by email.",
  "Contact Purnima A. Desai · (646) 472-9255 · shikshayatanculturalcenter@gmail.com · www.shikshayatanculturalcenter1988.com",
].join("\n\n");

async function findOrCreateOrganizer() {
  const existing = await db.user.findFirst({
    where: {
      OR: [{ email: ORG_EMAIL }, { emailCanonical: canonicalEmail(ORG_EMAIL) }],
    },
    select: { id: true, name: true, emailVerifiedAt: true, role: true },
  });
  if (existing) {
    if (!existing.emailVerifiedAt && existing.role !== "ADMIN") {
      throw new Error(
        `${ORG_EMAIL} is registered but not verified (${existing.id}); verify it first`,
      );
    }
    return existing;
  }

  const user = await db.user.create({
    data: {
      name: "Purnima A. Desai — Shikshayatan Cultural Center",
      email: ORG_EMAIL,
      emailCanonical: canonicalEmail(ORG_EMAIL),
      role: "BUSINESS",
      emailVerifiedAt: new Date(),
      passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
      offerPhone: "+16464729255",
    },
    select: { id: true, name: true },
  });
  await ensureUsername(user.id);
  return user;
}

async function main() {
  const organizer = await findOrCreateOrganizer();
  const business = await db.business.findFirst({
    where: {
      OR: [
        { slug: ORG_BUSINESS_SLUG },
        { previousSlugs: { has: ORG_BUSINESS_SLUG } },
      ],
    },
    select: { id: true },
  });

  const data = {
    slug: SLUG,
    title: "Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan",
    description: DESCRIPTION,
    startsAt: new Date("2026-12-18T18:00:00-05:00"),
    endsAt: new Date("2026-12-18T22:00:00-05:00"),
    timeZone: "America/New_York",
    venue: "The Community Center",
    hallName: "Parvati and Lakshmi Hall",
    address: "143-09 Holly Avenue, Flushing, NY 11355",
    city: "Flushing",
    state: "NY",
    country: "US",
    websiteUrl: "https://www.shikshayatanculturalcenter1988.com",
    imageUrl: FLYER,
    currency: "USD",
    price: Math.min(...TIERS.map((tier) => tier.price)),
    seatsTotal: TIERS.reduce((sum, tier) => sum + tier.seats, 0),
    status: "APPROVED" as const,
    organizerId: organizer.id,
    businessId: business?.id ?? null,
    eventType: "Concert / Live show",
    categorySlugs: ["classical-music", "devotional"],
    genres: ["classical-music", "live-concert", "devotional", "katha-pravachan"],
    languages: ["hindi"],
    tags: [
      HIDE_SEATS_LEFT_TAG,
      "shikshayatan",
      "flushing",
      "sangeet-sammelan",
      "indian-classical",
      "devotional",
      "geeta",
      "queens",
      "ny",
    ],
  };

  const existing = await db.event.findUnique({
    where: { slug: SLUG },
    include: { tiers: true },
  });
  const tierRows = TIERS.map((spec, index) => ({
    name: spec.name,
    price: spec.price,
    seatsTotal: spec.seats,
    sortOrder: index,
  }));

  if (!existing) {
    const event = await db.event.create({
      data: { ...data, tiers: { create: tierRows } },
    });
    console.log(
      "created",
      event.id,
      `https://godesi.com/events/${SLUG}`,
      organizer.name,
      "businessId:",
      business?.id ?? null,
    );
    return;
  }

  const { status, ...updateData } = data;
  const event = await db.event.update({ where: { id: existing.id }, data: updateData });
  void status;
  for (let index = 0; index < TIERS.length; index += 1) {
    const spec = TIERS[index];
    const row = existing.tiers.find((tier) => tier.name === spec.name);
    const tierData = {
      name: spec.name,
      price: spec.price,
      seatsTotal: Math.max(spec.seats, row?.seatsBooked ?? 0),
      sortOrder: index,
    };
    if (row) await db.ticketTier.update({ where: { id: row.id }, data: tierData });
    else await db.ticketTier.create({ data: { ...tierData, eventId: event.id } });
  }
  console.log(
    "updated",
    event.id,
    `https://godesi.com/events/${SLUG}`,
    organizer.name,
    "businessId:",
    business?.id ?? null,
  );
}

main().finally(() => db.$disconnect());
