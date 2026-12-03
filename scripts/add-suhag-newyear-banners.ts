/**
 * Suhag Jewelers "Happy New Year" banners (Virani-style), linked to their GoDesi listing:
 * 728x90 in LEADERBOARD and 320x100 in MOBILE, through Jan 31 2027. Safe to re-run.
 *
 *   DATABASE_URL=... BLOB_READ_WRITE_TOKEN=... npx tsx scripts/add-suhag-newyear-banners.ts
 */
import fs from "node:fs";
import { put } from "@vercel/blob";
import { db } from "@/lib/db";

const LINK = "https://godesi.com/business/suhag-jewelers-iselin";
const TITLE = "Suhag Jewelers — Happy New Year: gold, diamond & bridal jewelry, 1367 Oak Tree Rd, Iselin";
const ENDS = new Date("2027-01-31T05:00:00Z");
const BANNERS = [
  { id: "suhag-ny-728", slot: "LEADERBOARD" as const, position: 10, file: "suhag-newyear-728x90.svg" },
  { id: "suhag-ny-320", slot: "MOBILE" as const, position: 20, file: "suhag-newyear-320x100.svg" },
];

async function main() {
  for (const banner of BANNERS) {
    const blob = await put(`banners/suhag/${banner.file}`, fs.readFileSync(`public/banners/suhag/${banner.file}`), {
      access: "public",
      contentType: "image/svg+xml",
      allowOverwrite: true,
    });
    const data = { slot: banner.slot, position: banner.position, title: TITLE, imageUrl: blob.url, linkUrl: LINK, active: true, status: "ACTIVE" as const, startsAt: new Date(), endsAt: ENDS };
    await db.banner.upsert({ where: { id: banner.id }, create: { id: banner.id, ...data }, update: data });
    console.log(banner.id, banner.slot, banner.position, blob.url);
  }
}

main().finally(() => db.$disconnect());
