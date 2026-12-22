import { db } from "@/lib/db";
import {
  confirmTicketOrder,
  releaseAssignedBalconyReservations,
} from "@/lib/events";
import { escapeHtml, sendEmail } from "@/lib/email";
import { formatMinor, siteUrl } from "@/lib/format";
import { getStripe } from "@/lib/stripe";

const FIRST_REMINDER_AFTER_MS = 10 * 60 * 1000;
const SECOND_REMINDER_AFTER_MS = 20 * 60 * 1000;
const MIN_GAP_BETWEEN_REMINDERS_MS = 5 * 60 * 1000;
const HOLD_MS = 30 * 60 * 1000;
/** Extra 2m buffer past Stripe Checkout's 31m expires_at so no late webhook races a delete. */
const EXPIRE_AFTER_MS = 33 * 60 * 1000;

function checkoutSessionId(reference: string | null): string | null {
  if (!reference || !reference.startsWith("cs_")) return null;
  return reference.split(":")[0];
}

function orderedSessionTicketIds(
  rows: Array<{ id: string; reference: string | null }>,
  metadataTicketIds?: string,
): string[] {
  if (metadataTicketIds) {
    const parsed = metadataTicketIds
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsed.length) return parsed;
  }
  return [...rows]
    .sort((a, b) => {
      const aSuffix = Number(a.reference?.split(":")[1] ?? "1");
      const bSuffix = Number(b.reference?.split(":")[1] ?? "1");
      return aSuffix - bSuffix;
    })
    .map((r) => r.id);
}

/**
 * Runs every 5 minutes from /api/cron/bookings-expire:
 * 1. Sends up to 2 reminder emails for unpaid Stripe ticket checkouts on
 *    upcoming events — Reminder #1 after 10m and Reminder #2 (final) after 20m —
 *    linking directly to the open Stripe Checkout session when available.
 * 2. After the 30m hold (at 33m, past Stripe's 31m expires_at), verifies Stripe
 *    status: paid sessions are confirmed instead of deleted, open sessions are
 *    expired on Stripe first, and unpaid holds are released and removed.
 * Zelle, Venmo, and other offline payment claims are never touched here so
 * organisers can review and approve them manually.
 */
export async function processPendingStripeTickets(now = new Date()) {
  const firstRemindBefore = new Date(now.getTime() - FIRST_REMINDER_AFTER_MS);
  const holdCutoff = new Date(now.getTime() - HOLD_MS);
  const expireBefore = new Date(now.getTime() - EXPIRE_AFTER_MS);
  const stripe = process.env.STRIPE_SECRET_KEY ? getStripe() : null;

  // 1. Send up to 2 reminders (at ~10m and ~20m) within the 30m hold window.
  const toRemind = await db.ticket.findMany({
    where: {
      status: "PENDING",
      provider: "stripe",
      unpaidReminderCount: { lt: 2 },
      createdAt: { lte: firstRemindBefore, gt: holdCutoff },
      event: { startsAt: { gt: now }, status: "APPROVED" },
    },
    select: {
      id: true,
      eventId: true,
      reference: true,
      createdAt: true,
      unpaidReminderCount: true,
      unpaidRemindedAt: true,
      buyerName: true,
      buyerEmail: true,
      quantity: true,
      amountMinor: true,
      currency: true,
      tier: { select: { name: true } },
      event: { select: { title: true, slug: true } },
    },
    take: 200,
  });

  const remindGroups = new Map<string, typeof toRemind>();
  for (const row of toRemind) {
    const email = row.buyerEmail.trim().toLowerCase();
    if (!email) continue;
    const sessionId = checkoutSessionId(row.reference);
    const key = sessionId ?? `${row.eventId}:${email}`;
    remindGroups.set(key, [...(remindGroups.get(key) ?? []), row]);
  }

  let reminded = 0;
  let confirmedFromStripe = 0;
  for (const rows of Array.from(remindGroups.values())) {
    const first = rows[0];
    const ageMs = now.getTime() - first.createdAt.getTime();
    const sentCount = Math.max(...rows.map((r) => r.unpaidReminderCount));
    const lastRemindedAt = rows.reduce<Date | null>(
      (latest, r) =>
        r.unpaidRemindedAt && (!latest || r.unpaidRemindedAt > latest)
          ? r.unpaidRemindedAt
          : latest,
      null,
    );

    let nextStage: 1 | 2 | null = null;
    if (sentCount === 0 && ageMs >= FIRST_REMINDER_AFTER_MS) {
      nextStage = ageMs >= SECOND_REMINDER_AFTER_MS ? 2 : 1;
    } else if (
      sentCount === 1 &&
      ageMs >= SECOND_REMINDER_AFTER_MS &&
      (!lastRemindedAt ||
        now.getTime() - lastRemindedAt.getTime() >= MIN_GAP_BETWEEN_REMINDERS_MS)
    ) {
      nextStage = 2;
    }
    if (!nextStage) continue;

    const sessionId = checkoutSessionId(first.reference);
    let checkoutUrl = `${siteUrl()}/events/${first.event.slug}#tickets`;
    let sessionExpiresAtMs: number | null = null;

    if (sessionId && stripe) {
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status === "paid") {
          const cardFeeMinor = Number(session.metadata?.cardFeeMinor ?? "0") || 0;
          const totalMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);
          await confirmTicketOrder({
            ticketIds: orderedSessionTicketIds(rows, session.metadata?.ticketIds),
            provider: "stripe",
            reference: session.id,
            amountMinor: Math.max(
              0,
              (session.amount_total ?? totalMinor) - cardFeeMinor,
            ),
            currency: (session.currency ?? first.currency).toUpperCase(),
          });
          confirmedFromStripe += 1;
          continue;
        }
        if (session.status !== "open") {
          continue;
        }
        if (session.url) {
          checkoutUrl = session.url;
        }
        if (session.expires_at) {
          sessionExpiresAtMs = session.expires_at * 1000;
        }
      } catch {
        // Fall back to event ticket link if Stripe lookup fails transiently.
      }
    }

    const ids = rows.map((r) => r.id);
    // Atomically advance the reminder count so overlapping cron runs never double-email.
    const claimed = await db.ticket.updateMany({
      where: {
        id: { in: ids },
        status: "PENDING",
        unpaidReminderCount: { lt: nextStage },
      },
      data: { unpaidReminderCount: nextStage, unpaidRemindedAt: now },
    });
    if (claimed.count === 0) continue;

    const totalMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);
    const totalQty = rows.reduce((sum, r) => sum + r.quantity, 0);
    const ticketSummary = rows
      .map((r) => `${r.quantity} × ${r.tier?.name ?? "Ticket"}`)
      .join(", ");
    const isFinal = nextStage === 2;
    const deadlineMs =
      sessionExpiresAtMs ?? first.createdAt.getTime() + HOLD_MS;
    const minsLeft = Math.max(
      1,
      Math.ceil((deadlineMs - now.getTime()) / 60_000),
    );
    const subject = isFinal
      ? `Final reminder: finish your tickets for ${first.event.title}`
      : `Finish your tickets for ${first.event.title}`;
    const timingLine = isFinal
      ? `This is your final reminder — your unpaid ticket hold expires in about <strong>${minsLeft} minute${minsLeft === 1 ? "" : "s"}</strong>, after which the seats will be released automatically.`
      : "We hold unpaid card checkouts for <strong>30 minutes</strong> before releasing the seats automatically.";

    const html = `
      <p>Hi ${escapeHtml(first.buyerName || "there")},</p>
      <p>You started booking <strong>${escapeHtml(ticketSummary)}</strong> (${totalQty} seat${totalQty === 1 ? "" : "s"}, ${escapeHtml(formatMinor(totalMinor, first.currency))}) for <strong>${escapeHtml(first.event.title)}</strong> on GoDesi, and payment wasn&apos;t completed yet.</p>
      <p>${timingLine}</p>
      <p><a href="${escapeHtml(checkoutUrl)}" style="display:inline-block;padding:10px 18px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Complete your booking →</a></p>
      <p style="font-size:12px;color:#64748b;">If you already paid by Zelle/Venmo or no longer need these tickets, you can ignore this message.</p>
    `;
    const sent = await sendEmail({
      to: first.buyerEmail,
      subject,
      html,
    });
    if (sent) reminded += 1;
  }

  // 2. Verify Stripe status, then release & delete unpaid Stripe holds older than 33m.
  const expired = await db.ticket.findMany({
    where: {
      status: "PENDING",
      provider: "stripe",
      createdAt: { lt: expireBefore },
    },
    select: {
      id: true,
      reference: true,
      amountMinor: true,
      currency: true,
    },
    take: 500,
  });

  const expireGroups = new Map<string, typeof expired>();
  for (const row of expired) {
    const sessionId = checkoutSessionId(row.reference);
    const key = sessionId ?? row.id;
    expireGroups.set(key, [...(expireGroups.get(key) ?? []), row]);
  }

  let expiredCount = 0;
  for (const rows of Array.from(expireGroups.values())) {
    const first = rows[0];
    const sessionId = checkoutSessionId(first.reference);

    if (sessionId) {
      if (!stripe) continue;
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status === "paid") {
          const cardFeeMinor = Number(session.metadata?.cardFeeMinor ?? "0") || 0;
          const totalMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);
          await confirmTicketOrder({
            ticketIds: orderedSessionTicketIds(rows, session.metadata?.ticketIds),
            provider: "stripe",
            reference: session.id,
            amountMinor: Math.max(
              0,
              (session.amount_total ?? totalMinor) - cardFeeMinor,
            ),
            currency: (session.currency ?? first.currency).toUpperCase(),
          });
          confirmedFromStripe += 1;
          continue;
        }
        if (session.status === "open") {
          // Respect longer pre-rollout Stripe Checkout expirations instead of cutting them short.
          if (session.expires_at && session.expires_at * 1000 > now.getTime()) {
            continue;
          }
          await stripe.checkout.sessions.expire(sessionId);
        }
      } catch {
        // Never delete a pending ticket if Stripe status cannot be confirmed.
        continue;
      }
    }

    const ids = rows.map((r) => r.id);
    await releaseAssignedBalconyReservations(ids);
    const deleted = await db.ticket.deleteMany({
      where: {
        id: { in: ids },
        provider: "stripe",
        status: { in: ["PENDING", "CANCELLED"] },
      },
    });
    expiredCount += deleted.count;
  }

  return {
    pendingStripeReminded: reminded,
    pendingStripeConfirmed: confirmedFromStripe,
    pendingStripeExpired: expiredCount,
  };
}
