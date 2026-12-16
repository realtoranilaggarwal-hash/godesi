import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SLOTS = [
  { slot: "HEADER", size: "970x90" },
  { slot: "LEADERBOARD", size: "728x90" },
  { slot: "FULLBANNER", size: "468x60" },
  { slot: "MOBILE", size: "320x100" },
  { slot: "SIDEBAR", size: "300x250" },
  { slot: "HALFPAGE", size: "300x600" },
  { slot: "SKYSCRAPER", size: "160x600" },
];

const CAMPAIGNS = [
  {
    prefix: "Suhag Jewelers — NYE 2027 Official Gold Sponsor",
    basePath: "/banners/suhag/suhag",
    linkUrl: "https://suhagjewelers.com/",
  },
  {
    prefix: "Prakash Parmar — Live Bollywood Singer at NYE 2027",
    basePath: "/banners/prakash-parmar/prakash-parmar",
    linkUrl: "https://www.prakashparmar.net/",
  },
];

async function main() {
  const oneYear = new Date(Date.now() + 365 * 86400 * 1000);

  for (const camp of CAMPAIGNS) {
    for (const { slot, size } of SLOTS) {
      const imageUrl = `${camp.basePath}-${size}.png`;
      const title = `${camp.prefix} (${size})`;
      const existing = await prisma.banner.findFirst({
        where: { slot, imageUrl },
        select: { id: true },
      });
      if (existing) {
        await prisma.banner.update({
          where: { id: existing.id },
          data: { title, linkUrl: camp.linkUrl, active: true, status: "ACTIVE", endsAt: oneYear },
        });
      } else {
        await prisma.banner.create({
          data: {
            slot,
            title,
            imageUrl,
            linkUrl: camp.linkUrl,
            active: true,
            status: "ACTIVE",
            startsAt: new Date(),
            endsAt: oneYear,
          },
        });
      }
    }
  }

  // Add Suhag Jewelers as APPROVED EventSponsor on NYE 2027 (sortOrder -10 so it leads)
  const suhagBiz = await prisma.business.findUnique({
    where: { slug: "suhag-jewelers-iselin" },
    select: { id: true },
  });
  const nyeEvent = await prisma.event.findUnique({
    where: { slug: "new-year-eves-party-2027-edison" },
    select: { id: true },
  });
  if (suhagBiz && nyeEvent) {
    const existingSponsor = await prisma.eventSponsor.findFirst({
      where: { eventId: nyeEvent.id, businessId: suhagBiz.id },
      select: { id: true },
    });
    if (existingSponsor) {
      await prisma.eventSponsor.update({
        where: { id: existingSponsor.id },
        data: {
          status: "APPROVED",
          sortOrder: -10,
          offer: "Official Gold Sponsor · 22KT Gold & 18KT Diamond Jewelry",
          photoUrl: "/banners/suhag/suhag-logo.png",
        },
      });
    } else {
      await prisma.eventSponsor.create({
        data: {
          eventId: nyeEvent.id,
          businessId: suhagBiz.id,
          status: "APPROVED",
          sortOrder: -10,
          offer: "Official Gold Sponsor · 22KT Gold & 18KT Diamond Jewelry",
          photoUrl: "/banners/suhag/suhag-logo.png",
        },
      });
    }
  }

  console.log("Seeded GoDesi banners (14 slots) and Suhag Jewelers EventSponsor successfully.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
