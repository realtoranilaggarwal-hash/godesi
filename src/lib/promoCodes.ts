import { db } from "@/lib/db";
import { normalizeCouponCode } from "@/lib/coupons";
import { uniqueViolation } from "@/lib/actions";
import { notify } from "@/lib/notifications";
import { coins } from "@/lib/rewards";

export const normalizePromoCode = normalizeCouponCode;

const RAN_OUT = "promo-code-ran-out";

/** The live promo code matching what a member typed, or null. */
export async function findPromoCode(input: string) {
  const code = normalizePromoCode(input);
  if (!code) return null;
  const promo = await db.promoCode.findUnique({ where: { code } });
  if (!promo || !promo.active) return null;
  if (promo.expiresAt && promo.expiresAt < new Date()) return null;
  if (promo.maxUses != null && promo.uses >= promo.maxUses) return null;
  return promo;
}

/** True once a member has cashed any promo code; each member gets one. */
export async function hasUsedPromoCode(userId: string) {
  const used = await db.pointsEntry.findUnique({
    where: { uniqueKey: `${userId}:PROMO_CODE` },
    select: { id: true },
  });
  return Boolean(used);
}

/**
 * Pays a promo code's GoDesi Coins once per member. Returns the coins paid,
 * or an error members can read.
 */
export async function redeemPromoCode(
  userId: string,
  input: string,
): Promise<{ ok: true; points: number } | { ok: false; error: string }> {
  if (await hasUsedPromoCode(userId))
    return { ok: false, error: "You have already used a promo code." };
  const promo = await findPromoCode(input);
  if (!promo)
    return { ok: false, error: "That code is not valid, used up or expired." };

  // One transaction: the unique ledger row stops parallel requests from one
  // member, and the coins never land without a use being taken.
  try {
    await db.$transaction(async (tx) => {
      await tx.pointsEntry.create({
        data: {
          userId,
          points: promo.points,
          reason: "PROMO_CODE",
          note: `Promo code ${promo.code}: ${coins(promo.points)}`,
          uniqueKey: `${userId}:PROMO_CODE`,
        },
      });
      const claimed = await tx.promoCode.updateMany({
        where: {
          id: promo.id,
          active: true,
          ...(promo.maxUses != null ? { uses: { lt: promo.maxUses } } : {}),
        },
        data: { uses: { increment: 1 } },
      });
      if (!claimed.count) throw new Error(RAN_OUT);
    });
  } catch (error) {
    if (uniqueViolation(error))
      return { ok: false, error: "You have already used a promo code." };
    if (error instanceof Error && error.message === RAN_OUT)
      return { ok: false, error: "That code has just run out." };
    throw error;
  }

  await notify({
    userId,
    title: `+${coins(promo.points)}`,
    body: `Promo code ${promo.code}`,
    href: "/dashboard/rewards",
  });
  return { ok: true, points: promo.points };
}

/** Pays the code typed at signup, once the member's email is verified. */
export async function payPendingPromoCode(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { pendingPromoCode: true },
  });
  if (!user?.pendingPromoCode) return;
  await db.user.update({
    where: { id: userId },
    data: { pendingPromoCode: null },
  });
  await redeemPromoCode(userId, user.pendingPromoCode);
}
