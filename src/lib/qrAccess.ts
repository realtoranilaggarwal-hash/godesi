import type { Plan, Role } from "@prisma/client";
import { effectivePlan } from "@/lib/plans";

/** Free business QR codes stay active when the owner visits GoDesi at least once every 7 days. */
export const QR_ACTIVE_WINDOW_DAYS = 7;
const QR_ACTIVE_WINDOW_MS = QR_ACTIVE_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export type QrAccessOwner = {
  plan: Plan;
  planExpiresAt: Date | null;
  role?: Role;
  lastLoginAt?: Date | null;
  createdAt?: Date;
};

export type QrAccessBusiness = {
  featured?: boolean;
  featuredUntil?: Date | null;
  owner?: QrAccessOwner | null;
};

/**
 * Business QR codes are always active for paid/featured/staff cards.
 * Free business cards stay active as long as the owner has logged in to
 * GoDesi within the last 7 days; otherwise the QR pauses until they log in
 * again or upgrade.
 */
export function businessQrActive(
  business: QrAccessBusiness,
  now: Date = new Date(),
): boolean {
  if (
    business.featured &&
    (!business.featuredUntil || business.featuredUntil.getTime() > now.getTime())
  ) {
    return true;
  }

  const owner = business.owner;
  if (!owner) return true;
  if (owner.role === "ADMIN" || owner.role === "MODERATOR") return true;
  if (effectivePlan(owner) !== "FREE") return true;

  const lastSeen = owner.lastLoginAt ?? owner.createdAt;
  if (!lastSeen) return false;
  return now.getTime() - lastSeen.getTime() <= QR_ACTIVE_WINDOW_MS;
}
