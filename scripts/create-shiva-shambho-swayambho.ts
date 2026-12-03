/**
 * Abhishek Mishra's "Shiva Shambho Swayambho" stage show by Kalavedika group, Dec 12 2026
 * 3 PM at the Balaji Temple, Bridgewater NJ. Four ticket types; seat counts are hidden.
 * The flyer's QR code opens /events/shiva-shambho-swayambho. Safe to re-run (slug + tier name).
 *
 *   DATABASE_URL=... npx tsx scripts/create-shiva-shambho-swayambho.ts <flyerUrl>
 */
import { db } from "@/lib/db";
import { HIDE_SEATS_LEFT_TAG } from "@/lib/events";

const SLUG = "shiva-shambho-swayambho";
const ORGANIZER_ID = "cmwmguni2000b8pyov0ewmtwy";
const FLYER = process.argv[2];

const TIERS = [
  { name: "VVIP seating", price: 100, seats: 20 },
  { name: "VIP seating", price: 50, seats: 50 },
  { name: "General Admission — Main Floor seating", price: 25, seats: 200 },
  { name: "General Admission — Balcony", price: 25, seats: 100 },
];

const DESCRIPTION = [
  "Please join us for \"Shiva Shambho Swayambho\" — a stage show produced by Kalavedika group, acted and directed by Telugu actor Indraneil Varma.",
  "📅 Saturday, December 12, 2026 · 3:00 PM\n📍 Balaji Temple, Bridgewater, NJ",
  "🎟️ Tickets: VVIP $100 · VIP $50 · General Admission Main Floor $25 · General Admission Balcony $25. Register and book your tickets now on GoDesi.com — your QR ticket arrives by email.",
  "Please share it with your friends and family 🙏",
].join("\n\n");

async function main() {
  if (!FLYER) throw new Error("Pass the flyer URL");
  const organizer = await db.user.findUniqueOrThrow({ where: { id: ORGANIZER_ID }, select: { id: true, name: true } });
  const business = await db.business.findFirst({ where: { ownerId: organizer.id }, select: { id: true } });
  const data = {
    slug: SLUG,
    title: "Shiva Shambho Swayambho — stage show by Kalavedika, Bridgewater NJ",
    description: DESCRIPTION,
    startsAt: new Date("2026-12-12T15:00:00-05:00"),
    timeZone: "America/New_York",
    venue: "Balaji Temple (Sri Venkateswara Temple)",
    address: "1 Balaji Temple Dr, Bridgewater, NJ 08807",
    city: "Bridgewater",
    state: "NJ",
    country: "US",
    imageUrl: FLYER,
    currency: "USD",
    price: Math.min(...TIERS.map((tier) => tier.price)),
    seatsTotal: TIERS.reduce((sum, tier) => sum + tier.seats, 0),
    status: "APPROVED" as const,
    organizerId: organizer.id,
    businessId: business?.id ?? null,
    eventType: "Theatre / Drama",
    categorySlugs: ["theatre-drama"],
    genres: ["theatre-drama", "religious-spiritual"],
    languages: ["telugu"],
    tags: [HIDE_SEATS_LEFT_TAG, "shiva", "telugu", "drama", "stage-show", "kalavedika", "indraneil-varma", "bridgewater", "balaji-temple"],
  };
  const existing = await db.event.findUnique({ where: { slug: SLUG }, include: { tiers: true } });
  const tierRows = TIERS.map((spec, index) => ({ name: spec.name, price: spec.price, seatsTotal: spec.seats, sortOrder: index }));
  if (!existing) {
    const event = await db.event.create({ data: { ...data, tiers: { create: tierRows } } });
    console.log("created", event.id, `https://godesi.com/events/${SLUG}`, organizer.name);
    return;
  }
  const event = await db.event.update({ where: { id: existing.id }, data });
  for (let index = 0; index < TIERS.length; index += 1) {
    const spec = TIERS[index];
    const row = existing?.tiers.find((tier) => tier.name === spec.name);
    const tierData = { name: spec.name, price: spec.price, seatsTotal: Math.max(spec.seats, row?.seatsBooked ?? 0), sortOrder: index };
    if (row) await db.ticketTier.update({ where: { id: row.id }, data: tierData });
    else await db.ticketTier.create({ data: { ...tierData, eventId: event.id } });
  }
  console.log("updated", event.id, `https://godesi.com/events/${SLUG}`, organizer.name);
}

main().finally(() => db.$disconnect());
