import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { deskFallback } from "@/lib/adminSections";
import {
  adminAddVenueHallAction,
  adminCreateVenueAction,
  adminDeleteVenueHallAction,
  adminUpdateVenueStatusAction,
} from "@/app/actions/adminVenues";
import { reviewVenueClaimAction } from "@/app/actions/venueClaims";
import {
  US_STATES,
  VENUE_CATEGORIES,
  VENUE_EVENT_TYPES,
  venueSeoPath,
} from "@/lib/venueMarketplace";
import { Card, inputClass } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin — GoDesi Venue Network",
};

export default async function AdminVenuesPage({
  searchParams,
}: {
  searchParams: { q?: string; status?: string; state?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin/venues");
  if (user.role !== "ADMIN") redirect(deskFallback(user, "Venues"));

  const q = (searchParams.q ?? "").trim();
  const statusFilter = (searchParams.status ?? "").trim();
  const stateFilter = (searchParams.state ?? "").trim();
  const like = { mode: "insensitive" as const };

  const [
    totalVenues,
    activeVenues,
    pendingVenues,
    claimedVenues,
    featuredVenues,
    paidSubs,
    totalLeads,
    pendingClaims,
    venues,
  ] = await Promise.all([
    db.venue.count(),
    db.venue.count({ where: { status: "ACTIVE" } }),
    db.venue.count({ where: { status: "PENDING" } }),
    db.venue.count({ where: { ownerId: { not: null } } }),
    db.venue.count({ where: { featured: true } }),
    db.venueSubscription.count({ where: { status: { in: ["ACTIVE", "TRIALING"] } } }),
    db.venueLead.count({ where: { isSpam: false } }),
    db.venueClaim.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: { select: { name: true, email: true } },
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
    db.venue.findMany({
      where: {
        ...(q
          ? {
              OR: [
                { name: { contains: q, ...like } },
                { city: { contains: q, ...like } },
                { zipCode: { contains: q, ...like } },
              ],
            }
          : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(stateFilter ? { stateSlug: stateFilter } : {}),
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 80,
      include: {
        owner: { select: { name: true, email: true } },
        hallRecords: {
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        },
        _count: {
          select: { bookings: true, leadRecipients: true, claims: true },
        },
      },
    }),
  ]);

  const kpis = [
    { label: "Total Venues", value: totalVenues },
    { label: "Active", value: activeVenues },
    { label: "Pending Approval", value: pendingVenues },
    { label: "Claimed", value: claimedVenues },
    { label: "Featured", value: featuredVenues },
    { label: "Paid Subscriptions", value: paidSubs },
    { label: "Customer Inquiries", value: totalLeads },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900">
            🏛️ GoDesi Venue Network — Admin
          </h1>
          <p className="text-xs text-slate-500">
            Manage nationwide venues, multi-hall records, verification, featured
            placements, and subscriptions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/unclaimed-leads"
            className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            💰 Unclaimed Leads Desk →
          </Link>
          <Link
            href="/venues"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-violet-400"
          >
            View Public Directory ↗
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {kpis.map((k) => (
          <Card key={k.label} className="p-3">
            <p className="text-[11px] font-semibold text-slate-500">
              {k.label}
            </p>
            <p className="mt-1 text-2xl font-black text-slate-900">{k.value}</p>
          </Card>
        ))}
      </div>

      {/* Pending Venue Ownership Claims */}
      {pendingClaims.length > 0 ? (
        <Card className="space-y-3 border-amber-300 bg-amber-50/40">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-slate-900">
              🛡️ Pending Venue Ownership Claims ({pendingClaims.length})
            </h2>
            <Link
              href="/admin/claims"
              className="text-xs font-semibold text-violet-700 hover:underline"
            >
              All claims →
            </Link>
          </div>
          <div className="divide-y divide-amber-200/70">
            {pendingClaims.map((claim) => (
              <div
                key={claim.id}
                className="flex flex-wrap items-start justify-between gap-3 py-3 text-xs"
              >
                <div className="space-y-1">
                  <p className="font-black text-slate-900">
                    <Link
                      href={venueSeoPath(claim.venue)}
                      className="hover:text-violet-700 hover:underline"
                    >
                      {claim.venue.name}
                    </Link>{" "}
                    <span className="font-normal text-slate-500">
                      ({claim.venue.city}
                      {claim.venue.state ? `, ${claim.venue.state}` : ""})
                    </span>
                  </p>
                  <p className="text-slate-700">
                    Claimant:{" "}
                    <strong>{claim.user.name || claim.user.email}</strong> (
                    {claim.user.email})
                    {claim.email ? ` · Business email: ${claim.email}` : ""}
                    {claim.phone ? ` · Phone: ${claim.phone}` : ""}
                  </p>
                  <p className="max-w-2xl text-slate-600">{claim.message}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <form action={reviewVenueClaimAction}>
                    <input type="hidden" name="id" value={claim.id} />
                    <input type="hidden" name="decision" value="approve" />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                    >
                      Approve Owner
                    </button>
                  </form>
                  <form action={reviewVenueClaimAction}>
                    <input type="hidden" name="id" value={claim.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <button
                      type="submit"
                      className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-50"
                    >
                      Reject
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Add Venue Manually */}
      <Card>
        <details>
          <summary className="cursor-pointer text-sm font-black text-slate-900">
            ➕ Add Venue Manually
          </summary>
          <form
            action={adminCreateVenueAction}
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <input
              name="name"
              required
              placeholder="Venue Name *"
              className={inputClass}
            />
            <input
              name="legalName"
              placeholder="Legal Business Name"
              className={inputClass}
            />
            <input
              name="address"
              placeholder="Street Address"
              className={inputClass}
            />
            <input
              name="city"
              required
              placeholder="City *"
              className={inputClass}
            />
            <select name="state" className={inputClass} defaultValue="new-jersey">
              <option value="">Select State</option>
              {US_STATES.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
            <input name="zipCode" placeholder="ZIP Code" className={inputClass} />
            <input
              name="bookingPhone"
              placeholder="Phone"
              className={inputClass}
            />
            <input
              name="bookingEmail"
              type="email"
              placeholder="Inquiry Email"
              className={inputClass}
            />
            <input
              name="website"
              placeholder="Website URL (https://...)"
              className={inputClass}
            />
            <input
              name="contactPerson"
              placeholder="Contact Person"
              className={inputClass}
            />
            <input
              name="maxCapacity"
              type="number"
              placeholder="Max Capacity (guests)"
              className={inputClass}
            />
            <input
              name="seatedCapacity"
              type="number"
              placeholder="Seated Dinner Capacity"
              className={inputClass}
            />
            <input
              name="totalSqFt"
              type="number"
              placeholder="Total Sq Ft"
              className={inputClass}
            />
            <select name="indoorOutdoor" className={inputClass}>
              <option value="">Indoor / Outdoor</option>
              <option value="INDOOR">Indoor</option>
              <option value="OUTDOOR">Outdoor</option>
              <option value="BOTH">Both Indoor &amp; Outdoor</option>
            </select>
            <input
              name="coverPhotoUrl"
              placeholder="Cover Photo URL (optional)"
              className={inputClass}
            />
            <textarea
              name="description"
              rows={3}
              placeholder="Venue description..."
              className={`${inputClass} sm:col-span-2 lg:col-span-3`}
            />

            <div className="sm:col-span-2 lg:col-span-3">
              <p className="mb-1.5 text-xs font-bold text-slate-700">
                Categories (multi-select)
              </p>
              <div className="flex flex-wrap gap-2">
                {VENUE_CATEGORIES.map((c) => (
                  <label
                    key={c.slug}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                  >
                    <input type="checkbox" name="categories" value={c.slug} />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <p className="mb-1.5 text-xs font-bold text-slate-700">
                Event Types
              </p>
              <div className="flex flex-wrap gap-2">
                {VENUE_EVENT_TYPES.map((et) => (
                  <label
                    key={et}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                  >
                    <input type="checkbox" name="eventTypes" value={et} />
                    <span>{et}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-3">
              <label className="flex items-center gap-1.5 text-xs font-bold">
                <input type="checkbox" name="verified" />
                Verified Business
              </label>
              <label className="flex items-center gap-1.5 text-xs font-bold">
                <input type="checkbox" name="featured" />
                Featured Venue
              </label>
              <select name="status" defaultValue="ACTIVE" className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
                <option value="ACTIVE">ACTIVE</option>
                <option value="PENDING">PENDING</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-black text-white hover:bg-violet-700"
              >
                Create Venue
              </button>
            </div>
          </form>
        </details>
      </Card>

      {/* Filter Bar */}
      <form className="flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search venue, city, ZIP..."
          className={`${inputClass} max-w-xs`}
        />
        <select
          name="state"
          defaultValue={stateFilter}
          className={`${inputClass} max-w-[180px]`}
        >
          <option value="">All States</option>
          {US_STATES.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={statusFilter}
          className={`${inputClass} max-w-[160px]`}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="PENDING">PENDING</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="REJECTED">REJECTED</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
        >
          Filter
        </button>
      </form>

      {/* Venue Management List */}
      <div className="space-y-3">
        {venues.map((v) => (
          <Card key={v.id} className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={venueSeoPath(v)}
                    className="text-base font-black text-slate-900 hover:text-violet-700 hover:underline"
                  >
                    {v.name}
                  </Link>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      v.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-800"
                        : v.status === "PENDING"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {v.status}
                  </span>
                  {v.featured ? (
                    <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                      ★ FEATURED
                    </span>
                  ) : null}
                  {v.verified ? (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      ✓ VERIFIED
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  📍 {[v.address, v.city, v.state, v.zipCode].filter(Boolean).join(", ")} ·{" "}
                  {v.hallRecords.length} structured halls ·{" "}
                  {v._count.leadRecipients + v._count.bookings} inquiries
                  {v.owner ? ` · Owner: ${v.owner.name || v.owner.email}` : " · Unclaimed"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <form action={adminUpdateVenueStatusAction}>
                  <input type="hidden" name="venueId" value={v.id} />
                  <input type="hidden" name="field" value="verified" />
                  <input
                    type="hidden"
                    name="value"
                    value={v.verified ? "false" : "true"}
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold hover:border-emerald-500"
                  >
                    {v.verified ? "Unverify" : "✓ Verify"}
                  </button>
                </form>

                <form action={adminUpdateVenueStatusAction}>
                  <input type="hidden" name="venueId" value={v.id} />
                  <input type="hidden" name="field" value="featured" />
                  <input
                    type="hidden"
                    name="value"
                    value={v.featured ? "false" : "true"}
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-bold text-amber-900 hover:bg-amber-100"
                  >
                    {v.featured ? "Unfeature" : "★ Feature"}
                  </button>
                </form>

                <form action={adminUpdateVenueStatusAction}>
                  <input type="hidden" name="venueId" value={v.id} />
                  <input type="hidden" name="field" value="status" />
                  <input
                    type="hidden"
                    name="value"
                    value={v.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"}
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-bold hover:border-slate-400"
                  >
                    {v.status === "ACTIVE" ? "Deactivate" : "Approve / Activate"}
                  </button>
                </form>

                <Link
                  href={`/venues/${v.slug ?? v.id}/edit`}
                  className="rounded-lg bg-slate-900 px-2.5 py-1 font-bold text-white hover:bg-slate-800"
                >
                  Edit
                </Link>
              </div>
            </div>

            {/* Multi-Hall Management */}
            <details className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <summary className="cursor-pointer text-xs font-bold text-slate-700">
                🏛️ Manage Individual Halls ({v.hallRecords.length})
              </summary>
              <div className="mt-3 space-y-3">
                {v.hallRecords.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {v.hallRecords.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{h.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {h.maxCapacity ? `Up to ${h.maxCapacity} guests` : "Capacity TBD"}
                            {h.sqFt ? ` · ${h.sqFt.toLocaleString()} sq ft` : ""}
                          </p>
                        </div>
                        <form action={adminDeleteVenueHallAction}>
                          <input type="hidden" name="hallId" value={h.id} />
                          <input type="hidden" name="venueId" value={v.id} />
                          <button
                            type="submit"
                            className="text-[11px] font-bold text-rose-600 hover:underline"
                          >
                            Remove
                          </button>
                        </form>
                      </div>
                    ))}
                  </div>
                ) : null}

                <form
                  action={adminAddVenueHallAction}
                  className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6"
                >
                  <input type="hidden" name="venueId" value={v.id} />
                  <input
                    name="name"
                    required
                    placeholder="Hall name (e.g. Ellora Hall)"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs lg:col-span-2"
                  />
                  <input
                    name="minCapacity"
                    type="number"
                    placeholder="Min guests"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    name="maxCapacity"
                    type="number"
                    placeholder="Max guests"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    name="sqFt"
                    type="number"
                    placeholder="Sq Ft"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-700"
                  >
                    + Add Hall
                  </button>
                </form>
              </div>
            </details>
          </Card>
        ))}
      </div>
    </div>
  );
}
