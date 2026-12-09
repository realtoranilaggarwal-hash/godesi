"use server";

import { revalidatePath } from "next/cache";
import { publishPointsBanner } from "@/lib/pointsBanner";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { emailEnabled } from "@/lib/email";
import { redeemPromoCode } from "@/lib/promoCodes";
import { coins, rewardFor } from "@/lib/rewards";
import { lockedPromoCoins, wallet } from "@/lib/rewardsQueries";
import { notify } from "@/lib/notifications";
import { type ActionState, fieldError } from "@/lib/actions";

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Applies the reward straight away where we can (membership, featured listing);
 * anything needing artwork or scheduling is left for the team to fulfil.
 */
async function applyReward(key: string, userId: string) {
  if (key === "pro-month") {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true, planExpiresAt: true },
    });
    const from =
      user?.planExpiresAt && user.planExpiresAt > new Date()
        ? user.planExpiresAt.getTime()
        : Date.now();
    await db.user.update({
      where: { id: userId },
      data: {
        plan: user?.plan === "PREMIUM" ? "PREMIUM" : "PRO",
        planExpiresAt: new Date(from + MONTH_MS),
      },
    });
    return true;
  }

  if (key === "featured-listing") {
    const business = await db.business.findUnique({
      where: { ownerId: userId },
    });
    if (!business) return false;
    await db.business.update({
      where: { id: business.id },
      data: { featured: true },
    });
    return true;
  }

  if (key === "banner") return publishPointsBanner(userId);

  return false;
}

export async function redeemPointsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const reward = rewardFor(String(formData.get("reward") ?? ""));
    if (!reward) return { error: "Pick a reward to redeem." };

    const [{ balance: total }, locked] = await Promise.all([
      wallet(user.id),
      lockedPromoCoins(user.id),
    ]);
    const balance = Math.max(0, total - locked);
    if (balance < reward.points) {
      return {
        error:
          locked && total >= reward.points
            ? `Finish your profile to unlock your ${coins(locked)} promo bonus.`
            : `You need ${coins(reward.points - balance)} more for this reward.`,
      };
    }

    if (reward.key === "banner") {
      const page = await db.user.findUnique({
        where: { id: user.id },
        select: { username: true, business: { select: { id: true } } },
      });
      if (!page?.username && !page?.business) {
        return {
          error:
            "Pick a username or create your business card first — the banner links to it.",
        };
      }
    }

    if (reward.key === "featured-listing") {
      const business = await db.business.findUnique({
        where: { ownerId: user.id },
        select: { id: true },
      });
      if (!business) {
        return { error: "Create your business card first, then feature it." };
      }
    }

    const applied = await applyReward(reward.key, user.id);

    await db.$transaction([
      db.pointsEntry.create({
        data: {
          userId: user.id,
          points: -reward.points,
          reason: "REDEMPTION",
          note: reward.label,
        },
      }),
      db.redemption.create({
        data: {
          userId: user.id,
          reward: reward.label,
          points: reward.points,
          status: applied ? "FULFILLED" : "REQUESTED",
        },
      }),
    ]);

    await notify({
      userId: user.id,
      title: `${coins(reward.points)} redeemed`,
      body: applied
        ? `${reward.label} is active now.`
        : `${reward.label} — our team will set this up within 24 hours.`,
      href: "/dashboard/rewards",
    });

    revalidatePath("/dashboard/rewards");
    revalidatePath("/dashboard");
    return {
      success: applied
        ? reward.key === "banner"
          ? "Done — your banner is live in the GoDesi sidebar for a month. We've emailed you a copy."
          : `Done — "${reward.label}" is active on your account.`
        : `Redeemed ${coins(reward.points)} — our team will set up "${reward.label}" within 24 hours.`,
    };
  } catch (error) {
    return fieldError(error);
  }
}

export async function markNotificationsReadAction() {
  const user = await requireUser();
  await db.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/dashboard/notifications");
  revalidatePath("/dashboard");
}

/** Weekly digest on or off, from the member's notifications page. */
export async function setDigestAction(formData: FormData) {
  const user = await requireUser();
  const on = formData.get("on") === "yes";
  await db.user.update({
    where: { id: user.id },
    data: { digestOptOutAt: on ? null : new Date() },
  });
  revalidatePath("/dashboard/notifications");
}

/** Morning panchang + deal email on or off (on by default; off = opted out). */
export async function setMorningEmailAction(formData: FormData) {
  const user = await requireUser();
  const on = formData.get("on") === "yes";
  await db.user.update({
    where: { id: user.id },
    data: {
      morningOptOutAt: on ? null : new Date(),
      morningEmailAt: on ? new Date() : null,
    },
  });
  revalidatePath("/dashboard/notifications");
  revalidatePath("/astrology/panchang");
}

/** A member enters a promo code after joining, e.g. from a GoDesi video. */
export async function redeemPromoCodeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    if (emailEnabled() && !user.emailVerifiedAt)
      return { error: "Verify your email first, then enter the code." };
    const result = await redeemPromoCode(user.id, String(formData.get("code") ?? ""));
    if (!result.ok) return { error: result.error };
    revalidatePath("/dashboard/rewards");
    return {
      success: `+${coins(result.points)}! You can spend them once your profile is complete.`,
    };
  } catch (error) {
    return fieldError(error);
  }
}
