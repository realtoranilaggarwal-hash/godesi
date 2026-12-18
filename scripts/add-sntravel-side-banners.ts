import { PrismaClient, type BannerSlot } from "@prisma/client";

const db = new PrismaClient();

const LINK_URL = "https://godesi.com/business/sn-travels-tours-iselin";
const TITLE_PREFIX = "SN Travels & Tours — Flights, Cruises, Visa, OCI & Passport (Iselin NJ & Jackson Heights NY)";

const SIDE_BANNERS: Array<{ slot: BannerSlot; size: string }> = [
  { slot: "SKYSCRAPER", size: "160x600" },
  { slot: "HALFPAGE", size: "300x600" },
  { slot: "SIDEBAR", size: "300x250" },
  { slot: "MOBILE", size: "320x100" },
];

async function main() {
  const sharad = await db.user.findUnique({
    where: { username: "sharad-agarwal" },
    select: { id: true },
  });

  for (const { slot, size } of SIDE_BANNERS) {
    const imageUrl = `/banners/sntravel/sntravel-${size}.png`;
    const title = `${TITLE_PREFIX} (${size})`;
    const existing = await db.banner.findFirst({
      where: { slot, imageUrl },
      select: { id: true },
    });
    if (existing) {
      await db.banner.update({
        where: { id: existing.id },
        data: {
          title,
          linkUrl: LINK_URL,
          active: true,
          status: "ACTIVE",
          endsAt: null,
          ...(sharad ? { advertiserId: sharad.id } : {}),
        },
      });
    } else {
      await db.banner.create({
        data: {
          slot,
          title,
          imageUrl,
          linkUrl: LINK_URL,
          active: true,
          status: "ACTIVE",
          startsAt: new Date(),
          endsAt: null,
          ...(sharad ? { advertiserId: sharad.id } : {}),
        },
      });
    }
  }

  console.log("Seeded 4 SN Travels & Tours side banners (SKYSCRAPER, HALFPAGE, SIDEBAR, MOBILE).");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
