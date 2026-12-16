/**
 * Extends the NYE 2027 early-bird ticket window from Dec 15 to Dec 25, 2026 (EST)
 * and moves regular-price tiers to start Dec 26, 2026 (EST) on both:
 *   - godesi.com/nye2027 (new-year-eves-party-2027-edison)
 *   - godesi.com/927     (singles-new-years-eve-party-2027-nj)
 *
 * Run against prod at deploy time:
 *   npx tsx scripts/extend-nye-early-sale-dec25.ts --dry-run
 *   npx tsx scripts/extend-nye-early-sale-dec25.ts
 */
import { PrismaClient } from "@prisma/client";
import { EARLY_EXTENSION_END_ISO } from "../src/lib/ticketTiers";

const prisma = new PrismaClient();
const EVENT_SLUGS = [
  "new-year-eves-party-2027-edison",
  "singles-new-years-eve-party-2027-nj",
];
const DEC_16_EST_MS = Date.parse("2026-12-16T05:00:00.000Z");
const DEC_26_EST = new Date(EARLY_EXTENSION_END_ISO);
const DRY_RUN = process.argv.includes("--dry-run");

const matchesDec16 = (d: Date | null) =>
  Boolean(d && Math.abs(d.getTime() - DEC_16_EST_MS) <= 60_000);

function updateEarlyNote(note: string | null): string | null {
  if (!note) return note;
  if (/^Till Dec 15$/i.test(note.trim())) {
    return "Extended on public demand · +$2/day through Dec 25";
  }
  return note.replace(
    /^Till Dec 15\s*·\s*/i,
    "Extended on public demand (+$2/day) · ",
  );
}

function updateRegularNote(note: string | null): string | null {
  if (!note) return note;
  return note.replace(/From Dec 16/gi, "From Dec 26");
}

async function main() {
  const events = await prisma.event.findMany({
    where: { slug: { in: EVENT_SLUGS } },
    include: { tiers: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } },
  });
  if (events.length !== EVENT_SLUGS.length) {
    throw new Error(`Expected ${EVENT_SLUGS.length} events, found ${events.length}`);
  }

  for (const event of events) {
    console.log(`\n=== ${event.slug} ===`);
    for (const tier of event.tiers) {
      if (tier.kind === "SPONSOR") continue;
      if (matchesDec16(tier.salesEnd) || (tier.salesEnd && Math.abs(tier.salesEnd.getTime() - DEC_26_EST.getTime()) <= 60_000)) {
        const note = updateEarlyNote(tier.note);
        console.log(`[EARLY] ${tier.name} (${tier.id}): salesEnd -> ${DEC_26_EST.toISOString()} | note: ${note}`);
        if (!DRY_RUN) {
          await prisma.ticketTier.update({
            where: { id: tier.id },
            data: { salesEnd: DEC_26_EST, note },
          });
        }
      } else if (matchesDec16(tier.salesStart) || (tier.salesStart && Math.abs(tier.salesStart.getTime() - DEC_26_EST.getTime()) <= 60_000)) {
        const note = updateRegularNote(tier.note);
        console.log(`[REGULAR] ${tier.name} (${tier.id}): salesStart -> ${DEC_26_EST.toISOString()} | note: ${note}`);
        if (!DRY_RUN) {
          await prisma.ticketTier.update({
            where: { id: tier.id },
            data: { salesStart: DEC_26_EST, note },
          });
        }
      }
    }
  }
  console.log(DRY_RUN ? "\nDry run complete." : "\nUpdated all GoDesi NYE 2027 ticket windows.");
}

main().finally(() => prisma.$disconnect());
