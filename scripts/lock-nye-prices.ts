/**
 * Keeps NYE 2027 Early flyer prices locked without increasing on Dec 20 on both:
 *   - godesi.com/nye2027 (new-year-eves-party-2027-edison)
 *   - godesi.com/927     (singles-new-years-eve-party-2027-nj)
 *
 * Clears salesEnd on active Early tiers so they stay open without a Dec 20 price jump,
 * and pushes/hides future Dec 20 higher-priced tiers by setting salesStart/salesEnd in the past.
 *
 * Run against prod at deploy time:
 *   npx tsx scripts/lock-nye-prices.ts --dry-run
 *   npx tsx scripts/lock-nye-prices.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const EVENT_SLUGS = [
  "new-year-eves-party-2027-edison",
  "singles-new-years-eve-party-2027-nj",
];
const EARLY_END_MIN_MS = Date.parse("2026-12-15T00:00:00.000Z");
const REGULAR_START_CUTOFF_MS = Date.parse("2026-12-16T00:00:00.000Z");
const DRY_RUN = process.argv.includes("--dry-run");

async function main() {
  const events = await prisma.event.findMany({
    where: { slug: { in: EVENT_SLUGS } },
    include: { tiers: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } },
  });
  if (events.length !== EVENT_SLUGS.length) {
    throw new Error(`Expected ${EVENT_SLUGS.length} events, found ${events.length}`);
  }

  const now = Date.now();
  for (const event of events) {
    console.log(`\n=== ${event.slug} ===`);
    for (const tier of event.tiers) {
      if (tier.kind === "SPONSOR") continue;
      // Regular-priced tiers scheduled to start from Dec 16 / Dec 20 -> prevent price increase by closing window
      if (tier.salesStart && tier.salesStart.getTime() >= REGULAR_START_CUTOFF_MS) {
        const closedEnd = new Date(Math.min(now, REGULAR_START_CUTOFF_MS) - 60_000);
        if (!tier.salesEnd || tier.salesEnd.getTime() > closedEnd.getTime()) {
          console.log(`[SKIP FUTURE PRICE JUMP] ${tier.name} ($${tier.price}): closing window so price does not increase`);
          if (!DRY_RUN) {
            await prisma.ticketTier.update({
              where: { id: tier.id },
              data: { salesEnd: closedEnd },
            });
          }
        }
        continue;
      }

      // Early tiers scheduled to end on/after Dec 15 (skip retired tiers closed earlier) -> clear salesEnd so price stays held
      if (tier.salesEnd && tier.salesEnd.getTime() >= EARLY_END_MIN_MS) {
        console.log(`[HOLD PRICE] ${tier.name} ($${tier.price}): salesEnd ${tier.salesEnd.toISOString()} -> null`);
        if (!DRY_RUN) {
          await prisma.ticketTier.update({
            where: { id: tier.id },
            data: { salesEnd: null },
          });
        }
      }
    }
  }
  console.log(DRY_RUN ? "\nDry run complete." : "\nGoDesi NYE 2027 prices locked (no automatic price increase).");
}

main().finally(() => prisma.$disconnect());
