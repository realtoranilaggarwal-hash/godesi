import { db } from "../src/lib/db";

const BIZ_ID = "cmvlxmek60047ngheyr17s7co";
const FAMILY_EVENT_ID = "cms5061vc00015gall9grl2qo";
const SINGLES_EVENT_ID = "cmw6lr97a0001w4csz66yu1ll";

async function main() {
  const updates = [
    {
      eventId: FAMILY_EVENT_ID,
      offer:
        "Official Bronze Sponsor · Free silver coin for every New Year's Eve party family — claim in store",
    },
    {
      eventId: SINGLES_EVENT_ID,
      offer: "Official Bronze Sponsor",
    },
  ];

  for (const { eventId, offer } of updates) {
    const existing = await db.eventSponsor.findFirst({
      where: { eventId, businessId: BIZ_ID },
    });
    if (existing) {
      await db.eventSponsor.update({
        where: { id: existing.id },
        data: { status: "APPROVED", offer },
      });
      console.log(`Updated EventSponsor ${existing.id} (${eventId}) -> ${offer}`);
    } else {
      const created = await db.eventSponsor.create({
        data: {
          eventId,
          businessId: BIZ_ID,
          status: "APPROVED",
          offer,
        },
      });
      console.log(`Created EventSponsor ${created.id} (${eventId}) -> ${offer}`);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
