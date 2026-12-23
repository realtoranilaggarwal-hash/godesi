import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canEditVenue } from "@/lib/venues";
import { venueSeoPath } from "@/lib/venueMarketplace";
import { Card } from "@/components/ui";
import {
  OwnerHallEditorForm,
  OwnerMediaForm,
  OwnerProfileForm,
} from "@/components/VenueOwnerPortalForms";

export const dynamic = "force-dynamic";

const TABS = [
  { id: "profile", label: "Profile & Details" },
  { id: "halls", label: "Halls & Spaces" },
  { id: "media", label: "Media & Floor Plans" },
  { id: "inquiries", label: "Customer Inquiries" },
] as const;

export default async function VenueOwnerManagePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { tab?: string; saved?: string; submitted?: string };
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/venues/dashboard/${params.id}`)}`);
  }

  const venue = await db.venue.findUnique({
    where: { id: params.id },
    include: {
      photos: { orderBy: { sortOrder: "asc" } },
      hallRecords: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
      bookings: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
  if (!venue) notFound();
  if (!canEditVenue(user, venue)) notFound();

  const tab = TABS.some((t) => t.id === searchParams.tab)
    ? (searchParams.tab as (typeof TABS)[number]["id"])
    : "profile";

  const publicHref = venueSeoPath(venue);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <Link
          href="/venues/dashboard"
          className="text-violet-700 hover:underline"
        >
          ← All My Venues
        </Link>
        <div className="flex items-center gap-3">
          {venue.status === "DRAFT" ? (
            <Link
              href={`/venues/join?draft=${venue.id}`}
              className="text-amber-700 hover:underline"
            >
              Open Guided Wizard →
            </Link>
          ) : null}
          <Link href={publicHref} className="text-violet-700 hover:underline">
            View Public Page ↗
          </Link>
        </div>
      </div>

      {searchParams.submitted ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-900">
          ✓ Your venue has been submitted for approval! You can continue adding
          halls, photos, and floor plans below while our team reviews it.
        </div>
      ) : null}
      {searchParams.saved === "draft" ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-950">
          Draft saved. Finish your details anytime and click{" "}
          <strong>Submit Draft for Approval</strong> when ready to go live.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-black text-slate-900">{venue.name}</h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
              {venue.status}
            </span>
            {venue.verified ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                ✓ Verified
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            📍 {[venue.address, venue.city, venue.state, venue.zipCode].filter(Boolean).join(", ")}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/venues/dashboard/${venue.id}?tab=${t.id}`}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? "bg-violet-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t.label}
              {t.id === "halls" ? ` (${venue.hallRecords.length})` : ""}
              {t.id === "inquiries" ? ` (${venue.bookings.length})` : ""}
            </Link>
          ))}
        </div>
      </div>

      {tab === "profile" ? (
        <Card>
          <OwnerProfileForm venue={venue} />
        </Card>
      ) : null}

      {tab === "halls" ? (
        <div className="space-y-4">
          <OwnerHallEditorForm venueId={venue.id} />
          {venue.hallRecords.map((h) => (
            <OwnerHallEditorForm key={h.id} venueId={venue.id} hall={h} />
          ))}
        </div>
      ) : null}

      {tab === "media" ? (
        <Card>
          <OwnerMediaForm venue={venue} />
        </Card>
      ) : null}

      {tab === "inquiries" ? (
        <Card className="space-y-3">
          <h2 className="text-base font-black text-slate-900">
            Recent Customer Quote &amp; Availability Inquiries
          </h2>
          {venue.bookings.length === 0 ? (
            <p className="text-xs text-slate-500">
              No inquiries yet. Once customers submit the Get Quote form on your
              venue page, their details will appear here and be emailed to you.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {venue.bookings.map((b) => (
                <div key={b.id} className="space-y-1 py-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-black text-slate-900">
                      {b.name}
                      {b.hall ? (
                        <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-900">
                          Hall: {b.hall}
                        </span>
                      ) : null}
                    </p>
                    <span className="text-[11px] text-slate-500">
                      Event: {b.eventDate.toISOString().slice(0, 10)}
                      {b.guestCount ? ` · ${b.guestCount} guests` : ""}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    ✉️{" "}
                    <a
                      href={`mailto:${b.email}`}
                      className="font-semibold text-violet-700 hover:underline"
                    >
                      {b.email}
                    </a>
                    {" · "}📞{" "}
                    <a
                      href={`tel:${b.phone}`}
                      className="font-semibold text-violet-700 hover:underline"
                    >
                      {b.phone}
                    </a>
                    {b.eventType ? ` · ${b.eventType}` : ""}
                  </p>
                  {b.notes ? (
                    <p className="rounded-lg bg-slate-50 p-2 text-slate-700">
                      {b.notes}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}
    </div>
  );
}
