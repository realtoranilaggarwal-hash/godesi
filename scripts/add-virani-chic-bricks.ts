import { readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { put } from "@vercel/blob";

/**
 * Places paid Wall of Fame bricks for two sponsors in the top-most free spots:
 * Virani Jewelers 50 bricks (100x50, paid from his $500 sponsor wall credit) and
 * Chic Shagun 10 bricks (50x20, $100). Re-runnable: an existing booking is kept.
 *
 *   npx tsx scripts/add-virani-chic-bricks.ts
 */

const prisma = new PrismaClient();
const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://godesi.com").replace(/\/$/, "");
const BOARD = 1000;
const FREE_Y = 900;

const BOOKINGS = [
  {
    email: "info@viranijewelers.com",
    slug: "virani-jewelers-iselin",
    title: "Virani Jewelers — Iselin NJ",
    w: 100,
    h: 50,
    image: "public/images/wall/virani-jewelers.jpg",
    reference: "manual:wall:virani-jewelers",
    amountMinor: 0,
    wallCreditMinor: 50_000,
    provider: "wall-credit",
    description:
      "Virani Jewelers on Oak Tree Road in Iselin, NJ: Indian bridal and diamond jewelry, gold sets, bangles and gold bars at today's rate. Check the daily gold price on GoDesi and visit the store.",
  },
  {
    email: "chicshagun@gmail.com",
    slug: "chic-shagun-iselin",
    title: "Chic Shagun — Wedding & Gift Store, Iselin NJ",
    w: 50,
    h: 20,
    image: "public/images/wall/chic-shagun.jpg",
    reference: "manual:wall:chic-shagun",
    amountMinor: 10_000,
    wallCreditMinor: 0,
    provider: "manual",
    description:
      "Chic Shagun, 63 Middlesex Ave, Iselin NJ: one-stop wedding and gift store with wedding accessories, favors, trays and gift packing, bridal and party jewelry, silver gifts, sehra and pagri, fruit baskets and invitations. Call (732) 379-4293.",
  },
];

async function freeSpot(w: number, h: number) {
  const taken = await prisma.wallBlock.findMany({
    where: { status: { in: ["DRAFT", "PENDING", "ACTIVE"] } },
    select: { x: true, y: true, w: true, h: true },
  });
  const overlaps = (x: number, y: number) =>
    taken.some((b) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y);
  for (let y = 0; y + h <= FREE_Y; y += 10)
    for (let x = 0; x + w <= BOARD; x += 10) if (!overlaps(x, y)) return { x, y };
  throw new Error(`No free ${w}x${h} spot left above the free zone`);
}

async function creditLeft(userId: string) {
  const [spent, used] = await Promise.all([
    prisma.adOrder.aggregate({
      _sum: { amountMinor: true },
      where: { userId, status: "PAID", wallBlockId: null, currency: "USD" },
    }),
    prisma.adOrder.aggregate({
      _sum: { wallCreditMinor: true },
      where: { userId, wallBlockId: { not: null }, currency: "USD" },
    }),
  ]);
  return (spent._sum.amountMinor ?? 0) - (used._sum.wallCreditMinor ?? 0);
}

async function imageUrl(file: string, ownerId: string) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return `/${file.replace(/^public\//, "")}`;
  const blob = await put(`banners/${ownerId}/${path.basename(file)}`, await readFile(file), {
    access: "public",
    addRandomSuffix: true,
    contentType: "image/jpeg",
  });
  return blob.url;
}

async function main() {
  for (const b of BOOKINGS) {
    const user = await prisma.user.findFirst({ where: { email: b.email } });
    if (!user) throw new Error(`No account for ${b.email}`);
    const existing = await prisma.adOrder.findUnique({ where: { reference: b.reference }, include: { wallBlock: true } });
    if (existing?.wallBlock) {
      const w = existing.wallBlock;
      console.log(`Already booked: ${w.title} at ${w.x},${w.y} ${w.w}x${w.h}`);
      continue;
    }
    if (b.wallCreditMinor > 0) {
      const credit = await creditLeft(user.id);
      if (credit < b.wallCreditMinor) {
        console.log(`Skipped ${b.title}: only ${credit / 100} USD wall credit left`);
        continue;
      }
    }
    const spot = await freeSpot(b.w, b.h);
    const url = await imageUrl(b.image, user.id);
    const block = await prisma.$transaction(async (tx) => {
      const block = await tx.wallBlock.create({
        data: {
          ...spot,
          w: b.w,
          h: b.h,
          title: b.title,
          imageUrl: url,
          linkUrl: `${SITE}/business/${b.slug}`,
          description: b.description,
          status: "ACTIVE",
          advertiserId: user.id,
        },
      });
      await tx.adOrder.create({
        data: {
          userId: user.id,
          wallBlockId: block.id,
          slot: "WALL",
          amountMinor: b.amountMinor,
          wallCreditMinor: b.wallCreditMinor,
          currency: "USD",
          provider: b.provider,
          reference: b.reference,
          status: "PAID",
        },
      });
      return block;
    });
    console.log(`${b.title}: ${(b.w * b.h) / 100} bricks at ${block.x},${block.y} ${b.w}x${b.h}, image ${url}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
