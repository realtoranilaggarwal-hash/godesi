/**
 * Brings the NYE 2027 Edison listing in line with the organiser's flyer: 8 PM start,
 * flyer image, early (till Dec 15) / late (from Dec 16) ticket prices plus the GoDesi Pass
 * balcony seats ($75 till Dec 15, $100 from Dec 16), and guest reviews typed out from the WhatsApp review album (first names only).
 * Safe to re-run: tiers are matched by name, reviews are replaced. Ticket tiers no longer in
 * TIERS are deleted when unsold (checkouts older than Stripe's 24h expiry just lose their tier),
 * or closed for sale when someone paid for one or may still be paying.
 *
 *   DATABASE_URL=... npx tsx scripts/update-nye-2027-edison.ts
 */
import type { BannerSlot } from "@prisma/client";
import { db } from "@/lib/db";
import { HIDE_SEATS_LEFT_TAG } from "@/lib/events";
import { NYE_2027_EVENT_SLUG } from "@/lib/nyeSponsorLevels";

const SLUG = NYE_2027_EVENT_SLUG;
const FLYER = "https://godesi.com/flyers/nye-2027-grand-party.jpg";
const REVIEWS_ALBUM = "https://photos.app.goo.gl/nQrusW5e5pojmj7P7";

/** Windows are in New York time; salesEnd is exclusive, so early tickets sell through Dec 15. */
const CHECKOUT_EXPIRY_CUTOFF = new Date(Date.now() - 24 * 60 * 60 * 1000);
const LATE_START = new Date("2026-12-16T00:00:00-05:00");
const EARLY_END = LATE_START;

const DESCRIPTION = [
  "Grand New Year's Eve Party 2027 in the Big Ball Room at Royal Albert Palace — Thursday, December 31st, 2026, 8:00 PM to 1:00 AM. Hosted by NewYearEvesParty.com, celebrating since 2018.",
  "35 food items and an elegant seated dining experience, with an exclusive Plaza Hall of live food stations — dosa, jalebi, golgappa and more. Premium open bar until midnight and a midnight champagne toast.",
  "Live DJ Sandy of M&D Events, a live belly dance performance, the New York ball drop on live TV, multiple photo booths and a free prize drawing. Police / security and free valet parking. Hotel rooms available.",
  "Till Dec 15: Couple $180, Adult (18+) $95, Big Kid (9–17) $80, Small Kid (0–8) $65. From Dec 16: Couple $250, Adult (18+) $150, Big Kid (9–17) $90, Small Kid (0–8) $75. VIP Table for 10 — one reserved VIP table, seats 10 (kept away from speakers), with a bottle of champagne on the table (only 5 tables): $1200 till Dec 15, $2000 from Dec 16. Every seated ticket includes the elegant seated dining experience, 35 food items in the Plaza Hall and premium open bar until midnight. GoDesi Pass — Balcony ($75 till Dec 15, $100 from Dec 16): club-style ticket with non-assigned balcony seats (first come, first served, no assigned ballroom seat), full access to the dance floor & DJ, 35 food items + live food stations, and premium open bar until midnight. Every ticket includes a free 1-year GoDesi Pass (free entry to GoDesi.com-hosted/promoted events, or discounted tickets per organizer agreement).",
  "Call for tickets & info: Rachna 908-421-1685 · Anil 732-983-7958 · Ashok 732-921-5606. Book online at NewYearEvesParty.com or GoDesi.com/9227.",
  "Sponsors welcome: Bronze ($1,500), Silver ($2,500) and Grand ($5,000) LED-screen sponsor packages, plus single add-ons — GoDesi.com/sponsor2027.",
].join("\n\n");

/**
 * The hall holds 400 people, so entry tiers add up to 400, counting a couple as 2:
 * early 40×2 + 120 + 25 + 25 = 250, Balcony 50, late 10×2 + 60 + 10 + 10 = 100.
 * Balcony's early and late tiers share their 50 seats (stockGroup "balcony").
 * `match` lists old names of the same ticket so bookings are kept when a tier is relabelled.
 * Sponsor packages are listed separately; the 2-pass ones add up to 18 more people.
 */
type TierSpec = {
  name: string;
  price: number;
  seats: number;
  note?: string;
  match?: string[];
  salesStart?: Date;
  salesEnd?: Date;
  kind?: "TICKET" | "SPONSOR";
  admits?: number;
  perks?: string[];
  bannerMonths?: number;
  bannerSlot?: BannerSlot;
  wallBricks?: number;
  stockGroup?: string;
};

const BANNER_YEAR = "320×100 banner on GoDesi.com for 1 year";

/**
 * Tickets the hall can sell across every window. Early and advance tiers sell the same
 * seats at different dates, so the tiers add up to more than this; the event total
 * caps them together (lib/events pooledSeatsLeft).
 */
const HALL_TICKETS = 350;

const BALCONY_NOTE =
  "Adults · non-assigned balcony seats, first come, first served · open bar till midnight, 35 food items + live stations, dance floor access · includes 1-year GoDesi Pass (free or discounted entry to GoDesi.com-hosted/promoted events, per organizer agreement)";

/** GoDesi business pages listed as sponsors of the party. */
const SPONSOR_BUSINESSES: string[] = [];

const TIERS: TierSpec[] = [
  { name: "Couple — Early", match: ["Couple — Early bird"], note: "Till Dec 15 · admits 2", price: 180, seats: 40, salesEnd: EARLY_END, admits: 2 },
  { name: "Adult (18+) — Early", match: ["Adults (18+) — Early"], note: "Till Dec 15", price: 95, seats: 120, salesEnd: EARLY_END },
  { name: "Big Kid (9–17) — Early", match: ["Kids (9–17) — Early"], note: "Till Dec 15", price: 80, seats: 25, salesEnd: EARLY_END },
  { name: "Small Kid (0–8) — Early", match: ["Kids (0–8) — Early"], note: "Till Dec 15", price: 65, seats: 25, salesEnd: EARLY_END },
  { name: "VIP Table for 10 with champagne — Early", match: ["VIP Table for 12 with champagne — Early"], note: "Till Dec 15 · 10 seats at a reserved VIP table (kept away from speakers), bottle of champagne on the table · only 5 tables", price: 1200, seats: 5, salesEnd: EARLY_END, admits: 10, stockGroup: "vip-table" },
  {
    name: "GoDesi Pass — Balcony (first come, first served) — Early",
    match: [
      "Balcony — Early · first come, first served, no table seating",
      "Singles — Balcony (chair only, all inclusive)",
      "Balcony seat — first come, first served",
      "Special balcony seat",
    ],
    note: `Till Dec 15 · ${BALCONY_NOTE}`,
    price: 75,
    seats: 50,
    salesEnd: EARLY_END,
    stockGroup: "balcony",
  },
  { name: "Couple", match: ["Couple"], note: "Admits 2", price: 250, seats: 10, salesStart: LATE_START, admits: 2 },
  { name: "Adult (18+)", match: ["Adults (18+)"], price: 150, seats: 60, salesStart: LATE_START },
  { name: "Big Kid (9–17)", match: ["Kids (9–17)"], price: 90, seats: 10, salesStart: LATE_START },
  { name: "Small Kid (0–8)", match: ["Kids (0–8)"], price: 75, seats: 10, salesStart: LATE_START },
  { name: "VIP Table for 10 with champagne", match: ["VIP Table for 12 with champagne"], note: "10 seats at a reserved VIP table (kept away from speakers), bottle of champagne on the table · only 5 tables", price: 2000, seats: 5, salesStart: LATE_START, admits: 10, stockGroup: "vip-table" },
  {
    name: "GoDesi Pass — Balcony (first come, first served)",
    match: ["Balcony — first come, first served, no table seating"],
    note: BALCONY_NOTE,
    price: 100,
    seats: 50,
    salesStart: LATE_START,
    stockGroup: "balcony",
  },
  {
    kind: "SPONSOR",
    name: "Grand sponsor",
    price: 5000,
    seats: 5,
    admits: 10,
    bannerMonths: 12,
    stockGroup: "vip-table",
    perks: [
      "Brand/logo on the DJ-booth LED screen every 10 minutes",
      "DJ thank-you announcement during the party",
      '"Table sponsored by" markers on all tables',
      "One reserved VIP table of 10 seats (kept away from speakers)",
      "Two standees beside the DJ booth/stage — order now and the two standees are included free",
      "Includes everything in the $2,000 Premium Partnership (GoDesi Elite marketing, supporters banner, placard & 10% client discount code)",
    ],
  },
  {
    kind: "SPONSOR",
    name: "Silver sponsor",
    price: 2500,
    seats: 5,
    admits: 10,
    bannerMonths: 12,
    stockGroup: "vip-table",
    perks: [
      "Logo on the DJ-booth LED screen every 20 minutes",
      "One reserved VIP table of 10 seats (kept away from speakers)",
      "Includes everything in the $2,000 Premium Partnership (GoDesi Elite marketing, supporters banner, placard & 10% client discount code)",
    ],
  },
  {
    kind: "SPONSOR",
    name: "Bronze sponsor",
    price: 1500,
    seats: 5,
    admits: 10,
    bannerMonths: 12,
    stockGroup: "vip-table",
    perks: [
      "Logo on the DJ-booth LED screen every 30 minutes",
      "One reserved VIP table of 10 seats (kept away from speakers)",
      "Includes everything in the $2,000 Premium Partnership (GoDesi Elite marketing, supporters banner, placard & 10% client discount code)",
    ],
  },
  { kind: "SPONSOR", name: "Standee sponsor", price: 350, seats: 2, admits: 2, bannerMonths: 12, perks: ["Your standee at the entrance", "2 tickets included", BANNER_YEAR] },
  { kind: "SPONSOR", name: "Banner inside the hall", price: 300, seats: 4, admits: 2, bannerMonths: 12, perks: ["Your banner inside the Big Ball Room", "2 tickets included", BANNER_YEAR] },
  { kind: "SPONSOR", name: "LED screen logo or clip", price: 500, seats: 3, admits: 2, bannerMonths: 12, perks: ["Your logo or video clip on the LED screen", "2 tickets included", BANNER_YEAR] },
  { kind: "SPONSOR", name: "Table sponsor", price: 1500, seats: 10, admits: 0, bannerMonths: 12, perks: ["Bottle of champagne on the table", "Table marker: \"Table sponsored by <your business>\"", BANNER_YEAR] },
  { kind: "SPONSOR", name: "Belly dancer sponsor", price: 600, seats: 1, admits: 0, perks: ["Belly dance performance presented by your business"] },
  { kind: "SPONSOR", name: "Photo booth sponsor", price: 900, seats: 1, admits: 0, perks: ["Your logo on every photo booth photo"] },
  { kind: "SPONSOR", name: "Dhol sponsor", price: 400, seats: 1, admits: 0, perks: ["Dhol performance with your business name"] },
];

const REVIEWS: { name: string; comment: string; featured?: boolean }[] = [
  { name: "Priya", featured: true, comment: "Thank you for organizing such an incredible New Year's celebration! The event was spectacular. The venue was beautiful, the décor was vibrant, classy and elegant. The food options were great and delicious — the live food stations added a nice variety. The music and DJ was phenomenal, he had a good mix of genres and kept the energy alive on the dance floor. Loved the 360 dance station. Kudos to your team for all the effort that went into making it a memorable night for all of us. You keep raising the bar. Looking forward to the next one!" },
  { name: "Guest", featured: true, comment: "This was the best new year party I have ever attended, both in India and USA combined. Amazing food and dance floor — me and my friends danced our hearts out. You guys really managed the event very well, not too crowded, place to sit and what not. Will surely come to your party again next year." },
  { name: "Prema", featured: true, comment: "We have been attending your party for the past few years and love it. Everything was just perfect — from the warm atmosphere to the delicious food, music and thoughtful details. You truly have a talent for making everyone feel welcome and ensuring the night was unforgettable!" },
  { name: "Ambica", comment: "Thank you for hosting such an incredible New Year's party. From the moment I walked in, I could feel the warmth and love you put into every detail. The food was absolutely amazing — each dish was so delicious, and it truly added to the festive atmosphere. The DJ was fantastic, keeping the energy high and the dance floor alive all night long! But more than anything, it was your warmth and hospitality that made the night so special. It was a celebration we'll always cherish!" },
  { name: "Charul", comment: "Everything, from the warm ambiance to the delicious food and thoughtful details, made the evening truly special. Your effort in bringing everyone together and creating such a memorable experience is deeply appreciated. It was a beautiful way to ring in the new year, surrounded by great company and joy. To many more!" },
  { name: "Manish", comment: "You guys got so many blessings for hosting such an awesome NYE party, giving everyone so many amazing memories for a long time to cherish. Met so many new faces, made new friends. Looking forward to more such great events in future — keep doing what you are doing, you guys ROCK!!!" },
  { name: "Gayatri", comment: "Thank you so much for planning such an amazing New Year's Eve party! Everything was so well organized, the venue was spacious and comfortable, and the food was absolutely delicious. It was truly a fun and memorable way to ring in the new year. Fantastic job!" },
  { name: "Shri", comment: "The DJ rocked the event! Keeping everyone glued to the dance floor! This was the perfect end to 2024 and welcome to 2025! Great event start to finish!" },
  { name: "Smitha", comment: "It was such a joy to celebrate with close friends and make wonderful memories to kick off the new year. Rachna and Anil put in a lot of effort to make the evening special." },
  { name: "Nikita", comment: "As always, it was a well organized and a fun event. We have been coming to their event for a few years now and will continue to do so." },
  { name: "Deepa", comment: "It was great organizing — loved the food options, décor, DJ and music and the fun 360 dance station. Had a wonderful time and a great start to the new year!" },
  { name: "Guest", comment: "It was an amazing event. Live stations did bring variety and made it special. DJ was good and overall event was great. Rachna and Anil are very friendly and were easy to work with. Will look forward to attending events hosted by this amazing couple." },
  { name: "Twinkle", comment: "Thank you Anil & Rachna for hosting such a grand & wonderful NY event celebration — we absolutely loved it! In spite of my injury I'm happy I could join & enjoy with you guys. Thank you for having us!" },
  { name: "Charul", comment: "Exceptional event management! We enjoyed yet another year of fantastic 31st celebration with friends. Thank you Anil & Rachna. You guys are rockstars!" },
  { name: "Priya", comment: "Another great event by your team. Also one of the best DJs we have seen in a while!" },
  { name: "Manish", comment: "Food, gathering & ambience was fantastic. Great party!" },
  { name: "Sonia", comment: "Thank you Rachna ji and Anil ji for a wonderful new year party with yummy food and good DJ." },
  { name: "Shital", comment: "Amazing party… thanks so much Rachna for the last-minute accommodation!" },
  { name: "Vidhi", comment: "Amazing party. Thank you!" },
];

/** Retired sponsor levels replaced by Grand/Silver/Bronze LED-screen packages; other sponsor tiers added by hand are left alone. */
const RETIRED_SPONSOR_TIERS = ["Gold sponsor", "Platinum sponsor"];

async function main() {
  const event = await db.event.findUnique({ where: { slug: SLUG }, include: { tiers: true } });
  if (!event) throw new Error(`No event ${SLUG}`);

  const used = new Set<string>();
  /** A tier whose name is still in TIERS belongs to that spec, never to another spec's `match`. */
  const specNames = new Set(TIERS.map((spec) => spec.name));
  for (let index = 0; index < TIERS.length; index += 1) {
    const spec = TIERS[index];
    const free = event.tiers.filter((tier) => !used.has(tier.id));
    const existing =
      free.find((tier) => tier.name === spec.name) ??
      free.find((tier) => !specNames.has(tier.name) && spec.match?.includes(tier.name));
    if (existing) used.add(existing.id);
    const data = {
      name: spec.name,
      note: spec.note ?? null,
      price: spec.price,
      seatsTotal: Math.max(spec.seats, existing?.seatsBooked ?? 0),
      sortOrder: index,
      salesStart: spec.salesStart ?? null,
      salesEnd: spec.salesEnd ?? null,
      kind: spec.kind ?? "TICKET",
      admits: spec.admits ?? 1,
      perks: spec.perks ?? [],
      bannerMonths: spec.bannerMonths ?? null,
      bannerSlot: spec.bannerSlot ?? null,
      wallBricks: spec.wallBricks ?? 0,
      stockGroup: spec.stockGroup ?? null,
    };
    if (existing) await db.ticketTier.update({ where: { id: existing.id }, data });
    else await db.ticketTier.create({ data: { ...data, eventId: event.id } });
  }

  const retired = (tier: { kind: string; name: string }) =>
    tier.kind === "TICKET" || RETIRED_SPONSOR_TIERS.includes(tier.name);
  for (const old of event.tiers.filter((tier) => !used.has(tier.id) && retired(tier))) {
    const sold =
      old.seatsBooked > 0 ||
      (await db.ticket.count({
        where: {
          tierId: old.id,
          OR: [{ status: "CONFIRMED" }, { status: "PENDING", createdAt: { gt: CHECKOUT_EXPIRY_CUTOFF } }],
        },
      })) > 0;
    if (sold) await db.ticketTier.update({ where: { id: old.id }, data: { salesEnd: new Date(), seatsTotal: old.seatsBooked } });
    else await db.ticketTier.delete({ where: { id: old.id } });
  }

  const tiers = await db.ticketTier.findMany({ where: { eventId: event.id, kind: "TICKET" } });
  await db.event.update({
    where: { id: event.id },
    data: {
      startsAt: new Date("2026-12-31T20:00:00-05:00"),
      endsAt: new Date("2027-01-01T01:00:00-05:00"),
      timeZone: "America/New_York",
      imageUrl: FLYER,
      description: DESCRIPTION,
      reviewsAlbumUrl: REVIEWS_ALBUM,
      tags: event.tags.includes(HIDE_SEATS_LEFT_TAG) ? event.tags : [...event.tags, HIDE_SEATS_LEFT_TAG],
      price: Math.min(...tiers.map((tier) => tier.price)),
      seatsTotal: Math.max(HALL_TICKETS, tiers.reduce((sum, tier) => sum + tier.seatsBooked, 0)),
    },
  });

  await db.$transaction([
    db.eventReview.deleteMany({ where: { eventId: event.id } }),
    db.eventReview.createMany({
      data: REVIEWS.map((review, index) => ({
        eventId: event.id,
        authorName: review.name,
        comment: review.comment,
        featured: Boolean(review.featured),
        source: "WhatsApp",
        sortOrder: index,
      })),
    }),
  ]);

  for (const slug of SPONSOR_BUSINESSES) {
    const business = await db.business.findUnique({ where: { slug }, select: { id: true } });
    if (!business) throw new Error(`No business ${slug}`);
    const key = { eventId: event.id, businessId: business.id };
    const existing = await db.eventSponsor.findUnique({ where: { eventId_businessId: key } });
    if (existing?.status !== "APPROVED")
      await db.eventSponsor.upsert({
        where: { eventId_businessId: key },
        create: { ...key, status: "APPROVED", approvedAt: new Date() },
        update: { status: "APPROVED", approvedAt: new Date() },
      });
  }

  console.log(`Updated ${SLUG}: ${tiers.length} tiers, ${REVIEWS.length} reviews, ${SPONSOR_BUSINESSES.length} sponsors linked`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
