import Link from "next/link";
import { db } from "@/lib/db";
import { planRank } from "@/lib/plans";
import { EventCard } from "@/components/EventCard";
import { EVENT_CATEGORIES } from "@/lib/eventCategories";

/** Festival genres that get their own row on /events while they are coming up. */
const FESTIVAL_SLUGS = [
  "new-year-party",
  "diwali",
  "holi",
  "garba-dandiya",
  "durga-puja",
  "ganesh-utsav",
  "onam-pongal-bihu",
  "eid-christmas",
  "independence-republic",
];

const LOOKAHEAD_DAYS = 45;

/**
 * Every approved event for each festival starting within the next 45 days, in
 * date order, so a free organiser's party is listed beside the featured ones
 * instead of falling past the main list's cut-off.
 */
export async function FestivalEvents() {
  const now = new Date();
  const until = new Date(now.getTime() + LOOKAHEAD_DAYS * 86_400_000);
  const events = await db.event.findMany({
    where: {
      status: "APPROVED",
      startsAt: { gte: now, lte: until },
      genres: { hasSome: FESTIVAL_SLUGS },
    },
    orderBy: [{ startsAt: "asc" }, { title: "asc" }],
    take: 120,
    include: {
      category: { select: { name: true, icon: true, color: true } },
      tiers: { select: { price: true } },
      organizer: { select: { plan: true } },
    },
  });

  const festivals = FESTIVAL_SLUGS.map((slug) => ({
    option: EVENT_CATEGORIES.find((item) => item.slug === slug)!,
    events: events.filter((event) => event.genres.includes(slug)),
  }))
    .filter((festival) => festival.option && festival.events.length)
    .sort(
      (a, b) => a.events[0].startsAt.getTime() - b.events[0].startsAt.getTime(),
    );

  if (!festivals.length) return null;

  return (
    <div className="space-y-2">
      {festivals.map(({ option, events: list }) => (
        <details
          key={option.slug}
          aria-label={`${option.label} events`}
          className="group rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-rose-50 px-4 py-2.5 sm:px-5"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 items-center gap-2 text-sm font-black text-slate-900 sm:text-base">
              <span
                aria-hidden
                className="inline-block text-xs text-slate-500 transition-transform group-open:rotate-90"
              >
                ▶
              </span>
              <span>
                {option.icon} {option.label} · {list.length} coming up
              </span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-rose-600 group-open:hidden">
              Show →
            </span>
            <span className="hidden shrink-0 text-xs font-semibold text-slate-500 group-open:inline">
              Hide
            </span>
          </summary>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm text-slate-600">
              Every {option.label} event listed on GoDesi, by date.
            </p>
            <Link
              href={`/events?genre=${option.slug}`}
              className="text-sm font-semibold text-rose-600 hover:underline"
            >
              See all →
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 pb-1 sm:grid-cols-3 lg:grid-cols-6">
            {list.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                variant="tile"
                featured={event.featured || planRank(event.organizer.plan) > 0}
              />
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
