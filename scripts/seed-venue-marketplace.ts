import { PrismaClient } from "@prisma/client";
import { slugify } from "../src/lib/slug";
import { findUsState, normalizeCitySlug } from "../src/lib/venueMarketplace";

const prisma = new PrismaClient();

const DEFAULT_PACKAGES = [
  {
    slug: "basic",
    name: "Basic",
    description: "Essential nationwide venue listing & direct customer inquiry form.",
    monthlyCents: 1000,
    annualCents: 10000,
    features: [
      "Business listing on GoDesi Venue Network",
      "Contact details & Google Maps",
      "Basic photo gallery",
      "Direct customer inquiry form",
      "Basic directory placement",
    ],
    featuredPlacement: false,
    priorityPlacement: false,
    maxPhotos: 10,
    maxVideos: 1,
    sortOrder: 1,
  },
  {
    slug: "featured",
    name: "Featured",
    description: "Stand out with Featured placement, promotional badge, and expanded media.",
    monthlyCents: 2900,
    annualCents: 29000,
    features: [
      "Everything in Basic",
      "Featured venue placement in state & city directories",
      "Additional photos and videos",
      "Enhanced multi-hall profile",
      "Featured promotional badge",
      "More marketing exposure across GoDesi",
    ],
    featuredPlacement: true,
    priorityPlacement: false,
    maxPhotos: 30,
    maxVideos: 5,
    sortOrder: 2,
  },
  {
    slug: "premium",
    name: "Premium",
    description: "Top priority placement, video promotion, social exposure, and enhanced SEO.",
    monthlyCents: 4900,
    annualCents: 49000,
    features: [
      "Everything in Featured",
      "Priority promotional placement",
      "Video promotion & virtual tour showcase",
      "Social media exposure across GoDesi network",
      "Enhanced SEO profile",
      "Additional promotional opportunities",
    ],
    featuredPlacement: true,
    priorityPlacement: true,
    maxPhotos: 60,
    maxVideos: 15,
    sortOrder: 3,
  },
  {
    slug: "annual-partner",
    name: "Annual Partner",
    description: "Full-year GoDesi marketing partnership with approved annual discount.",
    monthlyCents: 0,
    annualCents: 49900,
    features: [
      "Everything in Premium",
      "Annual GoDesi marketing partnership",
      "Homepage & regional campaign spotlights",
      "Dedicated onboarding support",
    ],
    featuredPlacement: true,
    priorityPlacement: true,
    maxPhotos: 100,
    maxVideos: 25,
    sortOrder: 4,
  },
];

async function main() {
  // 1. Seed default configurable venue packages
  for (const pkg of DEFAULT_PACKAGES) {
    await prisma.venuePackage.upsert({
      where: { slug: pkg.slug },
      create: pkg,
      update: {
        name: pkg.name,
        description: pkg.description,
        features: pkg.features,
        featuredPlacement: pkg.featuredPlacement,
        priorityPlacement: pkg.priorityPlacement,
        maxPhotos: pkg.maxPhotos,
        maxVideos: pkg.maxVideos,
        sortOrder: pkg.sortOrder,
      },
    });
  }
  console.log("Seeded default VenuePackage tiers.");

  // 2. Backfill stateSlug & citySlug on existing Venue rows
  const existingVenues = await prisma.venue.findMany({
    select: { id: true, city: true, citySlug: true, state: true, stateSlug: true },
  });
  let backfilled = 0;
  for (const v of existingVenues) {
    const sSlug = v.stateSlug || findUsState(v.state)?.slug || null;
    const cSlug = v.citySlug || normalizeCitySlug(v.city) || null;
    if (sSlug !== v.stateSlug || cSlug !== v.citySlug) {
      await prisma.venue.update({
        where: { id: v.id },
        data: { stateSlug: sSlug, citySlug: cSlug },
      });
      backfilled++;
    }
  }
  console.log(`Backfilled stateSlug/citySlug on ${backfilled} existing venues.`);

  // 3. Seed Parlor Banquet (Edison, NJ) with its 7 individual halls
  const parlorHalls = [
    {
      name: "Ellora Hall",
      description: "Elegant indoor banquet hall suited for weddings, engagements, sangeet nights, and family celebrations.",
      facilities: ["Stage", "Dance Floor", "Professional Lighting", "Sound System"],
      foodArrangements: "In-house & approved catering options available — inquire directly for menus.",
    },
    {
      name: "Sapphire Ballroom",
      description: "Spacious ballroom space designed for wedding receptions, galas, and milestone celebrations.",
      facilities: ["Stage", "Dance Floor", "Professional Lighting", "Bridal Suite"],
      foodArrangements: "Customizable vegetarian, Indian, and multicultural catering packages.",
    },
    {
      name: "Garden Hall",
      description: "Bright, welcoming event hall ideal for engagements, baby showers, anniversaries, and daytime ceremonies.",
      facilities: ["Parking Available", "Wheelchair Accessible", "Restrooms", "Wi-Fi"],
      foodArrangements: "Flexible catering arrangements upon direct venue consultation.",
    },
    {
      name: "Victorian Hall",
      description: "Classic banquet setting tailored for intimate receptions, birthdays, and private social gatherings.",
      facilities: ["Dance Floor", "Sound System", "Professional Lighting", "Changing Rooms"],
      foodArrangements: "Custom menu options available directly through the venue team.",
    },
    {
      name: "Gold Ballroom",
      description: "Grand celebration space accommodating larger weddings, cultural programs, and corporate banquets.",
      facilities: ["Stage", "Dance Floor", "Projector & Screens", "Sound System", "Valet Parking"],
      foodArrangements: "Full-service banquet catering options available — confirm details directly.",
    },
    {
      name: "Platinum Ballroom",
      description: "Signature ballroom space for flagship weddings, receptions, and large community galas.",
      facilities: ["Stage", "Dance Floor", "Bridal Suite", "Professional Lighting", "Valet Parking"],
      foodArrangements: "Tailored multi-cuisine banquet menus available on inquiry.",
    },
    {
      name: "Ballroom by Parlor",
      description: "Modern event ballroom designed for contemporary receptions, conferences, and private celebrations.",
      facilities: ["Stage", "Dance Floor", "Projector & Screens", "Wi-Fi", "Parking Available"],
      foodArrangements: "Contact venue directly for current catering and package options.",
    },
  ];

  const parlor = await prisma.venue.upsert({
    where: { name_city: { name: "Parlor Banquet", city: "Edison" } },
    create: {
      name: "Parlor Banquet",
      slug: "parlor-banquet",
      description:
        "Parlor Banquet in Edison, New Jersey is a premier multi-hall wedding, reception, and celebration destination offering seven distinct event spaces under one roof. Contact the venue directly via GoDesi to check date availability, tour individual ballrooms, and request custom packages.",
      city: "Edison",
      citySlug: "edison",
      state: "NJ",
      stateSlug: "new-jersey",
      zipCode: "08817",
      country: "USA",
      status: "ACTIVE",
      verified: true,
      featured: true,
      featuredRank: 100,
      indoorOutdoor: "INDOOR",
      categories: ["banquet-halls", "wedding-venues", "party-halls", "corporate-event-spaces"],
      eventTypes: [
        "Weddings",
        "Receptions",
        "Engagements",
        "Birthdays",
        "Anniversaries",
        "Baby Showers",
        "Corporate Meetings",
        "Cultural Events",
        "Private Parties",
      ],
      facilities: [
        "Parking Available",
        "Valet Parking",
        "Wheelchair Accessible",
        "Bridal Suite",
        "Changing Rooms",
        "Restrooms",
        "Dance Floor",
        "Stage",
        "Professional Lighting",
        "Sound System",
        "Projector & Screens",
        "Wi-Fi",
      ],
      cateringOptions: [
        "In-House Catering",
        "Outside Catering Allowed",
        "Vegetarian",
        "Jain Food",
        "Indian Cuisine",
        "Gujarati Cuisine",
        "Punjabi Cuisine",
        "South Indian Cuisine",
        "American Cuisine",
      ],
      halls: parlorHalls.map((h) => h.name),
      bookable: true,
    },
    update: {
      slug: "parlor-banquet",
      citySlug: "edison",
      state: "NJ",
      stateSlug: "new-jersey",
      status: "ACTIVE",
      verified: true,
      featured: true,
      featuredRank: 100,
      halls: parlorHalls.map((h) => h.name),
    },
  });

  for (let i = 0; i < parlorHalls.length; i++) {
    const h = parlorHalls[i];
    const hSlug = slugify(h.name);
    await prisma.venueHall.upsert({
      where: { venueId_slug: { venueId: parlor.id, slug: hSlug } },
      create: {
        venueId: parlor.id,
        name: h.name,
        slug: hSlug,
        description: h.description,
        facilities: h.facilities,
        foodArrangements: h.foodArrangements,
        sortOrder: i + 1,
        active: true,
      },
      update: {
        name: h.name,
        description: h.description,
        facilities: h.facilities,
        foodArrangements: h.foodArrangements,
        sortOrder: i + 1,
        active: true,
      },
    });
  }
  console.log("Seeded Parlor Banquet (Edison, NJ) with 7 halls.");

  // 4. Additional sample venues across NJ, NY, PA to demonstrate national multi-state directory
  const samples = [
    {
      name: "Oak Tree Grand Ballroom",
      slug: "oak-tree-grand-ballroom",
      city: "Iselin",
      state: "NJ",
      stateSlug: "new-jersey",
      zipCode: "08830",
      description:
        "Sample GoDesi showcase venue in Iselin, NJ near Oak Tree Road — suited for weddings, engagements, receptions, and community celebrations.",
      categories: ["banquet-halls", "wedding-venues", "religious-cultural-spaces"],
      eventTypes: ["Weddings", "Receptions", "Engagements", "Cultural Events", "Birthdays"],
      facilities: ["Parking Available", "Stage", "Dance Floor", "Sound System", "Wi-Fi"],
      cateringOptions: ["In-House Catering", "Vegetarian", "Jain Food", "Indian Cuisine"],
      indoorOutdoor: "INDOOR",
      featured: true,
      featuredRank: 80,
    },
    {
      name: "Queens Terrace Event Center",
      slug: "queens-terrace-event-center",
      city: "Queens",
      state: "NY",
      stateSlug: "new-york",
      zipCode: "11354",
      description:
        "Sample GoDesi showcase venue in Queens, NY featuring flexible banquet and corporate event spaces for New York metro celebrations.",
      categories: ["banquet-halls", "corporate-event-spaces", "rooftop-venues"],
      eventTypes: ["Weddings", "Corporate Meetings", "Conferences", "Anniversaries", "Private Parties"],
      facilities: ["Valet Parking", "Wheelchair Accessible", "Projector & Screens", "Sound System", "Wi-Fi"],
      cateringOptions: ["In-House Catering", "Outside Catering Allowed", "Halal", "Vegetarian", "American Cuisine"],
      indoorOutdoor: "BOTH",
      featured: false,
      featuredRank: 50,
    },
    {
      name: "Liberty Bell Banquet & Conference Hall",
      slug: "liberty-bell-banquet-conference-hall",
      city: "Philadelphia",
      state: "PA",
      stateSlug: "pennsylvania",
      zipCode: "19103",
      description:
        "Sample GoDesi showcase venue in Philadelphia, PA hosting weddings, fundraisers, corporate conferences, and milestone family gatherings.",
      categories: ["wedding-venues", "conference-centers", "hotels-resorts"],
      eventTypes: ["Weddings", "Receptions", "Conferences", "Fundraisers", "Graduation Parties"],
      facilities: ["Parking Available", "Hotel Accommodation", "Stage", "Bridal Suite", "Wi-Fi"],
      cateringOptions: ["In-House Catering", "Vegetarian", "Vegan", "Gluten-Free", "American Cuisine"],
      indoorOutdoor: "INDOOR",
      featured: false,
      featuredRank: 40,
    },
  ];

  for (const s of samples) {
    await prisma.venue.upsert({
      where: { name_city: { name: s.name, city: s.city } },
      create: {
        name: s.name,
        slug: s.slug,
        city: s.city,
        citySlug: normalizeCitySlug(s.city),
        state: s.state,
        stateSlug: s.stateSlug,
        zipCode: s.zipCode,
        country: "USA",
        description: s.description,
        categories: s.categories,
        eventTypes: s.eventTypes,
        facilities: s.facilities,
        cateringOptions: s.cateringOptions,
        indoorOutdoor: s.indoorOutdoor,
        status: "ACTIVE",
        verified: false,
        featured: s.featured,
        featuredRank: s.featuredRank,
        bookable: true,
      },
      update: {
        citySlug: normalizeCitySlug(s.city),
        stateSlug: s.stateSlug,
        status: "ACTIVE",
      },
    });
  }
  console.log("Seeded 3 additional multi-state sample venues (NJ, NY, PA).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
