import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { deskFallback } from "@/lib/adminSections";
import { effectivePlan } from "@/lib/plans";
import { paidMemberPosterBusinesses } from "@/lib/poster";
import { LEGACY_EVENT_ZONE } from "@/lib/time";
import { Badge, Card } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wall posters" };

export default async function AdminPostersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin/posters");
  if (user.role !== "ADMIN") redirect(deskFallback(user, "Wall posters"));

  const [businesses, events] = await Promise.all([
    paidMemberPosterBusinesses(),
    db.event.findMany({
      where: { status: "APPROVED", startsAt: { gte: new Date() } },
      select: { slug: true, title: true, startsAt: true, timeZone: true, city: true },
      orderBy: { startsAt: "asc" },
      take: 60,
    }),
  ]);
  const missingReview = businesses.filter((business) => !business.googleReviewUrl).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">🖨️ Wall posters (70 × 100 cm)</h1>
        <p className="text-sm text-slate-600">
          Open a poster, then Print → Save as PDF for the print shop, or download
          the PNG. Member posters are only for approved cards with a paid plan.
        </p>
      </div>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold">Paid members · {businesses.length}</h2>
          {missingReview ? (
            <p className="text-xs font-semibold text-amber-700">
              {missingReview} without a Google review link (poster shows one QR)
            </p>
          ) : null}
        </div>
        {businesses.length ? (
          <ul className="divide-y divide-slate-100">
            {businesses.map((business) => (
              <li key={business.slug} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{business.name}</p>
                  <p className="text-xs text-slate-500">
                    {business.category} · {business.city}
                    {business.state ? `, ${business.state}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {business.owner ? <Badge>{effectivePlan(business.owner)}</Badge> : null}
                  {business.googleReviewUrl ? null : <Badge tone="amber">No review link</Badge>}
                  <Link href={`/poster/${business.slug}`} className="font-semibold text-indigo-700 underline">
                    Poster
                  </Link>
                  <a href={`/api/poster/${business.slug}?download=1`} className="text-slate-600 underline">
                    PNG
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">No paid members yet.</p>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold">Upcoming events · {events.length}</h2>
        {events.length ? (
          <ul className="divide-y divide-slate-100">
            {events.map((event) => (
              <li key={event.slug} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{event.title}</p>
                  <p className="text-xs text-slate-500">
                    {event.startsAt.toLocaleDateString("en-US", {
                      dateStyle: "medium",
                      timeZone: event.timeZone || LEGACY_EVENT_ZONE,
                    })} · {event.city}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Link href={`/poster/event/${event.slug}`} className="font-semibold text-indigo-700 underline">
                    Poster
                  </Link>
                  <a href={`/api/poster/event/${event.slug}?download=1`} className="text-slate-600 underline">
                    PNG
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">No upcoming events.</p>
        )}
      </Card>
    </div>
  );
}
