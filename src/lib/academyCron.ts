import { db } from "@/lib/db";
import { ACADEMY, ACADEMY_SERIES, academyDates, academyEventData, academySlug } from "@/lib/academy";
import { emailEnabled, eventReminderEmail, sendEmail } from "@/lib/email";
import { formatEventDate } from "@/lib/events";

/**
 * Keeps each Academy series booked `weeksAhead` weeks out. Only series that were
 * already published (have at least one session) are extended, so nothing goes
 * live before the publish script runs.
 */
export async function extendAcademySeries(now = new Date()) {
  const created: string[] = [];
  for (const series of ACADEMY_SERIES) {
    const latest = await db.event.findFirst({
      where: { organizerId: ACADEMY.organizerId, tags: { has: `academy-${series.key}` } },
      orderBy: { startsAt: "desc" },
      select: { startsAt: true },
    });
    if (!latest) continue;
    for (const ymd of academyDates(series, now, ACADEMY.weeksAhead)) {
      /** Only add dates after the last one; a session the organiser deleted stays deleted. */
      if (academyEventData(series, ymd).startsAt <= latest.startsAt) continue;
      const slug = academySlug(series, ymd);
      if (await db.event.findUnique({ where: { slug }, select: { id: true } })) continue;
      await db.event.create({ data: academyEventData(series, ymd) });
      created.push(slug);
    }
  }
  return created;
}

/** Reminds confirmed bookings of events that opt in and start within the next 14 hours. */
export async function sendEventReminders(now = new Date()) {
  if (!emailEnabled()) return { sent: 0 };
  const tickets = await db.ticket.findMany({
    where: {
      status: "CONFIRMED",
      remindedAt: null,
      event: {
        status: "APPROVED",
        sendReminders: true,
        startsAt: { gt: now, lt: new Date(now.getTime() + 14 * 3600_000) },
      },
    },
    include: {
      event: { select: { title: true, startsAt: true, timeZone: true, venue: true, address: true, city: true } },
    },
    take: 150,
  });
  let sent = 0;
  for (const ticket of tickets) {
    const claimed = await db.ticket.updateMany({
      where: { id: ticket.id, remindedAt: null },
      data: { remindedAt: now },
    });
    if (!claimed.count || !ticket.buyerEmail) continue;
    const { subject, html } = eventReminderEmail({
      name: ticket.buyerName.split(" ")[0] || ticket.buyerName,
      eventTitle: ticket.event.title,
      when: formatEventDate(ticket.event.startsAt, ticket.event.timeZone),
      venue: [ticket.event.venue, ticket.event.address, ticket.event.city].filter(Boolean).join(", "),
      code: ticket.code,
    });
    await sendEmail({ to: ticket.buyerEmail, subject, html }).catch(() => undefined);
    sent += 1;
  }
  return { sent };
}
