import { PrismaClient } from "@prisma/client";

/**
 * DSL Limo Service (Parlin, NJ) — creates or updates their Featured GoDesi
 * business profile for the $100 1-year-only package (+ 5 side banners).
 * Re-runnable.
 *
 *   DATABASE_URL=... npx tsx scripts/add-dsl-limo-service.ts
 */
const db = new PrismaClient();

const SLUG = "dsl-limo-service-parlin";
const LINK = `https://godesi.com/business/${SLUG}`;
const ENDS = new Date("2027-12-28T05:00:00Z");

const description = [
  "DSL Limo Service is a premier Newark Airport limousine, black car, and executive chauffeur service based in Parlin, New Jersey — serving New Jersey, New York City, Long Island, Connecticut, and Pennsylvania 24/7 since 2010.",
  "",
  "Flat-rate airport transfers with live flight tracking, meet & greet, and 30 minutes complimentary airport wait time to Newark Liberty (EWR), Teterboro (TEB), JFK, LaGuardia (LGA), and Westchester County (HPN), plus direct airport-to-airport connections.",
  "",
  "Late-model luxury sedans, mid & full-size SUVs, and 10–14 passenger Sprinter vans for corporate travel, hourly chauffeur hire, weddings, events, point-to-point rides, and long-distance Tri-State trips. Call (800) 679-3415 or WhatsApp (917) 847-8075.",
].join("\n");

async function main() {
  const data = {
    name: "DSL Limo Service",
    category: "Car Rentals",
    categorySlug: "travel",
    subcategorySlug: "travel-car-rentals",
    extraCategorySlugs: [
      "events-wedding",
      "events-wedding-luxury-cars",
      "events-wedding-guest-transport",
    ],
    description,
    address: "3193 Washington Rd, Parlin, NJ 08859",
    city: "Parlin",
    state: "NJ",
    country: "US",
    phone: "+1 (800) 679-3415",
    whatsappNumber: "+19178478075",
    publicEmail: "info@dsllimoservice.com",
    websiteUrl: "https://www.dsllimoservice.com/",
    availability: "24/7 — All Days",
    status: "APPROVED" as const,
    featured: true,
    featuredRank: 2,
    featuredUntil: ENDS,
    seoTitle: "DSL Limo Service — Newark Airport Limo & Black Car Service in Parlin, NJ",
    seoDescription:
      "24/7 flat-rate airport limo, black car, SUV, Sprinter van & chauffeur service in Parlin, NJ serving EWR, JFK, LGA, TEB & NYC. Call (800) 679-3415.",
    specialties: [
      "Newark Airport (EWR) Car Service",
      "JFK, LGA & Teterboro Airport Transfers",
      "Airport-to-Airport Transfers",
      "Executive Black Car & Chauffeur Service",
      "Hourly Car Service",
      "Sprinter Van Service (10–14 Passengers)",
      "Point-to-Point & Long-Distance Rides",
      "Wedding & Event Transportation",
    ],
  };

  const existing = await db.business.findFirst({
    where: { OR: [{ slug: SLUG }, { previousSlugs: { has: SLUG } }] },
    select: { id: true, slug: true },
  });

  if (existing) {
    await db.business.update({ where: { id: existing.id }, data });
    console.log({ action: "updated", id: existing.id, url: LINK, ends: ENDS.toISOString() });
  } else {
    const created = await db.business.create({ data: { slug: SLUG, ...data } });
    console.log({ action: "created", id: created.id, url: LINK, ends: ENDS.toISOString() });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
