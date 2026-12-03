import fs from "node:fs";
import { put } from "@vercel/blob";
import { PrismaClient } from "@prisma/client";

/**
 * Bangle House (Iselin NJ) Premium listing: header photo, card details,
 * featured spot and a 600×500 sidebar banner. Without --paid it is a preview that
 * ends at midnight ET tonight; run with --paid after payment for 1 year.
 * Needs BLOB_READ_WRITE_TOKEN. Re-runnable.
 *
 *   npx tsx scripts/add-bangle-house.ts [--paid]
 */
const db = new PrismaClient();

const SLUG = "bangle-house-iselin";
const LINK = `https://godesi.com/business/${SLUG}`;
const PAID = process.argv.includes("--paid");
const ENDS = new Date(PAID ? "2027-12-04T05:00:00Z" : "2026-12-04T05:00:00Z");
const TITLE = "Bangle House — Bridal Bangles & Kaliras, Iselin NJ";
const DIR = "banners/bangle-house";
const OUR_BANNER = { slot: "SIDEBAR" as const, imageUrl: { endsWith: `/${DIR}/bangle-sidebar.png` } };

const description = [
  "Bangle House — Wrapped in Gold, Rooted in Heritage. Indian bangle and jewelry store at 1357 Oak Tree Road, Iselin, New Jersey.",
  "",
  "Bridal bangles and chooda, wedding kaliras, couple name bangles, glass bangles, stone-studded and designer bangle sets, plus custom personalized sets for weddings and every occasion.",
  "",
  "Call (848) 260-0438 or email banglehousenj@gmail.com. Ask for Naveed.",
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
    if (banner.count !== 1) throw new Error(`Expected 1 Bangle House sidebar banner, found ${banner.count}`);
    return console.log({ business: business.id, bannersExtended: banner.count, ends: ENDS.toISOString() });
  }

  const [header, sidebar] = await Promise.all([upload("bangle-header.png"), upload("bangle-sidebar.png")]);

  await db.business.update({
    where: { id: business.id },
    data: {
      description,
      coverUrl: header,
      address: "1357 Oak Tree Rd, Iselin, NJ 08830",
      city: "Iselin",
      state: "NJ",
      phone: "+1 (848) 260-0438",
      publicEmail: "banglehousenj@gmail.com",
      websiteUrl: "https://banglehousenj.com/",
      instagramUrl: "https://www.instagram.com/banglehousenj/",
      status: "APPROVED",
      featured: true,
      featuredUntil: ENDS,
      seoTitle: "Bangle House — Bridal Bangles, Kaliras & Custom Bangle Sets in Iselin, NJ",
      seoDescription:
        "Indian bangles at 1357 Oak Tree Rd, Iselin NJ: bridal bangles, wedding kaliras, couple name bangles and designer sets. Call (848) 260-0438.",
      specialties: ["Bridal Bangles", "Wedding Kaliras", "Couple Name Bangles", "Glass Bangles", "Designer Bangle Sets", "Stone-Studded Bangles", "Custom Personalized Sets", "Traditional Indian Jewelry"],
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
