/**
 * One-off script: disable every ticket coupon for NYE 2027 except REALTORANIL.
 * Leaves other events' coupons, site-wide coupons, and PromoCode rows untouched.
 *
 *   DATABASE_URL=... npx tsx scripts/disable-nye-coupons.ts
 */
import { PrismaClient } from "@prisma/client";

const EVENT_SLUG = "new-year-eves-party-2027-edison";
const KEEP_CODE = "REALTORANIL";
const db = new PrismaClient();

async function main() {
  const event = await db.event.findUnique({
    where: { slug: EVENT_SLUG },
    select: { id: true, slug: true, title: true },
  });
  if (!event) throw new Error(`No event with slug ${EVENT_SLUG}`);

  const toDeactivate = await db.coupon.findMany({
    where: { eventId: event.id, code: { not: KEEP_CODE }, active: true },
    orderBy: { code: "asc" },
    select: { code: true, discountKind: true, amount: true, currency: true, timesRedeemed: true },
  });

  const result = await db.coupon.updateMany({
    where: { eventId: event.id, code: { not: KEEP_CODE } },
    data: { active: false },
  });

  console.log(`Event: ${event.title} (${event.slug}, id=${event.id})`);
  if (toDeactivate.length === 0) {
    console.log(`No active coupons to deactivate (updateMany matched ${result.count} non-${KEEP_CODE} row(s)).`);
  } else {
    console.log(`Deactivated ${toDeactivate.length} active coupon(s):`);
    for (const c of toDeactivate) {
      const value = c.discountKind === "PERCENT" ? `${c.amount}%` : `${c.currency ?? "USD"} ${c.amount}`;
      console.log(`  - ${c.code} | discountKind=${c.discountKind} | amount=${value} | timesRedeemed=${c.timesRedeemed}`);
    }
  }

  const kept = await db.coupon.findFirst({
    where: { eventId: event.id, code: KEEP_CODE },
    select: { code: true, discountKind: true, amount: true, currency: true, timesRedeemed: true, active: true },
  });
  if (!kept) {
    console.log(`WARNING: ${KEEP_CODE} does not exist for event ${event.slug}.`);
  } else {
    const value = kept.discountKind === "PERCENT" ? `${kept.amount}%` : `${kept.currency ?? "USD"} ${kept.amount}`;
    console.log(`Kept ${kept.code}: active=${kept.active}, discountKind=${kept.discountKind}, amount=${value}, timesRedeemed=${kept.timesRedeemed}`);
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
