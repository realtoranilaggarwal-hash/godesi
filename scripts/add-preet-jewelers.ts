import fs from "node:fs";
import { put } from "@vercel/blob";
import { PrismaClient } from "@prisma/client";

/**
 * Preet Jewelers (Iselin NJ) $100 Premium listing: header photo, card details,
 * featured spot and a 600×500 sidebar banner. Without --paid it is a preview that
 * ends at midnight ET tonight; run with --paid after payment for 1 year.
 * Needs BLOB_READ_WRITE_TOKEN. Re-runnable.
 *
 *   npx tsx scripts/add-preet-jewelers.ts [--paid]
 */
const db = new PrismaClient();

const SLUG = "preet-jewelers-iselin";
const LINK = `https://godesi.com/business/${SLUG}`;
const PAID = process.argv.includes("--paid");
const ENDS = new Date(PAID ? "2027-12-04T05:00:00Z" : "2026-12-04T05:00:00Z");
const TITLE = "Preet Jewelers — GIA Diamonds & 22K Gold, Iselin NJ";
const DIR = "banners/preet-jewelers";
const OUR_BANNER = { slot: "SIDEBAR" as const, imageUrl: { endsWith: `/${DIR}/preet-sidebar.png` } };

const description = [
  "Preet Jewelers — The Name You Trust. Indian gold and diamond jewelry store at 1373 Oak Tree Road, Iselin, New Jersey.",
  "",
  "Specializing in GIA certified diamonds, 22K gold and diamond jewelry: bridal sets, necklaces, bangles, earrings, rings, chains and pendants for every occasion.",
  "",
  "Call (732) 379-4929 or (732) 710-3625. Balbir Singh, President.",
].join("\n");

async function upload(file: string) {
  const blob = await put(`${DIR}/${file}`, fs.readFileSync(`public/${DIR}/${file}`), {
    access: "public",
    contentType: "image/png",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return blob.url;
}

async function main() {
  const business = await db.business.findFirstOrThrow({
    where: { OR: [{ slug: SLUG }, { previousSlugs: { has: SLUG } }] },
    select: { id: true },
  });

  if (PAID) {
    // Keep any edits the owner made after claiming; only extend the term.
    await db.business.update({ where: { id: business.id }, data: { featured: true, featuredUntil: ENDS } });
    const banner = await db.banner.updateMany({ where: OUR_BANNER, data: { endsAt: ENDS, active: true, status: "ACTIVE" } });
    if (banner.count !== 1) throw new Error(`Expected 1 Preet sidebar banner, found ${banner.count}`);
    return console.log({ business: business.id, bannersExtended: banner.count, ends: ENDS.toISOString() });
  }

  const [header, sidebar] = await Promise.all([upload("preet-header.png"), upload("preet-sidebar.png")]);

  await db.business.update({
    where: { id: business.id },
    data: {
      description,
      coverUrl: header,
      address: "1373 Oak Tree Rd, Iselin, NJ 08830",
      city: "Iselin",
      state: "NJ",
      phone: "+1 (732) 379-4929",
      publicEmail: "info@preetjewelers.com",
      websiteUrl: "https://www.preetjewelers.com/",
      instagramUrl: "https://www.instagram.com/preetjewelers/",
      facebookUrl: "https://www.facebook.com/PreetJewelers/",
      status: "APPROVED",
      featured: true,
      featuredUntil: ENDS,
      seoTitle: "Preet Jewelers — GIA Diamonds & 22K Gold Jewelry in Iselin, NJ",
      seoDescription:
        "Indian gold and diamond jewelry at 1373 Oak Tree Rd, Iselin NJ: GIA diamonds, 22K gold, bridal sets, necklaces, bangles and rings. Call (732) 379-4929.",
      specialties: ["GIA certified diamonds", "22K gold jewelry", "Diamond jewelry", "Bridal sets", "Necklaces", "Bangles", "Rings", "Chains & pendants"],
    },
  });

  const data = { slot: "SIDEBAR" as const, title: TITLE, imageUrl: sidebar, linkUrl: LINK, endsAt: ENDS };
  const existing = await db.banner.findFirst({ where: OUR_BANNER, select: { id: true } });
  if (existing) await db.banner.update({ where: { id: existing.id }, data: { ...data, active: true, status: "ACTIVE" } });
  else {
    const last = await db.banner.aggregate({ where: { slot: "SIDEBAR" }, _max: { position: true } });
    await db.banner.create({ data: { ...data, position: (last._max.position ?? 0) + 1 } });
  }
  console.log({ business: LINK, header, sidebar, ends: ENDS.toISOString() });
}

main().finally(() => db.$disconnect());
