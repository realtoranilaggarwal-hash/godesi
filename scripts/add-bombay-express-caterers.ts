import { PrismaClient } from "@prisma/client";

/**
 * Bombay Express & Vaisnav Caterers (Edison, NJ) — creates or updates their
 * Premium Featured GoDesi business listing and 5 sitewide banners (Leaderboard,
 * Sidebar, Mobile, Skyscraper, Halfpage). Safe to re-run.
 *
 *   DATABASE_URL=... npx tsx scripts/add-bombay-express-caterers.ts
 */
const db = new PrismaClient();

const SLUG = "bombay-express-vaisnav-caterers-edison";
const LINK = `https://godesi.com/business/${SLUG}`;
const ENDS = new Date("2027-12-30T05:00:00Z");

const description = [
  "Bombay Express & Vaisnav Caterers is an authentic 100% vegetarian Indian catering service based in Edison, New Jersey (2849 Woodbridge Ave, Edison, NJ 08837), serving weddings, birthdays, corporate events, and family celebrations across Edison, Iselin, Central Jersey, and the Tri-State area.",
  "",
  "Cuisine & Catering: Full-service event menus spanning Gujarati, Kathiyawadi, Rajasthani, Punjabi, South Indian, live chaat corners, fresh farsan, traditional Indian sweets, and Indo-Chinese specialties — plus select Mexican, Italian, Mediterranean, and fusion/continental options.",
  "",
  "Notable Favorites: Khandvi, fafda, boondi ladoo, kesar pista basundi, shrikhand, live pani puri & chaat stations, and flexible per-person or tray-style catering packages.",
  "",
  "Dietary & Service Options: Drop-off trays, full buffet setups, or live stations with Jain, vegan, and no-onion/no-garlic menus available upon request. Call or WhatsApp (732) 986-6241 to confirm availability, menus, and pickup/delivery details.",
].join("\n");

const BANNERS = [
  {
    id: "bombay-express-728",
    slot: "LEADERBOARD" as const,
    title:
      "Bombay Express & Vaisnav Caterers — Pure Veg & Jain Indian Catering in Edison, NJ",
    imageUrl: "/banners/bombay-express/bombay-express-728x90.png",
  },
  {
    id: "bombay-express-300",
    slot: "SIDEBAR" as const,
    title:
      "Bombay Express & Vaisnav Caterers — Gujarati, Punjabi, Chaat & Wedding Catering (Edison, NJ)",
    imageUrl: "/banners/bombay-express/bombay-express-300x250.png",
  },
  {
    id: "bombay-express-320",
    slot: "MOBILE" as const,
    title:
      "Bombay Express & Vaisnav Caterers — Pure Veg Indian Catering · (732) 986-6241",
    imageUrl: "/banners/bombay-express/bombay-express-320x100.png",
  },
  {
    id: "bombay-express-160",
    slot: "SKYSCRAPER" as const,
    title:
      "Bombay Express & Vaisnav Caterers — Weddings, Parties & Corporate Catering in Edison, NJ",
    imageUrl: "/banners/bombay-express/bombay-express-160x600.png",
  },
  {
    id: "bombay-express-300x600",
    slot: "HALFPAGE" as const,
    title:
      "Bombay Express & Vaisnav Caterers — 100% Pure Vegetarian & Jain Catering · Edison, NJ",
    imageUrl: "/banners/bombay-express/bombay-express-300x600.png",
  },
];

async function main() {
  const data = {
    name: "Bombay Express & Vaisnav Caterers",
    category: "Caterers",
    categorySlug: "food-catering",
    subcategorySlug: "food-catering-caterers",
    extraCategorySlugs: [
      "food-catering-banquet-and-party-catering",
      "food-catering-halal-and-jain-food",
      "food-catering-chaat-and-street-food",
      "food-catering-sweet-shops",
      "events-wedding-caterers",
      "events-wedding-regional-cuisine-catering",
    ],
    description,
    address: "2849 Woodbridge Ave, Edison, NJ 08837",
    city: "Edison",
    state: "NJ",
    country: "US",
    phone: "+1 (732) 986-6241",
    whatsappNumber: "+17329866241",
    websiteUrl: "https://bombay-express.com/",
    instagramUrl: "https://www.instagram.com/bombayexpress_aj/",
    facebookUrl: "https://www.facebook.com/p/Bombay-Express-100057659282327/",
    yelpUrl: "https://m.yelp.com/biz/bombay-express-and-vaishnav-caterers-edison",
    logoUrl: "/banners/bombay-express/logo.png",
    coverUrl: "/banners/bombay-express/cover.png",
    videoUrl: "https://youtu.be/5cFVZtG9jV8",
    videoUrls: [
      "https://youtu.be/5cFVZtG9jV8",
      "https://youtube.com/shorts/p3W29C524aM",
    ],
    status: "APPROVED" as const,
    featured: true,
    featuredRank: 2,
    featuredUntil: ENDS,
    seoTitle:
      "Bombay Express & Vaisnav Caterers — Pure Vegetarian & Jain Catering in Edison, NJ",
    seoDescription:
      "100% pure vegetarian Indian catering in Edison, NJ: Gujarati, Kathiyawadi, Rajasthani, Punjabi, South Indian, chaat, farsan & sweets for weddings, parties & corporate events. Call (732) 986-6241.",
    specialties: [
      "100% Pure Vegetarian Indian Catering",
      "Jain & No-Onion / No-Garlic Menus",
      "Gujarati, Kathiyawadi & Rajasthani Cuisine",
      "Punjabi, South Indian & Indo-Chinese Catering",
      "Live Chaat Stations, Farsan & Sweets",
      "Khandvi, Fafda & Boondi Ladoo",
      "Wedding, Birthday & Corporate Catering",
      "Drop-Off Trays, Buffet & Live Stations",
    ],
  };

  const existing = await db.business.findFirst({
    where: { OR: [{ slug: SLUG }, { previousSlugs: { has: SLUG } }] },
    select: { id: true, slug: true },
  });

  if (existing) {
    await db.business.update({ where: { id: existing.id }, data });
    console.log({ action: "updated", id: existing.id, url: LINK });
  } else {
    const created = await db.business.create({ data: { slug: SLUG, ...data } });
    console.log({ action: "created", id: created.id, url: LINK });
  }

  for (const banner of BANNERS) {
    const existingBanner = await db.banner.findUnique({
      where: { id: banner.id },
      select: { position: true, slot: true },
    });
    let position = existingBanner?.slot === banner.slot ? existingBanner.position : undefined;
    if (position === undefined) {
      const agg = await db.banner.aggregate({
        where: { slot: banner.slot },
        _max: { position: true },
      });
      position = (agg._max.position ?? 0) + 1;
    }
    const row = {
      slot: banner.slot,
      position,
      title: banner.title,
      imageUrl: banner.imageUrl,
      linkUrl: LINK,
      active: true,
      status: "ACTIVE" as const,
      startsAt: new Date(),
      endsAt: ENDS,
    };
    await db.banner.upsert({
      where: { id: banner.id },
      create: { id: banner.id, ...row },
      update: row,
    });
    console.log("BANNER:", banner.id, banner.slot, position, banner.imageUrl);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
