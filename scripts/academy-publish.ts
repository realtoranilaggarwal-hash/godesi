/**
 * Publishes the GoDesi Money, Home & Life Academy: creates the next
 * ACADEMY.weeksAhead weeks of sessions for all seven series (idempotent by slug).
 * The academy cron keeps extending them after that.
 *
 *   npx tsx scripts/academy-publish.ts            # dry run
 *   npx tsx scripts/academy-publish.ts --apply
 */
import { PrismaClient } from "@prisma/client";
import { ACADEMY, ACADEMY_SERIES, academyDates, academyEventData } from "../src/lib/academy";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

async function main() {
  for (const series of ACADEMY_SERIES) {
    for (const ymd of academyDates(series, new Date(), ACADEMY.weeksAhead)) {
      const data = academyEventData(series, ymd);
      if (await prisma.event.findUnique({ where: { slug: data.slug }, select: { id: true } })) {
        console.log("exists ", data.slug);
        continue;
      }
      if (apply) await prisma.event.create({ data });
      console.log(apply ? "created" : "would create", data.slug, data.startsAt.toISOString());
    }
  }
}

main().finally(() => prisma.$disconnect());
