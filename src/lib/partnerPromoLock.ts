import { createHash } from "node:crypto";
import { db } from "@/lib/db";

/** NYE100 price increases by $1 every 60 seconds until it hits regular price ($500 Starter / $2,000 Premium). */
export const PARTNER_PROMO_STEP_MS = 60_000;
export const PARTNER_PROMO_RISE_USD_PER_MIN = 1;
/** Maximum promo window: 500 minutes (Premium's $500 discount rising $1/min to $2,000; Starter reaches $500 at 200 min). */
export const PARTNER_PROMO_MAX_MINUTES = 500;
export const PARTNER_PROMO_WINDOW_MS = PARTNER_PROMO_MAX_MINUTES * PARTNER_PROMO_STEP_MS;

export type PartnerPromoLockStatus =
  | {
      status: "active";
      firstSeenAt: Date;
      expiresAt: Date;
      elapsedMinutes: number;
      remainingMs: number;
    }
  | {
      status: "expired" | "claimed";
      firstSeenAt: Date;
      expiresAt: Date;
      elapsedMinutes: number;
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

/**
 * Computes the live NYE100 price after rising $1/min from `basePromoPriceUsd`
 * until it caps at `regularPriceUsd` (e.g. $300 -> $500 over 200 minutes for Starter,
 * $1,500 -> $2,000 over 500 minutes for Premium).
 */
export function computeRisingPromoPriceUsd(
  basePromoPriceUsd: number,
  regularPriceUsd: number,
  elapsedMinutes: number,
): number {
  const rise = Math.max(0, Math.floor(elapsedMinutes)) * PARTNER_PROMO_RISE_USD_PER_MIN;
  return Math.min(regularPriceUsd, basePromoPriceUsd + rise);
}

export function computeElapsedPromoMinutes(firstSeenAtMs: number, nowMs: number): number {
  return Math.floor(Math.max(0, nowMs - firstSeenAtMs) / PARTNER_PROMO_STEP_MS);
}

/**
 * Starts (on first visit) or inspects the rising $1/min IP promo lock for a
 * visitor's IP address. Once claimed or once all discounts reach regular price,
 * it never becomes active again for that IP.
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
      elapsedMinutes: 0,
      remainingMs: PARTNER_PROMO_WINDOW_MS,
    };
  }

  const elapsedMinutes = computeElapsedPromoMinutes(lock.firstSeenAt.getTime(), now.getTime());
  const computedExpiry = new Date(lock.firstSeenAt.getTime() + PARTNER_PROMO_WINDOW_MS);

  if (lock.claimedAt) {
    return {
      status: "claimed",
      firstSeenAt: lock.firstSeenAt,
      expiresAt: computedExpiry,
      elapsedMinutes,
      remainingMs: 0,
    };
  }

  const remainingMs = computedExpiry.getTime() - now.getTime();
  if (remainingMs <= 0 || elapsedMinutes >= PARTNER_PROMO_MAX_MINUTES) {
    return {
      status: "expired",
      firstSeenAt: lock.firstSeenAt,
      expiresAt: computedExpiry,
      elapsedMinutes,
      remainingMs: 0,
    };
  }

  return {
    status: "active",
    firstSeenAt: lock.firstSeenAt,
    expiresAt: computedExpiry,
    elapsedMinutes,
    remainingMs,
  };
}

/**
 * Validates and consumes the rising-price IP promo lock during checkout submission.
 * Returns the elapsed minutes so checkout charges the exact live +$1/min price,
 * or null if the lock was already claimed or expired for that tier's discount.
 */
export async function claimPartnerPromoLock(
  promoCode: string,
  ip: string,
  maxDiscountMinutes: number,
  now = new Date(),
): Promise<{ ok: true; elapsedMinutes: number } | { ok: false }> {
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
      return { ok: true, elapsedMinutes: 0 };
    } catch {
      return { ok: false };
    }
  }

  if (lock.claimedAt) return { ok: false };
  const elapsedMinutes = computeElapsedPromoMinutes(lock.firstSeenAt.getTime(), now.getTime());
  if (elapsedMinutes >= maxDiscountMinutes) {
    return { ok: false };
  }

  const updated = await db.partnerPromoLock.updateMany({
    where: { id: lock.id, claimedAt: null },
    data: { claimedAt: now },
  });
  return updated.count > 0 ? { ok: true, elapsedMinutes } : { ok: false };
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
