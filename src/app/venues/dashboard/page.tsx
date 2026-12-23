import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { venueSeoPath } from "@/lib/venueMarketplace";
import { Card, EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Venue Owner Portal | GoDesi Venue Network",
  description:
    "Manage your venue profiles, multiple halls, photos, floor plans, claims, and customer quote inquiries on GoDesi.",
};

function statusBadge(status: string) {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-100 text-emerald-900";
    case "PENDING":
      return "bg-amber-100 text-amber-900";
    case "DRAFT":
      return "bg-slate-200 text-slate-800";
    default:
      return "bg-rose-100 text-rose-900";
  }
}

export default async function VenueOwnerDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent("/venues/dashboard")}`);
  }

  const [ownedVenues, claims] = await Promise.all([
    db.venue.findMany({
      where: { ownerId: user.id },
      orderBy: [{ updatedAt: "desc" }],
      include: {
        _count: {
          select: {
            hallRecords: true,
            bookings: true,
            photos: true,
          },
        },
      },
    }),
    db.venueClaim.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        venue: {
          select: {
            id: true,
            slug: true,
            name: true,
            city: true,
            state: true,
            stateSlug: true,
            citySlug: true,
          },
        },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-400/50 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-lg">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
            🏛️ GoDesi Venue Owner Portal
          </p>
          <h1 className="mt-1 text-2xl font-black sm:text-3xl">
            My Venues &amp; Halls
          </h1>
          <p className="mt-1 text-sm text-slate-200">
            Manage your venue profiles, individual ballrooms, media, floor
            plans, and direct customer inquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/venues/join"
            className="rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow hover:brightness-105"
          >
            + Add New Venue
          </Link>
          {user.role === "ADMIN" ? (
            <Link
              href="/admin/venues"
              className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
            >
              Admin Venues →
            </Link>
          ) : null}
        </div>
      </section>

      {ownedVenues.length === 0 ? (
        <EmptyState
          title="You haven't listed or claimed a venue yet"
          body="Start a new venue listing with multiple halls, or find your existing venue in the GoDesi directory and click Claim This Venue."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <LinkButton href="/venues/join">+ List Your Venue</LinkButton>
              <LinkButton href="/venues" variant="secondary">
                Browse Directory to Claim
              </LinkButton>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {ownedVenues.map((v) => {
            const publicHref = venueSeoPath(v);
            return (
              <Card key={v.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase ${statusBadge(v.status)}`}
                    >
                      {v.status}
                    </span>
                    <div className="flex gap-1.5 text-[11px] font-bold">
                      {v.verified ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">
                          ✓ Verified
                        </span>
                      ) : null}
                      {v.featured ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">
                          ★ Featured
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <h2 className="text-lg font-black text-slate-900">{v.name}</h2>
                  <p className="text-xs text-slate-600">
                    📍 {[v.city, v.state, v.zipCode].filter(Boolean).join(", ")}
                  </p>

                  <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-slate-600">
                    <span>🏛️ {v._count.hallRecords} halls</span>
                    <span>🖼️ {v._count.photos} photos</span>
                    <span>✉️ {v._count.bookings} inquiries</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={`/venues/dashboard/${v.id}`}
                    className="rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-700"
                  >
                    Manage Venue
                  </Link>
                  {v.status === "DRAFT" ? (
                    <Link
                      href={`/venues/join?draft=${v.id}`}
                      className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                    >
                      Resume Wizard →
                    </Link>
                  ) : null}
                  <Link
                    href={publicHref}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    View Page ↗
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {claims.length > 0 ? (
        <Card className="space-y-3">
          <h2 className="text-base font-black text-slate-900">
            My Venue Ownership Claims
          </h2>
          <div className="divide-y divide-slate-100">
            {claims.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <Link
                    href={venueSeoPath(c.venue)}
                    className="font-bold text-slate-900 hover:text-violet-700 hover:underline"
                  >
                    {c.venue.name}
                  </Link>
                  <span className="ml-2 text-slate-500">
                    {c.venue.city}
                    {c.venue.state ? `, ${c.venue.state}` : ""}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    c.status === "APPROVED"
                      ? "bg-emerald-100 text-emerald-900"
                      : c.status === "PENDING"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-rose-100 text-rose-900"
                  }`}
                >
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
