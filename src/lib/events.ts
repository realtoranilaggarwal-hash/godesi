import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { parseAssignedBalconySeat } from "@/lib/balconySeats";
import { isSponsorTier } from "@/lib/ticketTiers";
import { slugify } from "@/lib/slug";
import { emailEnabled, sendEmail, ticketEmail } from "@/lib/email";
import { recordCouponUse } from "@/lib/coupons";
import { NYE_2027_EVENT_SLUG } from "@/lib/nyeSponsorLevels";
import { LEGACY_EVENT_ZONE } from "@/lib/time";

export async function uniqueEventSlug(title: string, city: string) {
  const base = slugify([title, city].filter(Boolean).join(" ")) || "event";
  let candidate = base;
  let counter = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await db.event.findUnique({ where: { slug: candidate } })) {
    counter += 1;
    candidate = `${base}-${counter}`;
  }
  return candidate;
}

/** Human-typable ticket code, e.g. GD-4F7K-9QX2. */
export function ticketCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const raw = randomBytes(8);
  const chars = Array.from(raw, (byte) => alphabet[byte % alphabet.length]);
  return `GD-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}`;
}

export function seatsLeft(event: { seatsTotal: number; seatsBooked: number }) {
  return Math.max(0, event.seatsTotal - event.seatsBooked);
}

/** Seats left in a tier; tiers sharing a stockGroup also count each other's sales. */
export function tierSeatsLeft<T extends { id: string; seatsTotal: number; seatsBooked: number; stockGroup?: string | null }>(
  tier: T,
  tiers: T[],
) {
  if (!tier.stockGroup) return seatsLeft(tier);
  const booked = tiers
    .filter((other) => other.stockGroup === tier.stockGroup)
    .reduce((sum, other) => sum + other.seatsBooked, 0);
  return Math.max(0, tier.seatsTotal - booked);
}

/** Event tag that hides "N seats left" counts from buyers (sold-out states still show). */
export const HIDE_SEATS_LEFT_TAG = "hide-seats-left";

export function hidesSeatsLeft(event: { tags?: string[] | null }) {
  return Boolean(event.tags?.includes(HIDE_SEATS_LEFT_TAG));
}

/**
 * Ticket types normally cap themselves. When an event's seatsTotal is set below the
 * sum of its ticket types (one seat pool sold at rising prices by date), the event
 * total caps them all together; returns the seats left in that pool, or null.
 */
export function pooledSeatsLeft(
  event: { seatsTotal: number; seatsBooked: number },
  tiers: { kind: string; seatsTotal: number }[],
) {
  const tierSeats = tiers
    .filter((tier) => !isSponsorTier(tier))
    .reduce((sum, tier) => sum + tier.seatsTotal, 0);
  return tierSeats > event.seatsTotal ? seatsLeft(event) : null;
}

export function isPast(event: { startsAt: Date }) {
  return event.startsAt.getTime() < Date.now();
}

/** Over for good: past its end time, or its start when no end is set. */
export function hasEnded(event: { startsAt: Date; endsAt?: Date | null }) {
  // Cached rows can carry endsAt as an ISO string, so normalise it.
  return new Date(event.endsAt ?? event.startsAt).getTime() < Date.now();
}

/**
 * "EST", "IST" — the zone's own abbreviation. No single locale knows them all:
 * en-US names the American zones and calls Kolkata "GMT+5:30", en-IN the other
 * way round, so each is tried until one gives a name rather than an offset.
 */
function zoneLabel(value: Date, timeZone: string) {
  for (const locale of ["en-US", "en-IN", "en-GB"]) {
    const label = new Intl.DateTimeFormat(locale, {
      timeZone,
      timeZoneName: "short",
    })
      .formatToParts(value)
      .find((part) => part.type === "timeZoneName")?.value;
    if (label && !label.startsWith("GMT") && !label.startsWith("UTC")) {
      return label;
    }
  }
  return new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "short" })
    .formatToParts(value)
    .find((part) => part.type === "timeZoneName")?.value ?? "";
}

/**
 * An event's time is always shown in the town's own zone, with the zone named,
 * so "8:00 pm EST" means the same thing to a reader in Edison and in Delhi.
 */
export function formatEventDate(value: Date, zone?: string | null) {
  const timeZone = zone || LEGACY_EVENT_ZONE;
  const stamp = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(value);
  return `${stamp} ${zoneLabel(value, timeZone)}`;
}

/**
 * The end of an event: just the time when it finishes the same day, the full
 * date when it runs over into another one. Null when the calendar it came from
 * gave the same minute for both, which reads as "4:00 am – 4:00 am".
 */
export function formatEventEnd(
  startsAt: Date,
  endsAt: Date,
  zone?: string | null,
) {
  if (endsAt.getTime() - startsAt.getTime() < 60_000) return null;
  const timeZone = zone || LEGACY_EVENT_ZONE;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone });
  if (day.format(startsAt) !== day.format(endsAt)) {
    return formatEventDate(endsAt, timeZone);
  }
  const clock = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(endsAt);
  return `${clock} ${zoneLabel(endsAt, timeZone)}`;
}

/**
 * Confirms a ticket and takes the seats in one transaction. Idempotent on the
 * payment reference, so a Stripe webhook and the success page can both call it.
 */
export async function confirmTicket({
  ticketId,
  provider,
  reference,
  amountMinor,
  currency,
  skipSalesAlert = false,
}: {
  ticketId: string;
  provider: string;
  reference: string;
  /** In the currency's minor unit (paise, cents). */
  amountMinor: number;
  currency: string;
  skipSalesAlert?: boolean;
}) {
  const existing = await db.ticket.findUnique({ where: { reference } });
  if (existing?.status === "CONFIRMED") {
    return { alreadyProcessed: true as const, ticket: existing };
  }

  const { ticket, justConfirmed } = await db.$transaction(async (tx) => {
    const current = await tx.ticket.findUnique({ where: { id: ticketId } });
    if (!current) throw new Error("Ticket not found");
    if (current.status === "CONFIRMED") return { ticket: current, justConfirmed: false };

    /**
     * Claim the pending ticket first: concurrent callers (webhook + success page) see
     * 0 updated rows and skip the seat increment, so seats are never counted twice.
     */
    const claimed = await tx.ticket.updateMany({
      where: { id: current.id, status: "PENDING" },
      data: { status: "CONFIRMED", provider, reference, amountMinor, currency },
    });
    if (claimed.count === 0) {
      return {
        ticket: await tx.ticket.findUniqueOrThrow({ where: { id: current.id } }),
        justConfirmed: false,
      };
    }

    const tier = current.tierId
      ? await tx.ticketTier.findUnique({
          where: { id: current.tierId },
          select: { kind: true, name: true },
        })
      : null;
    const inventoryReserved = Boolean(tier && parseAssignedBalconySeat(tier.name));
    /** Sponsor packages count against their own slots, not the event's seats. */
    if (!isSponsorTier(tier) && !inventoryReserved) {
      await tx.event.update({
        where: { id: current.eventId },
        data: { seatsBooked: { increment: current.quantity } },
      });
    }

    if (current.tierId && !inventoryReserved) {
      await tx.ticketTier.update({
        where: { id: current.tierId },
        data: { seatsBooked: { increment: current.quantity } },
      });
    }

    return {
      ticket: await tx.ticket.findUniqueOrThrow({ where: { id: current.id } }),
      justConfirmed: true,
    };
  });

  if (!justConfirmed) {
    return { alreadyProcessed: true as const, ticket };
  }

  if (ticket.couponId && ticket.discountMinor > 0 && ticket.userId) {
    await recordCouponUse({
      couponId: ticket.couponId,
      userId: ticket.userId,
      amountMinor: ticket.discountMinor,
      currency: ticket.currency,
      reference: `ticket_${ticket.id}`,
    });
  }

  await issueSponsorBannerCodes(ticket.id);
  await linkSponsorBusiness(ticket.id);
  await sendTicketConfirmation(ticket.id);
  if (!skipSalesAlert) {
    await sendSalesListAlert([ticket.id]);
  }
  return { alreadyProcessed: false as const, ticket };
}

/** Releases exact balcony seats when their checkout expires or is rejected unpaid. */
export async function releaseAssignedBalconyReservations(ticketIds: string[]) {
  if (!ticketIds.length) return;
  await db.$transaction(async (tx) => {
    const tickets = await tx.ticket.findMany({
      where: { id: { in: ticketIds }, status: "PENDING" },
      include: { tier: { select: { id: true, name: true } } },
    });
    const assigned = tickets.filter(
      (ticket) => ticket.tier && parseAssignedBalconySeat(ticket.tier.name),
    );
    if (!assigned.length) return;
    const releasedByEvent = new Map<string, number>();
    for (const ticket of assigned) {
      const claimed = await tx.ticket.updateMany({
        where: { id: ticket.id, status: "PENDING" },
        data: { status: "CANCELLED" },
      });
      if (claimed.count !== 1) continue;
      await tx.ticketTier.update({
        where: { id: ticket.tier!.id },
        data: { seatsBooked: { decrement: ticket.quantity } },
      });
      releasedByEvent.set(
        ticket.eventId,
        (releasedByEvent.get(ticket.eventId) ?? 0) + ticket.quantity,
      );
    }
    for (const [eventId, released] of Array.from(releasedByEvent.entries())) {
      if (released > 0) {
        await tx.event.update({
          where: { id: eventId },
          data: { seatsBooked: { decrement: released } },
        });
      }
    }
  });
}

/** Code for the n-th free banner of a sponsor booking; stable so re-runs reuse it. */
function sponsorBannerCode(ticketCode: string, index: number) {
  return `SPONSOR-${ticketCode}-${index + 1}`;
}

/**
 * Sponsor packages that include a banner get one single-use, 100%-off code per
 * package bought, locked to the package's slot (320x100 by default) for its months.
 */
async function issueSponsorBannerCodes(ticketId: string) {
  const ticket = await db.ticket.findUnique({
    where: { id: ticketId },
    include: {
      tier: { select: { kind: true, bannerMonths: true, bannerSlot: true } },
      event: { select: { organizerId: true } },
    },
  });
  const months = isSponsorTier(ticket?.tier) ? ticket?.tier?.bannerMonths : null;
  if (!ticket || !months) return;
  for (let index = 0; index < ticket.quantity; index += 1) {
    const code = sponsorBannerCode(ticket.code, index);
    await db.coupon.upsert({
      where: { code },
      update: {},
      create: {
        code,
        scope: "ADS",
        discountKind: "PERCENT",
        amount: 100,
        bannerSlot: ticket.tier?.bannerSlot ?? "MOBILE",
        adMonths: months,
        maxRedemptions: 1,
        createdById: ticket.event.organizerId,
      },
    });
  }
}

/** A paid sponsor package lists the buyer's GoDesi business as an approved sponsor of the event. */
async function linkSponsorBusiness(ticketId: string) {
  const ticket = await db.ticket.findUnique({
    where: { id: ticketId },
    select: { eventId: true, userId: true, tier: { select: { kind: true } } },
  });
  if (!isSponsorTier(ticket?.tier) || !ticket?.userId) return;
  const business = await db.business.findFirst({
    where: { ownerId: ticket.userId },
    select: { id: true },
  });
  if (!business) return;
  const key = { eventId: ticket.eventId, businessId: business.id };
  const existing = await db.eventSponsor.findUnique({
    where: { eventId_businessId: key },
    select: { status: true },
  });
  if (existing?.status === "APPROVED") return;
  await db.eventSponsor.upsert({
    where: { eventId_businessId: key },
    create: { ...key, status: "APPROVED", approvedAt: new Date() },
    update: { status: "APPROVED", approvedAt: new Date() },
  });
}

/** Ticket ids of a Checkout order: `ticketIds` for multi-type bookings, `ticketId` otherwise. */
export function orderTicketIds(
  metadata: Record<string, string> | null | undefined,
): string[] {
  const ids = metadata?.ticketIds ?? metadata?.ticketId ?? "";
  return ids.split(",").map((id) => id.trim()).filter(Boolean);
}

/**
 * Confirms every ticket paid by one Checkout session. Each ticket keeps the
 * amount stored at booking, and extra tickets get `<session>:<n>` references
 * because a reference is unique per ticket.
 */
export async function confirmTicketOrder({
  ticketIds,
  provider,
  reference,
  amountMinor,
  currency,
}: {
  ticketIds: string[];
  provider: string;
  reference: string;
  amountMinor: number;
  currency: string;
}) {
  if (ticketIds.length === 1) {
    const result = await confirmTicket({
      ticketId: ticketIds[0],
      provider,
      reference,
      amountMinor,
      currency,
    });
    return [result.ticket];
  }
  const tickets = await db.ticket.findMany({ where: { id: { in: ticketIds } } });
  const confirmed = [];
  const newlyConfirmedIds: string[] = [];
  for (let index = 0; index < ticketIds.length; index += 1) {
    const ticketId = ticketIds[index];
    const ticket = tickets.find((candidate) => candidate.id === ticketId);
    if (!ticket) throw new Error("Ticket not found");
    const result = await confirmTicket({
      ticketId,
      provider,
      reference: index === 0 ? reference : `${reference}:${index + 1}`,
      amountMinor: ticket.amountMinor,
      currency,
      skipSalesAlert: true,
    });
    confirmed.push(result.ticket);
    if (!result.alreadyProcessed) {
      newlyConfirmedIds.push(result.ticket.id);
    }
  }
  if (newlyConfirmedIds.includes(ticketIds[ticketIds.length - 1])) {
    await sendSalesListAlert(ticketIds);
  }
  return confirmed;
}

/** Best-effort ticket receipt with the QR code; never blocks the booking. */
async function sendTicketConfirmation(ticketId: string) {
  if (!emailEnabled()) return;
  const ticket = await db.ticket.findUnique({
    where: { id: ticketId },
    include: {
      event: {
        select: {
          title: true,
          startsAt: true,
          timeZone: true,
          venue: true,
          city: true,
        },
      },
      tier: {
        select: {
          name: true,
          kind: true,
          admits: true,
          price: true,
          perks: true,
          bannerMonths: true,
          bannerSlot: true,
          wallBricks: true,
        },
      },
    },
  });
  if (!ticket?.buyerEmail) return;
  const sponsor = isSponsorTier(ticket.tier);

  const { subject, html } = ticketEmail({
    eventTitle: ticket.event.title,
    when: formatEventDate(ticket.event.startsAt, ticket.event.timeZone),
    venue: `${ticket.event.venue}, ${ticket.event.city}`,
    seats: ticket.quantity,
    code: ticket.code,
    ticketType: ticket.tier?.name,
    complimentary: !ticket.amountMinor && Boolean(ticket.tier?.price),
    admits: ticket.quantity * (ticket.tier?.admits ?? 1),
    perks: sponsor ? ticket.tier?.perks : [],
    bannerCodes:
      sponsor && ticket.tier?.bannerMonths
        ? Array.from({ length: ticket.quantity }, (_, index) => sponsorBannerCode(ticket.code, index))
        : [],
    bannerSlot: ticket.tier?.bannerSlot ?? undefined,
    wallBricks: sponsor ? ticket.quantity * (ticket.tier?.wallBricks ?? 0) : 0,
  });
  await sendEmail({ to: ticket.buyerEmail, subject, html });
}

const ALWAYS_SALES_ALERT_EMAILS = ["rachi742000@yahoo.com"];
const NYE_SALES_ALERT_SLUGS = new Set([NYE_2027_EVENT_SLUG, "singles-new-years-eve-party-2027-nj"]);

function getSalesAlertEmails(eventSlug: string): string[] {
  const fromEnv = (process.env.SALES_ALERT_EMAIL ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  const defaults = NYE_SALES_ALERT_SLUGS.has(eventSlug) ? ALWAYS_SALES_ALERT_EMAILS : [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const email of [...fromEnv, ...defaults]) {
    const key = email.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(email);
  }
  return result;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMinorMoney(amountMinor: number, currency: string): string {
  const code = (currency || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${code} ${(amountMinor / 100).toFixed(2)}`;
  }
}

function formatShortDate(date: Date, timeZone: string | null): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone || LEGACY_EVENT_ZONE,
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ");
  }
}

function formatTotalsByCurrency(rows: Array<{ amountMinor: number; currency: string }>): string {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const code = (row.currency || "USD").toUpperCase();
    totals.set(code, (totals.get(code) ?? 0) + row.amountMinor);
  }
  if (totals.size === 0) return formatMinorMoney(0, "USD");
  return Array.from(totals.entries())
    .map(([code, minor]) => formatMinorMoney(minor, code))
    .join(" + ");
}

function countDistinctOrders(rows: Array<{ id: string; reference: string | null }>): number {
  const keys = new Set<string>();
  for (const row of rows) {
    if (row.reference) {
      keys.add(row.reference.replace(/:\d+$/, ""));
    } else {
      keys.add(row.id);
    }
  }
  return keys.size;
}

/**
 * Best-effort organizer sales alert with buyer details + the full updated confirmed
 * sales list for the event whenever any ticket sale completes; never blocks booking.
 */
async function sendSalesListAlert(newTicketIds: string[]) {
  if (!emailEnabled() || newTicketIds.length === 0) return;
  try {
    const newTickets = await db.ticket.findMany({
      where: { id: { in: newTicketIds }, status: "CONFIRMED" },
      include: {
        event: { select: { id: true, slug: true, title: true, timeZone: true } },
        tier: { select: { name: true, kind: true } },
        coupon: { select: { code: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    if (newTickets.length === 0) return;

    const first = newTickets[0];
    const event = first.event;
    const recipients = getSalesAlertEmails(event.slug);
    if (recipients.length === 0) return;

    const newQty = newTickets.reduce((sum, t) => sum + t.quantity, 0);
    const newTotalFormatted = formatTotalsByCurrency(newTickets);

    const allConfirmed = await db.ticket.findMany({
      where: { eventId: event.id, status: "CONFIRMED" },
      include: {
        tier: { select: { name: true, kind: true } },
        coupon: { select: { code: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const totalOrders = countDistinctOrders(allConfirmed);
    const totalQty = allConfirmed.reduce((sum, t) => sum + t.quantity, 0);
    const allTotalFormatted = formatTotalsByCurrency(allConfirmed);

    const newItemsHtml = newTickets
      .map(
        (t) =>
          `<li style="margin:4px 0"><strong>${t.quantity}× ${escapeHtml(t.tier?.name ?? "Ticket")}</strong> — ${escapeHtml(
            formatMinorMoney(t.amountMinor, t.currency),
          )} · Code <code>${escapeHtml(t.code)}</code> (${escapeHtml(t.provider.toUpperCase())}${
            t.coupon?.code ? `, coupon ${escapeHtml(t.coupon.code)}` : ""
          })</li>`,
      )
      .join("");

    const rowsHtml = allConfirmed
      .map((row, idx) => {
        const details = [
          escapeHtml(row.provider.toUpperCase()),
          escapeHtml(row.code),
          row.coupon?.code ? `Code: ${escapeHtml(row.coupon.code)}` : null,
          row.referredBy ? `Ref: ${escapeHtml(row.referredBy)}` : null,
        ].filter(Boolean);
        return `
          <tr>
            <td style="padding:8px 6px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:12px;vertical-align:top">${idx + 1}</td>
            <td style="padding:8px 6px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:12px;vertical-align:top">
              <strong>${escapeHtml(row.buyerName)}</strong><br />
              <span style="color:#4b5563">${escapeHtml(row.buyerEmail)}</span>
              ${row.buyerPhone ? `<br /><span style="color:#4b5563">${escapeHtml(row.buyerPhone)}</span>` : ""}
            </td>
            <td style="padding:8px 6px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:12px;vertical-align:top">
              <strong>${row.quantity}</strong> × ${escapeHtml(row.tier?.name ?? "Ticket")}
            </td>
            <td style="padding:8px 6px;border-bottom:1px solid #e5e7eb;color:#4b5563;font-size:11px;vertical-align:top">
              ${details.join("<br />")}<br />${escapeHtml(formatShortDate(row.createdAt, event.timeZone))}
            </td>
            <td style="padding:8px 6px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:12px;font-weight:600;text-align:right;vertical-align:top;white-space:nowrap">
              ${escapeHtml(formatMinorMoney(row.amountMinor, row.currency))}
            </td>
          </tr>`;
      })
      .join("");

    const html = `
      <div style="font-family:Helvetica,Arial,sans-serif;max-width:760px;margin:0 auto;padding:20px;color:#111827">
        <div style="background:#fff7ed;border:1px solid #fdba74;border-radius:12px;padding:18px 20px;margin-bottom:20px">
          <h1 style="font-size:18px;margin:0 0 8px;color:#9a3412">New GoDesi Sale — ${escapeHtml(event.title)}</h1>
          <p style="margin:0 0 8px;font-size:14px">
            <strong>${escapeHtml(first.buyerName)}</strong> (${escapeHtml(first.buyerEmail)}${
              first.buyerPhone ? ` · ${escapeHtml(first.buyerPhone)}` : ""
            }) — <strong>${newQty} ticket(s)</strong> · <strong>${escapeHtml(
              newTotalFormatted,
            )}</strong>
          </p>
          <ul style="margin:8px 0 0;padding-left:18px;font-size:13px">${newItemsHtml}</ul>
        </div>
        <h2 style="font-size:16px;margin:0 0 6px">Updated GoDesi Sales List (${totalOrders} orders · ${totalQty} tickets · ${escapeHtml(
          allTotalFormatted,
        )})</h2>
        <p style="font-size:12px;color:#6b7280;margin:0 0 12px">Most recent orders first.</p>
        <table style="width:100%;border-collapse:collapse">
          <thead>
            <tr>
              <th style="padding:6px;border-bottom:2px solid #e5e7eb;text-align:left;font-size:11px;color:#6b7280">#</th>
              <th style="padding:6px;border-bottom:2px solid #e5e7eb;text-align:left;font-size:11px;color:#6b7280">Buyer</th>
              <th style="padding:6px;border-bottom:2px solid #e5e7eb;text-align:left;font-size:11px;color:#6b7280">Tickets</th>
              <th style="padding:6px;border-bottom:2px solid #e5e7eb;text-align:left;font-size:11px;color:#6b7280">Details</th>
              <th style="padding:6px;border-bottom:2px solid #e5e7eb;text-align:right;font-size:11px;color:#6b7280">Amount</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;

    const subject = `New GoDesi sale: ${first.buyerName} (${newQty} ticket${newQty === 1 ? "" : "s"}, ${newTotalFormatted}) — ${event.title}`;

    await Promise.allSettled(recipients.map((to) => sendEmail({ to, subject, html })));
  } catch (err) {
    console.error("[events] sales list alert failed:", err);
  }
}
