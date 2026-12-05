import { PrismaClient } from "@prisma/client";

/**
 * "Listen to desi radio live" house 320x100 banner in the MOBILE slot, so it
 * rotates on GoDesi's banner stacks and on the sister sites via
 * /api/banners/network. Re-runnable.
 *
 *   npx tsx scripts/add-radio-house-banner.ts
 */
const db = new PrismaClient();
const BANNER = {
  slot: "MOBILE" as const,
  imageUrl: "/banners/radio-live-320x100.png",
  title: "Desi radio, live 24/7 on GoDesi — keeps playing while you browse",
  linkUrl: "https://godesi.com/live-radio",
};

async function main() {
  const existing = await db.banner.findFirst({
    where: { imageUrl: BANNER.imageUrl },
    select: { id: true },
  });
  if (existing) {
    await db.banner.update({
      where: { id: existing.id },
      data: { ...BANNER, active: true, status: "ACTIVE" },
    });
    console.log("updated", BANNER.imageUrl);
    return;
  }
  const last = await db.banner.aggregate({
    where: { slot: "MOBILE" },
    _max: { position: true },
  });
  await db.banner.create({
    data: { ...BANNER, position: (last._max.position ?? 0) + 1 },
  });
  console.log("added", BANNER.imageUrl);
}

main().finally(() => db.$disconnect());
