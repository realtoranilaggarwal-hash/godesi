import { createHash } from "node:crypto";
import { db } from "@/lib/db";

/** Partner promo discount drops 1% of regular price every hour ($5/hr Starter, $20/hr Premium) and expires after 24 hours. */
export const PARTNER_PROMO_STEP_MS = 60 * 60 * 1000;
export const PARTNER_PROMO_RISE_PCT_PER_HOUR = 1;
export const PARTNER_PROMO_WINDOW_HOURS = 24;
export const PARTNER_PROMO_WINDOW_MS = PARTNER_PROMO_WINDOW_HOURS * PARTNER_PROMO_STEP_MS;

export type PartnerPromoLockStatus =
  | {
      status: "active";
      firstSeenAt: Date;
      expiresAt: Date;
      elapsedHours: number;
      remainingMs: number;
    }
  | {
      status: "expired" | "claimed";
      firstSeenAt: Date;
      expiresAt: Date;
      elapsedHours: number;
      remainingMs: 0;
    };

export function extractClientIp(hdrs: Headers): string {
  const forwarded = hdrs.get("x-forwarded-for") ?? "";
  const first = forwarded.split(",")[0]?.trim();
  if (first) return first;
  const realIp = hdrs.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export function hashPromoIp(ip: string): string {
  return createHash("sha256")
    .update(`partner-promo:${ip.trim().toLowerCase()}`)
    .digest("hex");
}

export function hourlyPromoRiseUsd(regularPriceUsd: number): number {
  return Math.max(1, Math.round((regularPriceUsd * PARTNER_PROMO_RISE_PCT_PER_HOUR) / 100));
}

/**
 * Computes the live partner promo price after rising 1% of regular price per hour
 * ($5/hr on $500 Starter, $20/hr on $2,000 Premium) until the 24-hour window expires.
 */
export function computeRisingPromoPriceUsd(
  basePromoPriceUsd: number,
  regularPriceUsd: number,
  elapsedHours: number,
): number {
  const hours = Math.max(0, Math.floor(elapsedHours));
  if (hours >= PARTNER_PROMO_WINDOW_HOURS) return regularPriceUsd;
  const rise = hours * hourlyPromoRiseUsd(regularPriceUsd);
  return Math.min(regularPriceUsd, basePromoPriceUsd + rise);
}

export function computeElapsedPromoHours(firstSeenAtMs: number, nowMs: number): number {
  return Math.floor(Math.max(0, nowMs - firstSeenAtMs) / PARTNER_PROMO_STEP_MS);
}

/**
 * Starts (on first visit) or inspects the 24-hour IP promo lock for a
 * visitor's IP address. Once claimed or after 24 hours, it never becomes
 * active again for that IP.
 */
export async function getOrStartPartnerPromoLock(
  promoCode: string,
  ip: string,
  now = new Date(),
): Promise<PartnerPromoLockStatus> {
  const code = promoCode.trim().toUpperCase();
  const ipHash = hashPromoIp(ip);

  let lock = await db.partnerPromoLock.findUnique({
    where: { promoCode_ipHash: { promoCode: code, ipHash } },
  });

  if (!lock) {
    const expiresAt = new Date(now.getTime() + PARTNER_PROMO_WINDOW_MS);
    try {
      lock = await db.partnerPromoLock.create({
        data: {
          promoCode: code,
          ipHash,
          firstSeenAt: now,
          expiresAt,
        },
      });
    } catch {
      lock = await db.partnerPromoLock.findUnique({
        where: { promoCode_ipHash: { promoCode: code, ipHash } },
      });
    }
  }

  if (!lock) {
    const fallbackExpiry = new Date(now.getTime() + PARTNER_PROMO_WINDOW_MS);
    return {
      status: "active",
      firstSeenAt: now,
      expiresAt: fallbackExpiry,
      elapsedHours: 0,
      remainingMs: PARTNER_PROMO_WINDOW_MS,
    };
  }

  const elapsedHours = computeElapsedPromoHours(lock.firstSeenAt.getTime(), now.getTime());
  const computedExpiry = new Date(lock.firstSeenAt.getTime() + PARTNER_PROMO_WINDOW_MS);

  if (lock.claimedAt) {
    return {
      status: "claimed",
      firstSeenAt: lock.firstSeenAt,
      expiresAt: computedExpiry,
      elapsedHours,
      remainingMs: 0,
    };
  }

  const remainingMs = computedExpiry.getTime() - now.getTime();
  if (remainingMs <= 0 || elapsedHours >= PARTNER_PROMO_WINDOW_HOURS) {
    return {
      status: "expired",
      firstSeenAt: lock.firstSeenAt,
      expiresAt: computedExpiry,
      elapsedHours,
      remainingMs: 0,
    };
  }

  return {
    status: "active",
    firstSeenAt: lock.firstSeenAt,
    expiresAt: computedExpiry,
    elapsedHours,
    remainingMs,
  };
}

/**
 * Validates and consumes the 24-hour IP promo lock during checkout submission.
 * Returns the elapsed hours so checkout charges the exact live +1%/hr price,
 * or ok: false if the lock was already claimed or expired.
 */
export async function claimPartnerPromoLock(
  promoCode: string,
  ip: string,
  now = new Date(),
): Promise<{ ok: true; elapsedHours: number } | { ok: false }> {
  const code = promoCode.trim().toUpperCase();
  const ipHash = hashPromoIp(ip);

  const lock = await db.partnerPromoLock.findUnique({
    where: { promoCode_ipHash: { promoCode: code, ipHash } },
  });

  if (!lock) {
    try {
      await db.partnerPromoLock.create({
        data: {
          promoCode: code,
          ipHash,
          firstSeenAt: now,
          expiresAt: new Date(now.getTime() + PARTNER_PROMO_WINDOW_MS),
          claimedAt: now,
        },
      });
      return { ok: true, elapsedHours: 0 };
    } catch {
      return { ok: false };
    }
  }

  if (lock.claimedAt) return { ok: false };
  const elapsedHours = computeElapsedPromoHours(lock.firstSeenAt.getTime(), now.getTime());
  if (elapsedHours >= PARTNER_PROMO_WINDOW_HOURS) {
    return { ok: false };
  }

  const updated = await db.partnerPromoLock.updateMany({
    where: { id: lock.id, claimedAt: null },
    data: { claimedAt: now },
  });
  return updated.count > 0 ? { ok: true, elapsedHours } : { ok: false };
}

/** Releases a claimed promo lock if Stripe checkout session creation fails. */
export async function releasePartnerPromoLock(
  promoCode: string,
  ip: string,
): Promise<void> {
  const code = promoCode.trim().toUpperCase();
  const ipHash = hashPromoIp(ip);
  await db.partnerPromoLock
    .updateMany({
      where: { promoCode: code, ipHash },
      data: { claimedAt: null },
    })
    .catch(() => {});
}
