import { PrismaClient } from "@prisma/client";

/**
 * Adds 12 companies (VDO Rental, MatchDesi, Brewhous, IntensiveCareIndia,
 * Future Finance Planning LLC, NJFind.com, SocialDada.com, FlipPurchase.com,
 * RefiYourLoans, GarmentsSourcing.com, VsellHome, Royal Albert Palace) as
 * approved supporters & sponsors on the GoDesi New Year's Eve 2027 party
 * (`new-year-eves-party-2027-edison`). Creates missing GoDesi business pages
 * unclaimed (`ownerId: null`) first. Re-runnable.
 *
 *   DATABASE_URL=... npx tsx scripts/add-nye-house-sponsors.ts
 */
const db = new PrismaClient();
const SITE = "https://godesi.com";
const EVENT_SLUG = "new-year-eves-party-2027-edison";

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
    subcategorySlug: "real-estate-property-management",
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
  {
    slug: "garmentssourcing-iselin",
    name: "GarmentsSourcing.com",
    category: "Garments & Textiles",
    categorySlug: "trade-sourcing",
    subcategorySlug: "trade-sourcing-garments-and-textiles",
    city: "Iselin",
    state: "NJ",
    country: "USA",
    websiteUrl: "https://garmentssourcing.com/",
    logoUrl: `${SITE}/images/business/house-garmentssourcing-logo.png`,
    description:
      "GarmentsSourcing.com is a global B2B garment sourcing platform connecting fashion brands, retailers, and buyers directly with vetted apparel manufacturers and textile suppliers.",
    seoTitle: "GarmentsSourcing.com — Global B2B Garment Sourcing Platform",
    seoDescription:
      "Source apparel and textiles globally on GarmentsSourcing.com — connect directly with vetted garment manufacturers and wholesale suppliers.",
  },
  {
    slug: "vsellhome-iselin",
    name: "VsellHome",
    category: "Flats for Sale",
    categorySlug: "real-estate",
    subcategorySlug: "real-estate-flats-for-sale",
    city: "Iselin",
    state: "NJ",
    country: "USA",
    websiteUrl: "https://vsellhome.com/",
    logoUrl: `${SITE}/images/business/house-vsellhome-logo.png`,
    description:
      "VsellHome lets homeowners sell smart and pay what they think is fair — flexible home selling options designed to maximize your net proceeds.",
    seoTitle: "VsellHome — Sell Smart. Pay What You Think Is Fair.",
    seoDescription:
      "Sell your home smart with VsellHome — transparent, flexible home selling options where you pay what you think is fair.",
  },
  {
    slug: "royal-albert-palace-fords",
    name: "Royal Albert Palace",
    category: "Banquet Halls & Venues",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-banquet-halls-and-venues",
    city: "Fords",
    state: "NJ",
    country: "USA",
    websiteUrl: "https://www.royalalbertspalace.com/",
    logoUrl: `${SITE}/images/business/house-royalalbertpalace-logo.png`,
    description:
      "Royal Albert's Palace in Fords/Edison, NJ is a premier South Asian banquet hall and grand ballroom venue hosting weddings, receptions, galas, and New Year's Eve celebrations.",
    seoTitle: "Royal Albert Palace — Premier Banquet Halls & Grand Ballroom in NJ",
    seoDescription:
      "Host weddings, receptions, and grand celebrations at Royal Albert's Palace in Fords/Edison, NJ — premier banquet halls and catering.",
  },
];

const SPONSORS: Array<{
  slug: string;
  ownerEmail?: string;
  offer: string;
  sortOrder: number;
}> = [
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
  {
    slug: "socialdada",
    offer: "Supporter & Sponsor · Find the perfect web professional for your business",
    sortOrder: 16,
  },
  {
    slug: "flippurchasecom-edison",
    offer: "Supporter & Sponsor · Sell your home fast for cash or list for 1%",
    sortOrder: 17,
  },
  {
    slug: "refiyourloans",
    offer: "Supporter & Sponsor · Your home finance decision engine",
    sortOrder: 18,
  },
  {
    slug: "garmentssourcing-iselin",
    offer: "Supporter & Sponsor · Global B2B garment sourcing platform",
    sortOrder: 19,
  },
  {
    slug: "vsellhome-iselin",
    offer: "Supporter & Sponsor · Sell smart. Pay what you think is fair.",
    sortOrder: 20,
  },
  {
    slug: "royal-albert-palace-fords",
    offer: "Venue Partner & Sponsor · Premier banquet halls in Edison/Fords, NJ",
    sortOrder: 21,
  },
  {
    slug: "sn-travels-tours-iselin",
    offer: "Supporter & Sponsor · Airline ticketing, vacations, visa, OCI & passport services",
    sortOrder: 22,
  },
  {
    slug: "chic-shagun-iselin",
    offer: "Supporter & Sponsor · One-stop wedding & gift store in Iselin, NJ",
    sortOrder: 23,
  },
  {
    slug: "md-events",
    ownerEmail: "mdevents720@gmail.com",
    offer: "Entertainment Partner · Desi DJs, live Dhol & sound for NYE 2027",
    sortOrder: 24,
  },
  {
    slug: "dj-shubh",
    ownerEmail: "djshubhent@gmail.com",
    offer: "Entertainment Partner · Bollywood, Punjabi & Top 40 DJ (M&D Events)",
    sortOrder: 25,
  },
  {
    slug: "nyc-dj-dev",
    offer: "Entertainment Partner · NY/NJ Bollywood & open-format DJ (M&D Events)",
    sortOrder: 26,
  },
];

const LOGO_BACKFILLS: Array<{ slug: string; logoUrl: string }> = [
  {
    slug: "sn-travels-tours-iselin",
    logoUrl: `${SITE}/images/business/house-sntravel-logo.png`,
  },
  {
    slug: "chic-shagun-iselin",
    logoUrl: `${SITE}/images/business/house-chicshagun-logo.png`,
  },
];

async function main() {
  const event = await db.event.findUniqueOrThrow({
    where: { slug: EVENT_SLUG },
    select: { id: true, title: true },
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
        status: "APPROVED",
      },
    });
    console.log(`created /business/${data.slug}`);
  }

  for (const item of LOGO_BACKFILLS) {
    const biz = await db.business.findUnique({
      where: { slug: item.slug },
      select: { id: true, logoUrl: true },
    });
    if (biz && !biz.logoUrl) {
      await db.business.update({
        where: { id: biz.id },
        data: { logoUrl: item.logoUrl },
      });
      console.log(`updated logoUrl on /business/${item.slug}`);
    }
  }

  // Populate blank fields on Sharad Agarwal's self-created 2nd profile (sharad-agarwal-2)
  // from sntravel.net without overwriting edits he makes later.
  const sharadUser = await db.user.findUnique({
    where: { username: "sharad-agarwal-2" },
    select: {
      id: true,
      name: true,
      headline: true,
      bio: true,
      location: true,
      websiteUrl: true,
      whatsappNumber: true,
      experience: true,
      skills: true,
    },
  });
  if (sharadUser) {
    const patch: Record<string, unknown> = {};
    if (!sharadUser.name || sharadUser.name.trim().toLowerCase() === "sharad agarwal") {
      patch.name = "Sharad Agarwal — SN Travels & Tours";
    }
    if (!sharadUser.headline) {
      patch.headline =
        "SN Travel & Tours, Inc. — Airline Ticketing, Cruises, Vacations, Visa, OCI & Passport Services";
    }
    if (!sharadUser.bio) {
      patch.bio =
        "Welcome to S N Travel & Tours, Inc. We offer full-service travel planning including airline ticketing, vacation packages (Kailash Mansarovar, Amarnath Yatra, Goa, Rajasthan), cruises, travel insurance, notary, passport, OCI, and home visa services — with offices in Jackson Heights, NY (718-639-9700) and Oak Tree Road / Iselin, NJ (732-283-0566).";
    }
    if (!sharadUser.location) {
      patch.location =
        "290 Benjamin Avenue, Iselin, NJ 08830 & 37-11 74th St Suite 206, Jackson Heights, NY 11372";
    }
    if (!sharadUser.websiteUrl) {
      patch.websiteUrl = "https://www.sntravel.net/";
    }
    if (!sharadUser.whatsappNumber) {
      patch.whatsappNumber = "+17322830566";
    }
    if (!sharadUser.experience) {
      patch.experience =
        "Airline Ticketing, Visa Service, Cruises, Vacation Packages, Travel Insurance, Notary Service, Passport Service, OCI, Home Visa Services, Passport Photo";
    }
    if (!sharadUser.skills.length) {
      patch.skills = [
        "Airline Ticketing",
        "Visa Service",
        "Cruises",
        "Vacation Packages",
        "Travel Insurance",
        "Notary Service",
        "Passport Service",
        "OCI",
        "Home Visa Services",
        "Passport Photo",
      ];
    }
    if (Object.keys(patch).length > 0) {
      await db.user.update({
        where: { id: sharadUser.id },
        data: patch,
      });
      console.log("updated blank fields on /sharad-agarwal-2 from sntravel.net");
    } else {
      console.log("user profile /sharad-agarwal-2 already populated");
    }
  }

  const now = new Date();
  for (const entry of SPONSORS) {
    let business = await db.business.findUnique({
      where: { slug: entry.slug },
      select: { id: true, name: true, slug: true },
    });
    if (!business && entry.ownerEmail) {
      business = await db.business.findFirst({
        where: { owner: { email: entry.ownerEmail } },
        select: { id: true, name: true, slug: true },
      });
    }
    if (!business) {
      throw new Error(`Sponsor business not found for slug "${entry.slug}"`);
    }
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
