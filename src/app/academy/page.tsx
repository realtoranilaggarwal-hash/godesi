import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { CONTENT_TTL, cachedQuery } from "@/lib/cache";
import { formatEventDate, seatsLeft } from "@/lib/events";
import {
  ACADEMY,
  ACADEMY_AMENITIES,
  ACADEMY_CATEGORIES,
  ACADEMY_DISCLAIMER,
  ACADEMY_SERIES,
  academyImage,
} from "@/lib/academy";
import { ShareButtons } from "@/components/ShareButtons";
import { siteUrl } from "@/lib/format";

export const revalidate = 300;
export const metadata: Metadata = {
  title: `${ACADEMY.name} — free daily workshops`,
  description: `${ACADEMY.tagline} Free 5–7 PM workshops every day at the Vylla office: money, mortgages, homeowner protection, real estate, retirement, credit and business networking.`,
  alternates: { canonical: ACADEMY.path },
};

const upcoming = cachedQuery("academy-upcoming", CONTENT_TTL, async () =>
    db.event.findMany({
      where: {
        organizerId: ACADEMY.organizerId,
        tags: { has: ACADEMY.tag },
        status: "APPROVED",
        startsAt: { gt: new Date() },
      },
      orderBy: { startsAt: "asc" },
      take: 35,
      select: {
        slug: true,
        title: true,
        startsAt: true,
        timeZone: true,
        seatsTotal: true,
        seatsBooked: true,
        tags: true,
      },
    }),
);

export default async function AcademyPage() {
  const sessions = (await upcoming()).map((event) => ({
    ...event,
    startsAt: new Date(event.startsAt),
    series: ACADEMY_SERIES.find((series) => event.tags.includes(`academy-${series.key}`)),
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-3xl bg-slate-900 px-5 py-8 text-white sm:px-8">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
          Free · Every day · 5–7 PM · {ACADEMY.venue}
        </p>
        <h1 className="mt-2 break-words text-3xl font-black sm:text-4xl">{ACADEMY.name}</h1>
        <p className="mt-2 text-lg font-semibold text-amber-200">{ACADEMY.tagline}</p>
        <p className="mt-3 max-w-2xl text-sm text-slate-300">
          Daily educational workshops and community networking. Registration on GoDesi.com is
          required: seats are limited to the office&apos;s {ACADEMY.seats} places and we plan the
          food from your answers.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2 text-sm">
          {ACADEMY_AMENITIES.map((item) => (
            <li key={item} className="rounded-full bg-white/10 px-3 py-1">
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-400">
          Adults and children {ACADEMY.minAge}+ only: children under {ACADEMY.minAge} are not permitted.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">The weekly schedule</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACADEMY_SERIES.map((series) => {
            const next = sessions.find((session) => session.series?.key === series.key);
            return (
              <div key={series.key} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={academyImage(series)} alt={series.title} className="aspect-[1200/630] w-full object-cover" />
                <div className="space-y-2 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide" style={{ color: series.color }}>
                    Every {series.dayName} · 5–7 PM
                  </p>
                  <h3 className="text-lg font-bold">{series.title}</h3>
                  <p className="text-sm text-slate-600">{series.blurb}</p>
                  {next ? (
                    <Link
                      href={`/events/${next.slug}`}
                      className="inline-block rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      Register free · {formatEventDate(next.startsAt, next.timeZone).split(",").slice(0, 2).join(",")}
                    </Link>
                  ) : (
                    <p className="text-sm font-semibold text-slate-500">Dates coming soon</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-xl font-bold">All upcoming workshops</h2>
        {sessions.length ? (
          <ul className="divide-y divide-slate-100">
            {sessions.map((session) => {
              const left = seatsLeft(session);
              return (
                <li key={session.slug} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 break-words">
                    <Link href={`/events/${session.slug}`} className="font-semibold text-indigo-700 hover:underline">
                      {session.series?.title ?? session.title}
                    </Link>
                    <p className="text-sm text-slate-500">{formatEventDate(session.startsAt, session.timeZone)}</p>
                  </div>
                  <span className={`shrink-0 text-sm font-semibold ${left ? "text-emerald-700" : "text-red-600"}`}>
                    {left ? `${left} of ${session.seatsTotal} seats left` : "Full"}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-slate-600">The first workshops are being scheduled. Check back soon.</p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 text-xl font-bold">What you can learn</h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {ACADEMY_CATEGORIES.map((category) => (
            <li key={category.slug}>
              <Link
                href={`/events?genre=${category.slug}`}
                className="inline-block rounded-full border border-slate-200 px-3 py-1 font-semibold hover:bg-slate-50"
              >
                {category.icon} {category.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold text-slate-700">Invite friends and family</p>
          <ShareButtons url={`${siteUrl()}${ACADEMY.path}`} title={`${ACADEMY.name}: free workshops every day, 5–7 PM`} />
        </div>
      </section>

      <p className="text-xs text-slate-500">{ACADEMY_DISCLAIMER}</p>
    </div>
  );
}
