import { createHash } from "node:crypto";
import { db } from "@/lib/db";

/** How long the one-time NYE100 partner deal stays visible per visitor IP. */
export const PARTNER_PROMO_WINDOW_MS = 60_000;
/** Small grace window so a checkout clicked at 00:01 does not fail in flight. */
const CHECKOUT_GRACE_MS = 15_000;

export type PartnerPromoLockStatus =
  | { status: "active"; expiresAt: Date; remainingMs: number }
  | { status: "expired" | "claimed"; expiresAt: Date; remainingMs: 0 };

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
 * Starts (on first visit) or inspects the one-time 60-second promo lock for a
 * visitor's IP address. Once the 60 seconds expire or the offer is claimed, it
 * never becomes active again for that IP.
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
    return { status: "active", expiresAt: fallbackExpiry, remainingMs: PARTNER_PROMO_WINDOW_MS };
  }

  if (lock.claimedAt) {
    return { status: "claimed", expiresAt: lock.expiresAt, remainingMs: 0 };
  }

  const remainingMs = lock.expiresAt.getTime() - now.getTime();
  if (remainingMs <= 0) {
    return { status: "expired", expiresAt: lock.expiresAt, remainingMs: 0 };
  }

  return { status: "active", expiresAt: lock.expiresAt, remainingMs };
}

/**
 * Validates and consumes the one-time promo lock during checkout submission.
 * Returns false if the IP's 1-minute window already expired or was claimed.
 */
export async function claimPartnerPromoLock(
  promoCode: string,
  ip: string,
  now = new Date(),
): Promise<boolean> {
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
      return true;
    } catch {
      return false;
    }
  }

  if (lock.claimedAt) return false;
  if (now.getTime() > lock.expiresAt.getTime() + CHECKOUT_GRACE_MS) {
    return false;
  }

  const updated = await db.partnerPromoLock.updateMany({
    where: { id: lock.id, claimedAt: null },
    data: { claimedAt: now },
  });
  return updated.count > 0;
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
