import { db } from "@/lib/db";
import { awardPoints } from "@/lib/rewardsQueries";

export const FAST_ACTION_BONUS_COINS = 25;
const WINDOW_MS = 24 * 60 * 60 * 1000;

export type FastActionBonusKind = "farmaish" | "elite" | "connect";

const LABELS: Record<FastActionBonusKind, string> = {
  farmaish: "GoDesi Farmaish singer nomination",
  elite: "GoDesi Elite nomination",
  connect: "GoDesi Connect profile",
};

/**
 * Credits +25 bonus GoDesi Coins (idempotently, once per action kind)
 * when a member completes Farmaish, Elite, or Connect within 24 hours of signup.
 */
export async function maybeAward24hBonus(
  userId: string,
  kind: FastActionBonusKind,
): Promise<boolean> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { createdAt: true },
  });
  if (!user) return false;
  if (Date.now() - user.createdAt.getTime() > WINDOW_MS) return false;

  const entry = await awardPoints({
    userId,
    reason: "PROFILE_CREATED",
    key: `fast24h:${kind}`,
    points: FAST_ACTION_BONUS_COINS,
    note: `24-hour bonus: ${LABELS[kind]}`,
    skipReferralBonus: true,
  });
  return Boolean(entry);
}
