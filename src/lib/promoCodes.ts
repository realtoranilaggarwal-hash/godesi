import { db } from "@/lib/db";
import { normalizeCouponCode } from "@/lib/coupons";
import { uniqueViolation } from "@/lib/actions";
import { notify } from "@/lib/notifications";
import { coins } from "@/lib/rewards";

export const normalizePromoCode = normalizeCouponCode;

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

  // The ledger row's unique key is claimed first, so parallel requests from
  // one member can take only one use of a limited code.
  const entry = await db.pointsEntry
    .create({
      data: {
        userId,
        points: promo.points,
        reason: "PROMO_CODE",
        note: `Promo code ${promo.code}: ${coins(promo.points)}`,
        uniqueKey: `${userId}:PROMO_CODE`,
      },
    })
    .catch((error: unknown) => {
      if (uniqueViolation(error)) return null;
      throw error;
    });
  if (!entry) return { ok: false, error: "You have already used a promo code." };

  const claimed = await db.promoCode.updateMany({
    where: {
      id: promo.id,
      active: true,
      ...(promo.maxUses != null ? { uses: { lt: promo.maxUses } } : {}),
    },
    data: { uses: { increment: 1 } },
  });
  if (!claimed.count) {
    await db.pointsEntry.delete({ where: { id: entry.id } });
    return { ok: false, error: "That code has just run out." };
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
