import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { deskFallback } from "@/lib/adminSections";
import { db } from "@/lib/db";
import { formatEventDate } from "@/lib/events";
import { effectivePlan } from "@/lib/plans";
import { NEW_YEAR_EVENT_WHERE, POSTER_SIZES, isNewYearEvent, type PosterSize } from "@/lib/posters";
import { Badge, Card } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wall posters" };

const SIZES = Object.keys(POSTER_SIZES) as PosterSize[];
const SIZE_LABEL: Record<PosterSize, string> = { large: "70×100", square: "50×50" };

function PosterLinks({ page, png }: { page: (size: PosterSize) => string; png: (size: PosterSize) => string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SIZES.map((size) => (
        <span key={size} className="flex gap-1">
          <Link href={page(size)} className="rounded-lg bg-indigo-600 px-2 py-1 text-xs font-bold text-white hover:bg-indigo-700">
            {SIZE_LABEL[size]}
          </Link>
          <a href={png(size)} className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50">
            PNG
          </a>
        </span>
      ))}
    </div>
  );
}

export default async function AdminPostersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin/posters");
  if (user.role !== "ADMIN") redirect(deskFallback(user, "Wall posters"));

  const now = new Date();
  const [businesses, events] = await Promise.all([
    db.business.findMany({
      where: { status: "APPROVED", owner: { plan: { not: "FREE" }, planExpiresAt: { gt: now } } },
      orderBy: { name: "asc" },
      select: {
        slug: true,
        name: true,
        category: true,
        city: true,
        googleReviewUrl: true,
        owner: { select: { plan: true, planExpiresAt: true } },
      },
    }),
    db.event.findMany({
      where: { status: "APPROVED", startsAt: { gte: new Date(now.getTime() - 86_400_000) }, ...NEW_YEAR_EVENT_WHERE },
      orderBy: { startsAt: "asc" },
      take: 60,
      select: { slug: true, title: true, startsAt: true, timeZone: true, city: true, categorySlug: true, categorySlugs: true, genres: true },
    }),
  ]);
  const newYearEvents = events.filter(isNewYearEvent);
  const members = businesses.filter((business) => business.owner && effectivePlan(business.owner) !== "FREE");

  return (
    <div className="space-y-4 pb-24">
      <Card>
        <h1 className="text-xl font-bold">Wall posters</h1>
        <p className="mt-1 text-sm text-slate-600">
          Large-format posters: 70 × 100 cm portrait and 50 × 50 cm square. Open one and use Download / Print for a
          PDF, or grab the 150 DPI PNG.
        </p>
      </Card>

      <Card>
        <h2 className="font-bold">Paid member businesses ({members.length})</h2>
        <p className="text-xs text-slate-500">
          &ldquo;Proud Member of Godesi.com&rdquo; with a QR to their page and, when set, a Google review QR.
        </p>
        <ul className="mt-3 divide-y divide-slate-100">
          {members.map((business) => (
            <li key={business.slug} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <Link href={`/business/${business.slug}`} className="font-semibold hover:underline">
                  {business.name}
                </Link>{" "}
                <Badge tone="indigo">{business.owner ? effectivePlan(business.owner) : "FREE"}</Badge>{" "}
                {business.googleReviewUrl ? null : <Badge tone="amber">no Google review link</Badge>}
                <p className="text-xs text-slate-500">
                  {business.category} · {business.city}
                </p>
              </div>
              <PosterLinks
                page={(size) => `/poster/${business.slug}?size=${size}`}
                png={(size) => `/api/poster/member/${business.slug}?size=${size}&download=1`}
              />
            </li>
          ))}
          {members.length === 0 ? <li className="py-2 text-sm text-slate-500">No paid members yet.</li> : null}
        </ul>
      </Card>

      <Card>
        <h2 className="font-bold">New Year Party posters — upcoming events</h2>
        <p className="text-xs text-slate-500">One big QR to the event page: &ldquo;Scan to buy tickets on Godesi.com&rdquo;.</p>
        <ul className="mt-3 divide-y divide-slate-100">
          {newYearEvents.map((event) => (
            <li key={event.slug} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <Link href={`/events/${event.slug}`} className="font-semibold hover:underline">
                  {event.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {formatEventDate(event.startsAt, event.timeZone)} · {event.city}
                </p>
              </div>
              <PosterLinks
                page={(size) => `/poster/event/${event.slug}?size=${size}`}
                png={(size) => `/api/poster/event/${event.slug}?size=${size}&download=1`}
              />
            </li>
          ))}
          {newYearEvents.length === 0 ? <li className="py-2 text-sm text-slate-500">No upcoming New Year events.</li> : null}
        </ul>
      </Card>
    </div>
  );
}
