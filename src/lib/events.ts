import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { emailEnabled, sendEmail, ticketEmail } from "@/lib/email";
import { recordCouponUse } from "@/lib/coupons";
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
    .filter((tier) => tier.kind !== "SPONSOR")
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
}: {
  ticketId: string;
  provider: string;
  reference: string;
  /** In the currency's minor unit (paise, cents). */
  amountMinor: number;
  currency: string;
}) {
  const existing = await db.ticket.findUnique({ where: { reference } });
  if (existing?.status === "CONFIRMED") {
    return { alreadyProcessed: true as const, ticket: existing };
  }

  const ticket = await db.$transaction(async (tx) => {
    const current = await tx.ticket.findUnique({ where: { id: ticketId } });
    if (!current) throw new Error("Ticket not found");
    if (current.status === "CONFIRMED") return current;

    /**
     * Claim the pending ticket first: concurrent callers (webhook + success page) see
     * 0 updated rows and skip the seat increment, so seats are never counted twice.
     */
    const claimed = await tx.ticket.updateMany({
      where: { id: current.id, status: "PENDING" },
      data: { status: "CONFIRMED", provider, reference, amountMinor, currency },
    });
    if (claimed.count === 0) {
      return tx.ticket.findUniqueOrThrow({ where: { id: current.id } });
    }

    const tier = current.tierId
      ? await tx.ticketTier.findUnique({ where: { id: current.tierId }, select: { kind: true } })
      : null;
    /** Sponsor packages count against their own slots, not the event's seats. */
    if (tier?.kind !== "SPONSOR") {
      await tx.event.update({
        where: { id: current.eventId },
        data: { seatsBooked: { increment: current.quantity } },
      });
    }

    if (current.tierId) {
      await tx.ticketTier.update({
        where: { id: current.tierId },
        data: { seatsBooked: { increment: current.quantity } },
      });
    }

    return tx.ticket.findUniqueOrThrow({ where: { id: current.id } });
  });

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
  return { alreadyProcessed: false as const, ticket };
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
  const months = ticket?.tier?.kind === "SPONSOR" ? ticket.tier.bannerMonths : null;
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
  if (ticket?.tier?.kind !== "SPONSOR" || !ticket.userId) return;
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
    });
    confirmed.push(result.ticket);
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
  const sponsor = ticket.tier?.kind === "SPONSOR";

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
