import { PrismaClient } from "@prisma/client";

/**
 * Adds Anil's six companies (VDO Rental, MatchDesi, Brewhous, IntensiveCareIndia,
 * Future Finance Planning LLC, NJFind.com) as approved supporters & sponsors on
 * the GoDesi New Year's Eve 2027 party (`new-year-eves-party-2027-edison`).
 * Creates missing GoDesi business pages for VDO Rental and MatchDesi first.
 * Re-runnable.
 *
 *   DATABASE_URL=... npx tsx scripts/add-nye-house-sponsors.ts
 */
const db = new PrismaClient();
const SITE = "https://godesi.com";
const EVENT_SLUG = "new-year-eves-party-2027-edison";
const OWNER_EMAIL = "anilsellshomenj@gmail.com";

type NewBusiness = {
  slug: string;
  name: string;
  category: string;
  categorySlug: string;
  subcategorySlug: string;
  city: string;
  state: string;
  country: string;
  websiteUrl: string;
  logoUrl: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
};

const NEW_BUSINESSES: NewBusiness[] = [
  {
    slug: "vdorental-iselin",
    name: "VDO Rental",
    category: "Property Management",
    categorySlug: "real-estate",
    subcategorySlug: "real-estate-property-dealers",
    city: "Iselin",
    state: "NJ",
    country: "USA",
    websiteUrl: "https://vdorental.com/",
    logoUrl: `${SITE}/images/business/house-vdorental-logo.png`,
    description:
      "VDO Rental is a smart property and rental management platform for landlords — list rentals with video walkthroughs, screen tenants, and manage properties online.",
    seoTitle: "VDO Rental — Smart Property & Rental Management for Landlords",
    seoDescription:
      "Smart property and rental management for landlords on VDO Rental: video property listings, tenant screening, and streamlined rental management.",
  },
  {
    slug: "matchdesi-iselin",
    name: "MatchDesi",
    category: "Community & Social",
    categorySlug: "community-orgs",
    subcategorySlug: "community-orgs-indian-associations",
    city: "Iselin",
    state: "NJ",
    country: "USA",
    websiteUrl: "https://matchdesi.com/",
    logoUrl: `${SITE}/images/business/house-matchdesi-logo.png`,
    description:
      "MatchDesi connects South Asians worldwide for friendship, hobbies, learning, networking, and local social activities — meet friends and hobby partners without pressure.",
    seoTitle: "MatchDesi — Find Friends, Hobby Partners & Local Connections",
    seoDescription:
      "Connect with South Asians near you on MatchDesi for friendship, hobbies, learning, and local social activities.",
  },
];

const SPONSORS: Array<{ slug: string; offer: string; sortOrder: number }> = [
  {
    slug: "vdorental-iselin",
    offer: "Supporter & Sponsor · Smart property & rental management for landlords",
    sortOrder: 10,
  },
  {
    slug: "matchdesi-iselin",
    offer: "Supporter & Sponsor · Find friends, hobby partners & local connections",
    sortOrder: 11,
  },
  {
    slug: "brewhous-noida",
    offer: "Supporter & Sponsor · Design · Build · Launch · Operate",
    sortOrder: 12,
  },
  {
    slug: "intensive-care-india",
    offer: "Supporter & Sponsor · Top accredited hospitals & surgeons in India",
    sortOrder: 13,
  },
  {
    slug: "future-finance-planning-llc-east-brunswick",
    offer: "Supporter & Sponsor · IUL, mortgage protection & real estate",
    sortOrder: 14,
  },
  {
    slug: "njfind-iselin",
    offer: "Supporter & Sponsor · Real Estate, Mortgage, Insurance & Ventures Hub",
    sortOrder: 15,
  },
];

async function main() {
  const event = await db.event.findUniqueOrThrow({
    where: { slug: EVENT_SLUG },
    select: { id: true, title: true },
  });
  const owner = await db.user.findFirstOrThrow({
    where: { email: OWNER_EMAIL },
    select: { id: true },
  });

  for (const data of NEW_BUSINESSES) {
    const existing = await db.business.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });
    if (existing) {
      console.log(`business exists /business/${data.slug}`);
      continue;
    }
    await db.business.create({
      data: {
        ...data,
        ownerId: owner.id,
        status: "APPROVED",
      },
    });
    console.log(`created /business/${data.slug}`);
  }

  const now = new Date();
  for (const entry of SPONSORS) {
    const business = await db.business.findUniqueOrThrow({
      where: { slug: entry.slug },
      select: { id: true, name: true },
    });
    const existing = await db.eventSponsor.findUnique({
      where: {
        eventId_businessId: { eventId: event.id, businessId: business.id },
      },
      select: { id: true, status: true },
    });
    await db.eventSponsor.upsert({
      where: {
        eventId_businessId: { eventId: event.id, businessId: business.id },
      },
      create: {
        eventId: event.id,
        businessId: business.id,
        status: "APPROVED",
        offer: entry.offer,
        sortOrder: entry.sortOrder,
        approvedAt: now,
      },
      update: {
        status: "APPROVED",
        offer: entry.offer,
        sortOrder: entry.sortOrder,
        approvedAt: existing?.status === "APPROVED" ? undefined : now,
      },
    });
    console.log(
      `${existing ? "updated" : "added"} sponsor ${business.name} (${entry.slug}) on ${EVENT_SLUG}`,
    );
  }
}

main().finally(() => db.$disconnect());
