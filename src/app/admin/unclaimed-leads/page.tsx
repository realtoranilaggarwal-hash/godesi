import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card } from "@/components/ui";
import { adminUpdateLeadPriceAction } from "@/app/actions/leadUnlock";
import {
  BulkActivateUnclaimedButton,
  SendTeaserEmailForm,
} from "@/components/AdminUnclaimedLeadControls";
import { venueSeoPath } from "@/lib/venueMarketplace";

export const dynamic = "force-dynamic";

export default async function AdminUnclaimedLeadsPage() {
  await requireRole("ADMIN");

  const [
    venueLeads,
    businessLeads,
    pendingUnclaimedBusinesses,
    pendingUnclaimedVenues,
  ] = await Promise.all([
    db.venueBooking.findMany({
      where: { venue: { ownerId: null } },
      include: {
        venue: {
          select: {
            id: true,
            name: true,
            city: true,
            state: true,
            slug: true,
            stateSlug: true,
            citySlug: true,
            bookingEmail: true,
            bookingPhone: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    db.cardLead.findMany({
      where: {
        OR: [{ business: { ownerId: null } }, { unlockToken: { not: null } }],
      },
      include: {
        business: {
          select: {
            id: true,
            name: true,
            city: true,
            state: true,
            slug: true,
            publicEmail: true,
            phone: true,
            ownerId: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    db.business.count({ where: { ownerId: null, status: "PENDING" } }),
    db.venue.count({
      where: { ownerId: null, status: { in: ["PENDING", "DRAFT"] } },
    }),
  ]);

  const unlockedVenueRevenue = venueLeads
    .filter((l) => l.unlockedAt && l.stripeSessionId)
    .reduce((sum, l) => sum + l.unlockPriceUsd, 0);
  const unlockedBusinessRevenue = businessLeads
    .filter((l) => l.unlockedAt && l.stripeSessionId)
    .reduce((sum, l) => sum + l.unlockPriceUsd, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Admin · Lead Monetization Desk
          </p>
          <h1 className="text-2xl font-black text-slate-900">
            Unclaimed Business &amp; Venue Leads
          </h1>
          <p className="text-sm text-slate-600">
            Every inquiry on an unclaimed listing lands here first. Send the business a
            pay-per-lead unlock link or pitch the GoDesi Claim + Marketing Package.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/venues"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            ← Admin Venues
          </Link>
          <Link
            href="/admin/claims"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Admin Claims
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">
            Unclaimed Venue Leads
          </p>
          <p className="mt-1 text-2xl font-black text-slate-900">
            {venueLeads.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">
            Unclaimed Business Leads
          </p>
          <p className="mt-1 text-2xl font-black text-slate-900">
            {businessLeads.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">
            Paid Lead Unlocks
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-700">
            ${(unlockedVenueRevenue + unlockedBusinessRevenue).toLocaleString()}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">
            Pending Unclaimed Listings
          </p>
          <p className="mt-1 text-2xl font-black text-amber-700">
            {pendingUnclaimedBusinesses + pendingUnclaimedVenues}
          </p>
        </Card>
      </div>

      {/* Bulk Activation Box */}
      <Card className="border-amber-300 bg-amber-50/70">
        <h2 className="text-base font-black text-amber-950">
          Activate All Unclaimed Businesses &amp; Venues
        </h2>
        <p className="mt-1 text-xs text-amber-900">
          Make every pending unclaimed business and venue live on GoDesi.com right now
          with masked direct contact info so incoming inquiries route straight here.
        </p>
        <div className="mt-3">
          <BulkActivateUnclaimedButton
            pendingBusinesses={pendingUnclaimedBusinesses}
            pendingVenues={pendingUnclaimedVenues}
          />
        </div>
      </Card>

      {/* Venue Leads Table */}
      <Card className="space-y-3">
        <h2 className="text-lg font-black text-slate-900">
          🏛️ Unclaimed Venue Inquiries ({venueLeads.length})
        </h2>
        {venueLeads.length === 0 ? (
          <p className="text-sm text-slate-500">No unclaimed venue inquiries yet.</p>
        ) : (
          <div className="space-y-3">
            {venueLeads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={venueSeoPath(lead.venue)}
                        className="text-sm font-black text-indigo-700 hover:underline"
                      >
                        {lead.venue.name}
                      </Link>
                      <span className="text-slate-500">
                        ({lead.venue.city}
                        {lead.venue.state ? `, ${lead.venue.state}` : ""})
                      </span>
                      {lead.unlockedAt ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                          Unlocked{lead.unlockedByEmail ? ` by ${lead.unlockedByEmail}` : ""}
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                          Locked · ${lead.unlockPriceUsd}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-800">
                      <strong>Customer:</strong> {lead.name} ·{" "}
                      <a href={`tel:${lead.phone}`} className="font-semibold text-indigo-700">
                        {lead.phone}
                      </a>{" "}
                      ·{" "}
                      <a href={`mailto:${lead.email}`} className="font-semibold text-indigo-700">
                        {lead.email}
                      </a>
                    </p>
                    <p className="text-slate-600">
                      Event: <strong>{lead.eventDate.toISOString().slice(0, 10)}</strong>
                      {lead.eventType ? ` · ${lead.eventType}` : ""}
                      {lead.guestCount ? ` · ${lead.guestCount} guests` : ""}
                      {lead.hall ? ` · ${lead.hall}` : ""}
                    </p>
                    {lead.notes ? (
                      <p className="text-slate-600">Note: {lead.notes}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <form
                      action={adminUpdateLeadPriceAction}
                      className="flex items-center gap-1.5"
                    >
                      <input type="hidden" name="kind" value="venue" />
                      <input type="hidden" name="id" value={lead.id} />
                      <label className="text-[11px] font-semibold text-slate-600">
                        Price $
                      </label>
                      <input
                        name="priceUsd"
                        type="number"
                        min={5}
                        max={500}
                        defaultValue={lead.unlockPriceUsd}
                        className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-white hover:bg-slate-900"
                      >
                        Save
                      </button>
                    </form>
                    {lead.unlockToken ? (
                      <Link
                        href={`/leads/unlock/${lead.unlockToken}`}
                        target="_blank"
                        className="font-bold text-indigo-700 hover:underline"
                      >
                        Open Unlock Page ↗
                      </Link>
                    ) : null}
                  </div>
                </div>

                {!lead.unlockedAt ? (
                  <div className="mt-3 border-t border-slate-200 pt-2.5">
                    <SendTeaserEmailForm
                      kind="venue"
                      id={lead.id}
                      defaultEmail={lead.venue.bookingEmail}
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Business Leads Table */}
      <Card className="space-y-3">
        <h2 className="text-lg font-black text-slate-900">
          🏢 Unclaimed Business Inquiries ({businessLeads.length})
        </h2>
        {businessLeads.length === 0 ? (
          <p className="text-sm text-slate-500">
            No unclaimed business inquiries yet.
          </p>
        ) : (
          <div className="space-y-3">
            {businessLeads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/business/${lead.business.slug}`}
                        className="text-sm font-black text-indigo-700 hover:underline"
                      >
                        {lead.business.name}
                      </Link>
                      <span className="text-slate-500">
                        ({lead.business.city}
                        {lead.business.state ? `, ${lead.business.state}` : ""})
                      </span>
                      {lead.unlockedAt ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                          Unlocked{lead.unlockedByEmail ? ` by ${lead.unlockedByEmail}` : ""}
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                          Locked · ${lead.unlockPriceUsd}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-800">
                      <strong>Customer:</strong> {lead.name}
                      {lead.phone ? (
                        <>
                          {" · "}
                          <a
                            href={`tel:${lead.phone}`}
                            className="font-semibold text-indigo-700"
                          >
                            {lead.phone}
                          </a>
                        </>
                      ) : null}
                      {lead.email ? (
                        <>
                          {" · "}
                          <a
                            href={`mailto:${lead.email}`}
                            className="font-semibold text-indigo-700"
                          >
                            {lead.email}
                          </a>
                        </>
                      ) : null}
                    </p>
                    {lead.note ? (
                      <p className="text-slate-600">Note: {lead.note}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <form
                      action={adminUpdateLeadPriceAction}
                      className="flex items-center gap-1.5"
                    >
                      <input type="hidden" name="kind" value="business" />
                      <input type="hidden" name="id" value={lead.id} />
                      <label className="text-[11px] font-semibold text-slate-600">
                        Price $
                      </label>
                      <input
                        name="priceUsd"
                        type="number"
                        min={5}
                        max={500}
                        defaultValue={lead.unlockPriceUsd}
                        className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-white hover:bg-slate-900"
                      >
                        Save
                      </button>
                    </form>
                    {lead.unlockToken ? (
                      <Link
                        href={`/leads/unlock/${lead.unlockToken}`}
                        target="_blank"
                        className="font-bold text-indigo-700 hover:underline"
                      >
                        Open Unlock Page ↗
                      </Link>
                    ) : null}
                  </div>
                </div>

                {!lead.unlockedAt ? (
                  <div className="mt-3 border-t border-slate-200 pt-2.5">
                    <SendTeaserEmailForm
                      kind="business"
                      id={lead.id}
                      defaultEmail={lead.business.publicEmail}
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
