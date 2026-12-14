import { db } from "@/lib/db";
import { formatEventDate } from "@/lib/events";
import { SINGLES_ONLY_TAG } from "@/lib/singles";

export type SinglesMingleEvent = {
  id: string;
  slug: string;
  title: string;
  dateLabel: string;
  place: string;
};

/** Upcoming approved singles mingle, speed-dating or matrimony meet events. */
export async function upcomingSinglesMingleEvents(
  take = 4,
): Promise<SinglesMingleEvent[]> {
  const rows = await db.event.findMany({
    where: {
      status: "APPROVED",
      startsAt: { gte: new Date() },
      OR: [
        {
          tags: {
            hasSome: [
              SINGLES_ONLY_TAG,
              "singles",
              "singles-mingle",
              "mingle",
              "speed-dating",
            ],
          },
        },
        { genres: { has: "matrimony-meet" } },
        { categorySlugs: { has: "matrimony-meet" } },
        { title: { contains: "singles", mode: "insensitive" } },
        { title: { contains: "mingle", mode: "insensitive" } },
        { title: { contains: "speed dating", mode: "insensitive" } },
        { title: { contains: "matrimony", mode: "insensitive" } },
      ],
    },
    orderBy: { startsAt: "asc" },
    take,
    select: {
      id: true,
      slug: true,
      title: true,
      city: true,
      state: true,
      startsAt: true,
      timeZone: true,
    },
  });

  return rows.map((event) => ({
    id: event.id,
    slug: event.slug,
    title: event.title,
    dateLabel: formatEventDate(event.startsAt, event.timeZone),
    place: [event.city, event.state].filter(Boolean).join(", "),
  }));
}
