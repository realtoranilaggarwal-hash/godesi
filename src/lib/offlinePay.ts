import QRCode from "qrcode";
import { db } from "@/lib/db";
import { confirmTicket, pooledSeatsLeft, seatsLeft, tierSeatsLeft } from "@/lib/events";
import { parseAssignedBalconySeat } from "@/lib/balconySeats";
import { emailEnabled, escapeHtml, sendEmail, shell } from "@/lib/email";
import { formatMinor, siteUrl } from "@/lib/format";

export const OFFLINE_METHODS = ["zelle", "venmo"] as const;
export type OfflineMethod = (typeof OFFLINE_METHODS)[number];

export const offlineMethodLabel = (method: string) =>
  method === "venmo" ? "Venmo" : "Zelle";

export type OfflinePaySettings = {
  zelleTo: string | null;
  venmoHandle: string | null;
  payContacts: string | null;
};

/** Where the buyer sends money for a method, or null when the organiser hasn't set it. */
export function offlinePayTo(event: OfflinePaySettings, method: string) {
  if (method === "zelle") return event.zelleTo?.trim() || null;
  if (method === "venmo") return event.venmoHandle?.trim() || null;
  return null;
}

export function venmoPayUrl(handle: string) {
  return `https://venmo.com/u/${encodeURIComponent(handle.replace(/^@+/, ""))}`;
}

/** Scannable Venmo QR for the event's handle, drawn here so organisers needn't upload one. */
export async function venmoQrDataUrl(handle: string | null) {
  const clean = handle?.trim();
  if (!clean) return null;
  return QRCode.toDataURL(venmoPayUrl(clean), { margin: 1, width: 240 }).catch(() => null);
}

/** Zelle's own QR link format: base64 JSON of the account name and phone/email token. */
export function zellePayUrl(to: string, name: string | null) {
  const trimmed = to.trim();
  const token = trimmed.includes("@") ? trimmed : trimmed.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const data = Buffer.from(
    JSON.stringify({ name: (name ?? "").trim().toUpperCase(), action: "payment", token }),
  ).toString("base64");
  return `https://enroll.zellepay.com/qr-codes?data=${encodeURIComponent(data)}`;
}

/** Zelle only accepts its QR with the account name, so without one buyers get the number alone. */
export async function zelleQrDataUrl(to: string | null, name: string | null) {
  const clean = to?.trim();
  if (!clean || !name?.trim()) return null;
  return QRCode.toDataURL(zellePayUrl(clean, name), { margin: 1, width: 240 }).catch(() => null);
}

export function hasOfflinePay(event: OfflinePaySettings) {
  return Boolean(offlinePayTo(event, "zelle") || offlinePayTo(event, "venmo"));
}

export function isOfflineMethod(value: unknown): value is OfflineMethod {
  return OFFLINE_METHODS.includes(value as OfflineMethod);
}

/** Tells the organiser a buyer says they paid by Zelle/Venmo, and the buyer that approval is pending. */
export async function sendOfflineClaimEmails(payGroup: string) {
  if (!emailEnabled()) return;
  const tickets = await db.ticket.findMany({
    where: { payGroup },
    orderBy: { createdAt: "asc" },
    include: {
      tier: { select: { name: true } },
      event: {
        select: {
          title: true,
          slug: true,
          payContacts: true,
          organizer: { select: { email: true, name: true } },
        },
      },
    },
  });
  const first = tickets[0];
  if (!first) return;
  const method = offlineMethodLabel(first.provider);
  const items = tickets
    .map((t) => `<li>${t.quantity} × ${escapeHtml(t.tier?.name ?? "Ticket")}</li>`)
    .join("");
  const due = tickets.reduce((sum, t) => sum + t.amountMinor, 0);
  const claimed = formatMinor(first.paidClaimMinor ?? 0, first.currency);
  const title = escapeHtml(first.event.title);
  const dashboard = `${siteUrl()}/dashboard/tickets#offline-payments`;

  await sendEmail({
    to: first.event.organizer.email,
    subject: `Approve ${method} payment: ${first.buyerName} says they sent ${claimed}`,
    replyTo: first.buyerEmail,
    html: shell(
      `${escapeHtml(first.buyerName)} paid by ${method}?`,
      `<p style="margin:0 0 12px;color:#334155">${escapeHtml(first.buyerName)} (${escapeHtml(first.buyerEmail)}${first.buyerPhone ? `, ${escapeHtml(first.buyerPhone)}` : ""}) booked <b>${title}</b> and says they sent <b>${claimed}</b> by ${method}. Order total: ${formatMinor(due, first.currency)}.</p>
       <ul style="margin:0 0 12px;padding-left:20px;color:#334155">${items}</ul>
       <p style="margin:0 0 16px;color:#334155">Check your ${method} account. When the money is there, tap <b>Yes, received</b> and their QR tickets are emailed right away.</p>
       <p style="margin:0"><a href="${dashboard}" style="display:inline-block;background:#4f46e5;color:#fff;border-radius:10px;padding:12px 18px;font-weight:700;text-decoration:none">Review the payment</a></p>`,
    ),
  });

  await sendEmail({
    to: first.buyerEmail,
    subject: `We got your ${method} booking for ${first.event.title}`,
    html: shell(
      "Your tickets are waiting for approval",
      `<p style="margin:0 0 12px;color:#334155">Hi ${escapeHtml(first.buyerName)},</p>
       <p style="margin:0 0 12px;color:#334155">Thanks! You told us you sent <b>${claimed}</b> by ${method} for <b>${title}</b>:</p>
       <ul style="margin:0 0 12px;padding-left:20px;color:#334155">${items}</ul>
       <p style="margin:0 0 16px;color:#334155">As soon as the organiser${first.event.payContacts ? ` (${escapeHtml(first.event.payContacts)})` : ""} confirms the money arrived, we email your QR tickets. You can also download them under My tickets.</p>
       <p style="margin:0"><a href="${siteUrl()}/dashboard/tickets" style="display:inline-block;background:#4f46e5;color:#fff;border-radius:10px;padding:12px 18px;font-weight:700;text-decoration:none">My tickets</a></p>`,
    ),
  });
}

/** Pending Zelle/Venmo orders one buyer may have open per event, so claims can't be used to spam email. */
export const MAX_OPEN_OFFLINE_CLAIMS = 3;

/**
 * Organiser said yes: confirm every ticket in the order, which books seats and emails the QR passes.
 * Seats are re-checked first, since card buyers may have taken them while the claim waited.
 */
export async function approveOfflineGroup(payGroup: string) {
  const tickets = await db.ticket.findMany({
    where: { payGroup, status: "PENDING" },
    orderBy: { createdAt: "asc" },
  });
  if (!tickets.length) return { approved: 0 };
  const event = await db.event.findUniqueOrThrow({
    where: { id: tickets[0].eventId },
    select: {
      seatsTotal: true,
      seatsBooked: true,
      sourceId: true,
      tiers: {
        select: { id: true, name: true, kind: true, seatsTotal: true, seatsBooked: true, stockGroup: true },
      },
    },
  });
  const perTier = new Map<string, number>();
  let untiered = 0;
  let pooled = 0;
  for (const ticket of tickets) {
    const tier = event.tiers.find((candidate) => candidate.id === ticket.tierId);
    if (tier && parseAssignedBalconySeat(tier.name)) continue;
    if (tier) perTier.set(tier.id, (perTier.get(tier.id) ?? 0) + ticket.quantity);
    else untiered += ticket.quantity;
    if (tier?.kind !== "SPONSOR") pooled += ticket.quantity;
  }
  const tierShort = Array.from(perTier.entries()).some(([tierId, quantity]) => {
    const tier = event.tiers.find((candidate) => candidate.id === tierId)!;
    return tierSeatsLeft(tier, event.tiers) < quantity;
  });
  const poolLeft = pooledSeatsLeft(event, event.tiers);
  if (
    tierShort ||
    (!event.tiers.length && event.sourceId === null && seatsLeft(event) < untiered) ||
    (poolLeft !== null && poolLeft < pooled)
  ) {
    return { approved: 0, soldOut: true as const };
  }
  for (const ticket of tickets) {
    await confirmTicket({
      ticketId: ticket.id,
      provider: ticket.provider,
      reference: `${ticket.provider}_${ticket.id}`,
      amountMinor: ticket.amountMinor,
      currency: ticket.currency,
    });
  }
  return { approved: tickets.length };
}
