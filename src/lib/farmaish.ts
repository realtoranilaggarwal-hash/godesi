import crypto from "crypto";
import { db } from "@/lib/db";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { getStripe, stripeEnabled } from "@/lib/stripe";

export const PERFORMER_TYPES = [
  { value: "SINGER", label: "Singer / Vocalist", emoji: "🎤" },
  { value: "DJ", label: "DJ / Remix Artist", emoji: "🎧" },
  { value: "BAND", label: "Live Band / Ghazals", emoji: "🎸" },
  { value: "CLUB", label: "Singing / Karaoke Club", emoji: "🎶" },
] as const;

export const QUICK_TIP_AMOUNTS_USD = [5, 10, 20, 50] as const;

export const FARMAISH_VISITOR_COOKIE = "godesi_farmaish_vid";

function farmaishCookieSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.STRIPE_SECRET_KEY ||
    "godesi-farmaish-cookie-v1"
  );
}

export function signFarmaishVisitorId(id: string): string {
  const sig = crypto
    .createHmac("sha256", farmaishCookieSecret())
    .update(id)
    .digest("hex")
    .slice(0, 32);
  return `${id}.${sig}`;
}

export function verifyFarmaishVisitorCookie(raw: string | undefined): string | null {
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const id = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (!/^[a-f0-9-]{16,64}$/i.test(id) || !/^[a-f0-9]{32}$/i.test(sig)) {
    return null;
  }
  const expected = crypto
    .createHmac("sha256", farmaishCookieSecret())
    .update(id)
    .digest("hex")
    .slice(0, 32);
  try {
    if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return id;
    }
  } catch {
    return null;
  }
  return null;
}

export function performerTypeMeta(type: string) {
  return (
    PERFORMER_TYPES.find((item) => item.value === type) ?? PERFORMER_TYPES[0]
  );
}

export function farmaishSlugBase(input: string) {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "farmaish";
}

export function farmaishFeeCents(amountCents: number, platformFeePct: number) {
  const pct = Math.max(0, Math.min(30, Math.round(platformFeePct)));
  return Math.round((amountCents * pct) / 100);
}

export function formatUsdFromCents(cents: number) {
  const dollars = cents / 100;
  return Number.isInteger(dollars)
    ? `$${dollars.toLocaleString("en-US")}`
    : `$${dollars.toFixed(2)}`;
}

export function canManageFarmaishBoard(
  board: { createdById: string },
  user: Awaited<ReturnType<typeof getCurrentUser>>,
) {
  if (!user) return false;
  return board.createdById === user.id || isStaff(user);
}

/**
 * Idempotently marks a Stripe tip PAID and increments the song request's
 * confirmed tip total so it immediately jumps up in priority.
 */
export async function confirmFarmaishTip({
  tipId,
  stripeSessionId,
  amountCents,
}: {
  tipId: string;
  stripeSessionId: string;
  amountCents?: number;
}) {
  return db.$transaction(async (tx) => {
    const existing = await tx.farmaishTip.findUnique({
      where: { id: tipId },
      select: {
        id: true,
        status: true,
        amountCents: true,
        requestId: true,
      },
    });
    if (!existing || existing.status === "PAID") {
      return existing;
    }

    const paidCents =
      amountCents && amountCents > 0 ? amountCents : existing.amountCents;

    const updated = await tx.farmaishTip.updateMany({
      where: { id: tipId, status: { not: "PAID" } },
      data: {
        status: "PAID",
        amountCents: paidCents,
        stripeSessionId,
      },
    });

    if (updated.count === 1) {
      const req = await tx.farmaishRequest.findUnique({
        where: { id: existing.requestId },
        select: { status: true },
      });
      await tx.farmaishRequest.update({
        where: { id: existing.requestId },
        data: {
          tipCents: { increment: paidCents },
          ...(req?.status === "SKIPPED" ? { status: "QUEUED" } : {}),
        },
      });
    }

    return existing;
  });
}

/**
 * Fallback confirmation when a guest returns from Stripe Checkout before
 * the webhook fires — verifies directly with Stripe first.
 */
export async function confirmFarmaishTipFromSession(sessionId: string) {
  if (!stripeEnabled() || !sessionId.startsWith("cs_")) return false;
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (
      session.payment_status !== "paid" ||
      session.metadata?.kind !== "farmaish-tip" ||
      !session.metadata?.farmaishTipId
    ) {
      return false;
    }
    await confirmFarmaishTip({
      tipId: session.metadata.farmaishTipId,
      stripeSessionId: session.id,
      amountCents: session.amount_total ?? undefined,
    });
    return true;
  } catch {
    return false;
  }
}
