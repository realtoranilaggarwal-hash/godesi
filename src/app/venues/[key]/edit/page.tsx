import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canEditVenue, findVenue, venuePath } from "@/lib/venues";
import { Card } from "@/components/ui";
import { EditVenueForm } from "@/components/forms/EditVenueForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit venue | Godesi",
  robots: { index: false },
};

export default async function EditVenuePage({
  params,
}: {
  params: { key: string };
}) {
  const venue = await findVenue(params.key);
  if (!venue) notFound();
  const path = venuePath(venue);
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`${path}/edit`)}`);
  if (!canEditVenue(user, venue)) redirect(path);

  const bookings = await db.venueBooking.findMany({
    where: { venueId: venue.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link
          href={path}
          className="text-xs font-semibold text-violet-700 hover:underline"
        >
          ← Back to {venue.name}
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Edit {venue.name}</h1>
        <p className="text-sm text-slate-600">{venue.city}</p>
      </div>
      <Card>
        <EditVenueForm venue={venue} />
      </Card>

      <Card>
        <h2 className="text-lg font-bold">
          📅 Booking inquiries ({bookings.length})
        </h2>
        {bookings.length === 0 ? (
          <p className="mt-1 text-xs text-slate-500">
            No hall booking inquiries yet. When visitors request a date on your
            venue or hall pages, they appear here and go to your booking email.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {bookings.map((booking) => (
              <li
                key={booking.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    {booking.hall ?? "Any hall / whole venue"} ·{" "}
                    {booking.eventDate.toISOString().slice(0, 10)}
                  </span>
                  <span className="text-slate-500">
                    {booking.guestCount ? `${booking.guestCount} guests` : ""}
                    {booking.eventType ? ` · ${booking.eventType}` : ""}
                  </span>
                </div>
                <p className="mt-1 text-slate-700">
                  {booking.name} ·{" "}
                  <a
                    href={`mailto:${booking.email}`}
                    className="font-semibold text-violet-700 hover:underline"
                  >
                    {booking.email}
                  </a>{" "}
                  ·{" "}
                  <a
                    href={`tel:${booking.phone.replace(/[^\d+]/g, "")}`}
                    className="font-semibold text-violet-700 hover:underline"
                  >
                    {booking.phone}
                  </a>
                </p>
                {booking.notes ? (
                  <p className="mt-1 whitespace-pre-line text-slate-600">
                    {booking.notes}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
