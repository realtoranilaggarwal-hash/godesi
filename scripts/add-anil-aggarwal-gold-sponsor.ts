import { db } from "@/lib/db";
import type { BannerSlot } from "@prisma/client";

const BIZ_ID = "cmsa3bepc0001j1cf8isqpbfw";
const SLUG = "broker-anil-aggarwal-iselin";
const LINK = `https://godesi.com/business/${SLUG}`;
const ENDS = new Date("2027-12-30T05:00:00Z");

const FAMILY_EVENT_ID = "cms5061vc00015gall9grl2qo";
const SINGLES_EVENT_ID = "cmw6lr97a0001w4csz66yu1ll";

const BANNERS: {
  id: string;
  slot: BannerSlot;
  title: string;
  imageUrl: string;
}[] = [
  {
    id: "banner_anil_aggarwal_leaderboard",
    slot: "LEADERBOARD",
    title:
      "Anil Aggarwal — Broker Manager, Realtor® · Official NYE 2027 Gold Sponsor (728×90)",
    imageUrl: "/banners/anil-aggarwal/anil-aggarwal-728x90.png",
  },
  {
    id: "banner_anil_aggarwal_sidebar",
    slot: "SIDEBAR",
    title:
      "Anil Aggarwal — Broker Manager, Realtor® · Official NYE 2027 Gold Sponsor (300×250)",
    imageUrl: "/banners/anil-aggarwal/anil-aggarwal-300x250.png",
  },
  {
    id: "banner_anil_aggarwal_mobile",
    slot: "MOBILE",
    title:
      "Anil Aggarwal — Broker Manager, Realtor® · Official NYE 2027 Gold Sponsor (320×100)",
    imageUrl: "/banners/anil-aggarwal/anil-aggarwal-320x100.png",
  },
  {
    id: "banner_anil_aggarwal_skyscraper",
    slot: "SKYSCRAPER",
    title:
      "Anil Aggarwal — Broker Manager, Realtor® · Official NYE 2027 Gold Sponsor (160×600)",
    imageUrl: "/banners/anil-aggarwal/anil-aggarwal-160x600.png",
  },
  {
    id: "banner_anil_aggarwal_halfpage",
    slot: "HALFPAGE",
    title:
      "Anil Aggarwal — Broker Manager, Realtor® · Official NYE 2027 Gold Sponsor (300×600)",
    imageUrl: "/banners/anil-aggarwal/anil-aggarwal-300x600.png",
  },
];

async function main() {
  for (const banner of BANNERS) {
    const existing = await db.banner.findUnique({
      where: { id: banner.id },
      select: { position: true, slot: true },
    });
    let position =
      existing?.slot === banner.slot ? existing.position : undefined;
    if (position === undefined) {
      const agg = await db.banner.aggregate({
        where: { slot: banner.slot },
        _max: { position: true },
      });
      position = (agg._max.position ?? 0) + 1;
    }

    await db.banner.upsert({
      where: { id: banner.id },
      create: {
        id: banner.id,
        slot: banner.slot,
        position,
        title: banner.title,
        imageUrl: banner.imageUrl,
        linkUrl: LINK,
        active: true,
        startsAt: new Date(),
        endsAt: ENDS,
      },
      update: {
        slot: banner.slot,
        position,
        title: banner.title,
        imageUrl: banner.imageUrl,
        linkUrl: LINK,
        active: true,
        endsAt: ENDS,
      },
    });
    console.log(`Upserted ${banner.slot} banner at position ${position}`);
  }

  for (const eventId of [FAMILY_EVENT_ID, SINGLES_EVENT_ID]) {
    const existingSponsor = await db.eventSponsor.findFirst({
      where: { eventId, businessId: BIZ_ID },
      select: { id: true },
    });
    if (existingSponsor) {
      await db.eventSponsor.update({
        where: { id: existingSponsor.id },
        data: { status: "APPROVED", offer: "Official Gold Sponsor" },
      });
      console.log(`Updated EventSponsor ${existingSponsor.id} -> Official Gold Sponsor`);
    } else {
      const created = await db.eventSponsor.create({
        data: {
          eventId,
          businessId: BIZ_ID,
          status: "APPROVED",
          offer: "Official Gold Sponsor",
        },
      });
      console.log(`Created EventSponsor ${created.id} for event ${eventId}`);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
