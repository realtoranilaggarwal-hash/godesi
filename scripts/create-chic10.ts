/**
 * Creates or updates the CHIC10 sitewide 10% off ticket coupon on GoDesi.
 *
 *   DATABASE_URL=... npx tsx scripts/create-chic10.ts
 */
import { Prisma, PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const CODE = "CHIC10";

async function main() {
  const coupon = await db.coupon.upsert({
    where: { code: CODE },
    update: {
      scope: "TICKETS",
      discountKind: "PERCENT",
      amount: 10,
      currency: null,
      active: true,
      createdById: null,
      eventId: null,
      tierLimits: Prisma.JsonNull,
      maxRedemptions: null,
      expiresAt: null,
    },
    create: {
      code: CODE,
      scope: "TICKETS",
      discountKind: "PERCENT",
      amount: 10,
      currency: null,
      active: true,
      eventId: null,
      maxRedemptions: null,
      expiresAt: null,
    },
  });

  console.log(
    `Upserted ${coupon.code}: ${coupon.amount}% off all event tickets (scope=${coupon.scope}, active=${coupon.active}, eventId=${coupon.eventId}).`,
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
