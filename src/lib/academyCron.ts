import { db } from "@/lib/db";
import {
  ACADEMY,
  ACADEMY_SERIES,
  academyDates,
  academyEventData,
  academySlug,
  nyInstant,
} from "@/lib/academy";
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
    const prefix = academySlug(series, "");
    /** Slugs keep the originally scheduled date even if a session is moved. */
    const latest = await db.event.findFirst({
      where: {
        organizerId: ACADEMY.organizerId,
        tags: { has: `academy-${series.key}` },
        slug: { startsWith: prefix },
      },
      orderBy: { slug: "desc" },
      select: { slug: true },
    });
    if (!latest) continue;
    const latestYmd = latest.slug.slice(prefix.length);
    for (const ymd of academyDates(series, now, ACADEMY.weeksAhead)) {
      /** Only add dates after the last one; a session the organiser deleted stays deleted. */
      if (ymd <= latestYmd) continue;
      const data = academyEventData(series, ymd);
      /** A session moved onto this date already fills the slot. */
      const taken = await db.event.findFirst({
        where: {
          OR: [
            { slug: data.slug },
            {
              organizerId: ACADEMY.organizerId,
              tags: { has: `academy-${series.key}` },
              startsAt: { gte: nyInstant(ymd, 0), lt: nyInstant(ymd, 23) },
            },
          ],
        },
        select: { id: true },
      });
      if (taken) continue;
      await db.event.create({ data });
      created.push(data.slug);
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
