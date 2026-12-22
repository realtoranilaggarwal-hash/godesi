import { db } from "@/lib/db";
import { releaseAssignedBalconyReservations } from "@/lib/events";
import { escapeHtml, sendEmail } from "@/lib/email";
import { formatMinor, siteUrl } from "@/lib/format";

const REMINDER_AFTER_MS = 30 * 60 * 1000;
const EXPIRE_AFTER_MS = 2 * 60 * 60 * 1000;
/** Extra 5m buffer past Stripe Checkout's 2h expires_at so no late webhook races a delete. */
const DELETE_GRACE_MS = 5 * 60 * 1000;

/**
 * Runs every 15 minutes from /api/cron/bookings-expire:
 * 1. Sends one reminder email for unpaid Stripe ticket checkouts that have been
 *    pending 30m–2h for an upcoming event.
 * 2. Releases and deletes unpaid Stripe ticket holds older than 2h 5m.
 * Zelle, Venmo, and other offline payment claims are never touched here so
 * organisers can review and approve them manually.
 */
export async function processPendingStripeTickets(now = new Date()) {
  const remindBefore = new Date(now.getTime() - REMINDER_AFTER_MS);
  const remindAfter = new Date(now.getTime() - EXPIRE_AFTER_MS);
  const expireBefore = new Date(
    now.getTime() - EXPIRE_AFTER_MS - DELETE_GRACE_MS,
  );

  // 1. Send one abandoned-checkout reminder per buyer+event (30m–2h old).
  const toRemind = await db.ticket.findMany({
    where: {
      status: "PENDING",
      provider: "stripe",
      remindedAt: null,
      createdAt: { lte: remindBefore, gte: remindAfter },
      event: { startsAt: { gt: now }, status: "APPROVED" },
    },
    select: {
      id: true,
      eventId: true,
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

  const groups = new Map<string, typeof toRemind>();
  for (const row of toRemind) {
    const email = row.buyerEmail.trim().toLowerCase();
    if (!email) continue;
    const key = `${row.eventId}:${email}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  let reminded = 0;
  for (const rows of Array.from(groups.values())) {
    const ids = rows.map((r) => r.id);
    // Atomically claim the reminder slot so overlapping cron runs never double-email.
    const claimed = await db.ticket.updateMany({
      where: { id: { in: ids }, status: "PENDING", remindedAt: null },
      data: { remindedAt: now },
    });
    if (claimed.count === 0) continue;

    const first = rows[0];
    const totalMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);
    const totalQty = rows.reduce((sum, r) => sum + r.quantity, 0);
    const ticketSummary = rows
      .map((r) => `${r.quantity} × ${r.tier?.name ?? "Ticket"}`)
      .join(", ");
    const checkoutUrl = `${siteUrl()}/events/${first.event.slug}#tickets`;

    const html = `
      <p>Hi ${escapeHtml(first.buyerName || "there")},</p>
      <p>You started booking <strong>${escapeHtml(ticketSummary)}</strong> (${totalQty} seat${totalQty === 1 ? "" : "s"}, ${escapeHtml(formatMinor(totalMinor, first.currency))}) for <strong>${escapeHtml(first.event.title)}</strong> on GoDesi, and payment wasn&apos;t completed yet.</p>
      <p>We hold unpaid card checkouts for <strong>2 hours</strong> before releasing the seats automatically.</p>
      <p><a href="${escapeHtml(checkoutUrl)}" style="display:inline-block;padding:10px 18px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Complete your booking →</a></p>
      <p style="font-size:12px;color:#64748b;">If you already paid by Zelle/Venmo or no longer need these tickets, you can ignore this message.</p>
    `;
    const sent = await sendEmail({
      to: first.buyerEmail,
      subject: `Finish your tickets for ${first.event.title}`,
      html,
    });
    if (sent) reminded += 1;
  }

  // 2. Release & delete unpaid Stripe holds older than 2h 5m.
  const expired = await db.ticket.findMany({
    where: {
      status: "PENDING",
      provider: "stripe",
      createdAt: { lt: expireBefore },
    },
    select: { id: true },
    take: 500,
  });

  let expiredCount = 0;
  if (expired.length) {
    const expiredIds = expired.map((r) => r.id);
    await releaseAssignedBalconyReservations(expiredIds);
    const deleted = await db.ticket.deleteMany({
      where: {
        id: { in: expiredIds },
        provider: "stripe",
        status: { in: ["PENDING", "CANCELLED"] },
      },
    });
    expiredCount = deleted.count;
  }

  return {
    pendingStripeReminded: reminded,
    pendingStripeExpired: expiredCount,
  };
}
