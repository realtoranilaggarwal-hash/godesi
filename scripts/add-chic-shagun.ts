import fs from "node:fs";
import { put } from "@vercel/blob";
import { PrismaClient } from "@prisma/client";

/**
 * Chic Shagun (Iselin NJ) $100 Premium listing: updates the page from their
 * business card, uses their Best of 2026 award as the header, features it for a
 * year, and adds a 600×500 sidebar banner.
 * Needs BLOB_READ_WRITE_TOKEN. Re-runnable.
 *
 *   npx tsx scripts/add-chic-shagun.ts
 */
const db = new PrismaClient();

const SLUG = "chic-shagun-iselin";
const LINK = `https://godesi.com/business/${SLUG}`;
const ENDS = new Date("2027-12-04T05:00:00Z");
const TITLE = "Chic Shagun — One Stop Wedding & Gift Store, Iselin NJ";
const FILE = "chic-shagun-sidebar-v2.png";
const HEADER = "chic-shagun-header.png";
const PLAYLIST = "https://www.youtube.com/playlist?list=PLNWEnWMlqjts";

const description = [
  "Chic Shagun is a one stop wedding and gift store at 63 Middlesex Ave, Iselin, New Jersey — winner of BusinessRate's Best of 2026 award for Wedding Store in Central Jersey, based on Google reviews.",
  "",
  "Wedding accessories and favors, trays and gift packing, bridal and party jewelry, silver coins and silver gift items, sehra and pagri, fresh flower garlands (haars), fruit and dry-fruit baskets, chocolate trays, wedding invitations and gift items for every occasion.",
  "",
  "Store hours: 11 AM – 8 PM, closed Monday. Call (732) 379-4293, Ajay (917) 400-1782 or Deepti (732) 570-0935.",
].join("\n");

async function main() {
  const business = await db.business.findUniqueOrThrow({ where: { slug: SLUG } });

  const header = await put(`banners/chic-shagun/${HEADER}`, fs.readFileSync(`public/banners/chic-shagun/${HEADER}`), {
    access: "public",
    contentType: "image/png",
    addRandomSuffix: false,
    allowOverwrite: true,
  });

  await db.business.update({
    where: { id: business.id },
    data: {
      description,
      coverUrl: header.url,
      address: "63 Middlesex Ave, Iselin, NJ 08830",
      city: "Iselin",
      state: "NJ",
      phone: "+1 (732) 379-4293",
      publicEmail: "chicshagun@gmail.com",
      instagramUrl: "https://www.instagram.com/chicshagun/",
      facebookUrl: "https://www.facebook.com/ChicShagunLLC/",
      playlistUrl: PLAYLIST,
      // Kept so the videos show before they claim the page and unlock media.
      keptPlaylistUrl: PLAYLIST,
      categorySlug: "events-wedding",
      subcategorySlug: "events-wedding-gift-hampers",
      category: "Gift Hampers",
      status: "APPROVED",
      featured: true,
      featuredUntil: ENDS,
      seoTitle: "Chic Shagun — Wedding & Gift Store in Iselin, NJ | Favors, Trays, Haars",
      seoDescription:
        "One stop wedding and gift store at 63 Middlesex Ave, Iselin NJ: wedding favors, trays, bridal jewelry, silver gifts, flower haars, baskets and invitations. Call (732) 379-4293.",
      specialties: [
        "Wedding accessories & favors",
        "Trays & gift packing",
        "Bridal & party jewelry",
        "Silver coins & gift items",
        "Sehra & pagri",
        "Fresh flower haars",
        "Fruit & dry-fruit baskets",
        "Wedding invitations",
      ],
    },
  });

  const blob = await put(`banners/chic-shagun/${FILE}`, fs.readFileSync(`public/banners/chic-shagun/${FILE}`), {
    access: "public",
    contentType: "image/png",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  const data = { slot: "SIDEBAR" as const, title: TITLE, imageUrl: blob.url, linkUrl: LINK, endsAt: ENDS };
  const existing = await db.banner.findFirst({
    where: { linkUrl: LINK, slot: "SIDEBAR" },
    select: { id: true },
  });
  if (existing) await db.banner.update({ where: { id: existing.id }, data: { ...data, active: true, status: "ACTIVE" } });
  else {
    const last = await db.banner.aggregate({ where: { slot: "SIDEBAR" }, _max: { position: true } });
    await db.banner.create({ data: { ...data, position: (last._max.position ?? 0) + 1 } });
  }
  console.log({ business: LINK, header: header.url, banner: blob.url });
}

main().finally(() => db.$disconnect());
