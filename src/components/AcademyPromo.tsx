import Link from "next/link";
import { db } from "@/lib/db";
import { CONTENT_TTL, cachedQuery } from "@/lib/cache";
import {
  ACADEMY,
  ACADEMY_AMENITIES,
  ACADEMY_DISCLAIMER,
  ACADEMY_ORGANIZER_IDS,
} from "@/lib/academy";

const upcomingCount = cachedQuery("academy-promo", CONTENT_TTL, async () =>
  db.event.count({
    where: {
      organizerId: { in: ACADEMY_ORGANIZER_IDS },
      tags: { has: ACADEMY.tag },
      status: "APPROVED",
      startsAt: { gt: new Date() },
    },
  }),
);

/** Slim homepage / events strip; hidden until the Academy has sessions published. */
export async function AcademyPromo() {
  if (!(await upcomingCount())) return null;
  return (
    <Link
      href={ACADEMY.path}
      className="flex min-w-0 flex-col gap-1 rounded-2xl bg-slate-900 px-4 py-3 text-white hover:bg-slate-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="min-w-0 break-words">
        <span className="font-black text-amber-300">🎓 {ACADEMY.name}</span>
        <span className="block text-sm text-slate-300 sm:inline sm:pl-2">
          Free workshops every day, 5–7 PM · food & networking
        </span>
      </span>
      <span className="shrink-0 text-sm font-bold text-amber-300">See this week →</span>
    </Link>
  );
}

/** On an Academy session page: what's included, the age rule and the disclaimer. */
export function AcademyEventNote() {
  return (
    <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-800">
      <p className="font-bold">
        🎓 Part of the{" "}
        <Link href={ACADEMY.path} className="text-indigo-700 underline">
          {ACADEMY.name}
        </Link>{" "}
        — {ACADEMY.tagline}
      </p>
      <ul className="flex flex-wrap gap-2">
        {ACADEMY_AMENITIES.map((item) => (
          <li key={item} className="rounded-full bg-white px-3 py-1 ring-1 ring-amber-200">
            {item}
          </li>
        ))}
      </ul>
      <p className="font-semibold">
        Free, registration required. Children under {ACADEMY.minAge} are not permitted.
      </p>
      <p className="text-xs text-slate-500">{ACADEMY_DISCLAIMER}</p>
    </div>
  );
}
