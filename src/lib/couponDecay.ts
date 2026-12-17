import crypto from "crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

/** Each percentage-discount coupon decays by 1 percentage point every 60 seconds. */
export const COUPON_DECAY_STEP_MS = 60_000;

export function getClientIpFromHeaders(): string {
  const hdrs = headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = hdrs.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = hdrs.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "unknown";
}

export function hashClientIp(ip: string): string {
  const salt = process.env.SESSION_SECRET || "godesi-coupon-decay-v1";
  return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export type CouponDecayState = {
  initialPct: number;
  currentPct: number;
  firstSeenAtMs: number;
  expiresAtMs: number;
  remainingMs: number;
  nextDropInMs: number;
  expired: boolean;
  claimed: boolean;
};

export function computeDecayedPercent(
  initialPct: number,
  firstSeenAt: Date,
  now = new Date(),
): { currentPct: number; remainingMs: number; nextDropInMs: number; expiresAtMs: number } {
  const clampedInitial = Math.max(0, Math.min(100, Math.floor(initialPct)));
  const firstSeenAtMs = firstSeenAt.getTime();
  const expiresAtMs = firstSeenAtMs + clampedInitial * COUPON_DECAY_STEP_MS;
  const elapsedMs = Math.max(0, now.getTime() - firstSeenAtMs);
  const elapsedMinutes = Math.floor(elapsedMs / COUPON_DECAY_STEP_MS);
  const currentPct = Math.max(0, clampedInitial - elapsedMinutes);
  const remainingMs = Math.max(0, expiresAtMs - now.getTime());
  const nextDropInMs =
    currentPct <= 0 || remainingMs <= 0
      ? 0
      : COUPON_DECAY_STEP_MS - (elapsedMs % COUPON_DECAY_STEP_MS);
  return { currentPct, remainingMs, nextDropInMs, expiresAtMs };
}

/**
 * Starts (or resumes) the 1%-per-minute decay timer for a percentage ticket coupon on this visitor IP.
 * Once the timer hits 0% (or is claimed), the coupon stays permanently expired for this IP.
 */
export async function getOrStartCouponIpLock(params: {
  couponId: string;
  couponCode: string;
  initialPct: number;
  ip?: string;
  now?: Date;
}): Promise<CouponDecayState> {
  const now = params.now ?? new Date();
  const ipHash = hashClientIp(params.ip ?? getClientIpFromHeaders());
  const clampedInitial = Math.max(0, Math.min(100, Math.floor(params.initialPct)));

  let lock = await db.couponIpLock.findUnique({
    where: { couponId_ipHash: { couponId: params.couponId, ipHash } },
  });

  if (!lock) {
    const expiresAt = new Date(now.getTime() + clampedInitial * COUPON_DECAY_STEP_MS);
    try {
      lock = await db.couponIpLock.create({
        data: {
          couponId: params.couponId,
          couponCode: params.couponCode,
          ipHash,
          initialPct: clampedInitial,
          firstSeenAt: now,
          expiresAt,
        },
      });
    } catch {
      lock = await db.couponIpLock.findUnique({
        where: { couponId_ipHash: { couponId: params.couponId, ipHash } },
      });
    }
  }

  if (!lock) {
    const fallback = computeDecayedPercent(clampedInitial, now, now);
    return {
      initialPct: clampedInitial,
      currentPct: fallback.currentPct,
      firstSeenAtMs: now.getTime(),
      expiresAtMs: fallback.expiresAtMs,
      remainingMs: fallback.remainingMs,
      nextDropInMs: fallback.nextDropInMs,
      expired: fallback.currentPct <= 0,
      claimed: false,
    };
  }

  const state = computeDecayedPercent(lock.initialPct, lock.firstSeenAt, now);
  return {
    initialPct: lock.initialPct,
    currentPct: lock.claimedAt ? 0 : state.currentPct,
    firstSeenAtMs: lock.firstSeenAt.getTime(),
    expiresAtMs: state.expiresAtMs,
    remainingMs: lock.claimedAt ? 0 : state.remainingMs,
    nextDropInMs: lock.claimedAt ? 0 : state.nextDropInMs,
    expired: Boolean(lock.claimedAt) || state.currentPct <= 0 || state.remainingMs <= 0,
    claimed: Boolean(lock.claimedAt),
  };
}

export async function markCouponIpLockClaimed(couponId: string, ip?: string): Promise<void> {
  const ipHash = hashClientIp(ip ?? getClientIpFromHeaders());
  await db.couponIpLock
    .updateMany({
      where: { couponId, ipHash, claimedAt: null },
      data: { claimedAt: new Date() },
    })
    .catch(() => {});
}
