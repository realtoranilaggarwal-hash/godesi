import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { can, getCurrentUser, isStaff } from "@/lib/auth";
import { deskFallback } from "@/lib/adminSections";
import { getCategoryTree } from "@/lib/directory";
import { AdminEventForm } from "@/components/forms/AdminEventForm";
import { venueSuggestions } from "@/lib/venues";
import { TicketTypesForm } from "@/components/forms/TicketTypesForm";
import { LEGACY_EVENT_ZONE, wallClockIn } from "@/lib/time";
import { splitSaleWindow, tierWindowLabel } from "@/lib/ticketTiers";
import { Badge, Card, inputClass } from "@/components/ui";
import { formatMinor } from "@/lib/format";
import { EDIT_SPEAKERS, speakerDefaults } from "@/lib/eventSpeakers";
import { reviewPartnerAction } from "@/app/actions/events";
import {
  adminCancelTicketAndEmailAction,
  adminUpdateTicketPhoneAction,
} from "@/app/actions/tickets";
import { WIRE_EMAIL } from "@/lib/eventWire";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit event" };

export default async function AdminEditEventPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isStaff(user)) redirect("/dashboard");
  // The ticket-type and partner actions all need the events permission, so a
  // moderator without it was shown forms every submit refused.
  if (!can(user, "events")) redirect(deskFallback(user, "Edit event"));

  const [event, categories, venues, tickets, ticketTotals] = await Promise.all([
    db.event.findUnique({
      where: { id: params.id },
      include: {
        organizer: { select: { email: true, name: true } },
        category: { select: { slug: true, parentSlug: true } },
        tiers: {
          where: { kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR"] } },
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          select: {
            id: true,
            name: true,
            price: true,
            seatsTotal: true,
            seatsBooked: true,
            salesStart: true,
            salesEnd: true,
            soldOut: true,
            hidden: true,
            kind: true,
          },
        },
        _count: { select: { tickets: true } },
        speakers: EDIT_SPEAKERS,
      },
    }),
    getCategoryTree(),
    venueSuggestions(),
    db.ticket.findMany({
      where: { eventId: params.id },
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        id: true,
        code: true,
        buyerName: true,
        buyerEmail: true,
        buyerPhone: true,
        quantity: true,
        amountMinor: true,
        currency: true,
        provider: true,
        status: true,
        createdAt: true,
        tier: { select: { name: true } },
      },
    }),
    db.ticket.groupBy({
      by: ["status", "currency"],
      where: { eventId: params.id },
      _count: true,
      _sum: { quantity: true, amountMinor: true },
    }),
  ]);
  if (!event) notFound();

  const confirmedRows = ticketTotals.filter((r) => r.status === "CONFIRMED");
  const confirmedOrdersCount = confirmedRows.reduce((sum, r) => sum + r._count, 0);
  const confirmedSeats = confirmedRows.reduce(
    (sum, r) => sum + (r._sum.quantity ?? 0),
    0,
  );
  const confirmedRevenueLabel =
    confirmedRows
      .filter((r) => (r._sum.amountMinor ?? 0) > 0)
      .map((r) => formatMinor(r._sum.amountMinor ?? 0, r.currency))
      .join(" + ") || formatMinor(0, event.currency);
  const pendingOrdersCount = ticketTotals
    .filter((r) => r.status === "PENDING")
    .reduce((sum, r) => sum + r._count, 0);

  // The form shows the times as the event's own town states them.
  const zone = event.timeZone || LEGACY_EVENT_ZONE;
  const { date, time } = wallClockIn(event.startsAt, zone);
  const end = event.endsAt ? wallClockIn(event.endsAt, zone) : null;
  const parentSlug = event.category?.parentSlug ?? event.category?.slug ?? "";
  const subSlug = event.category?.parentSlug ? event.category.slug : "";

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Edit event</h1>
          <p className="text-sm text-slate-600">
            Organiser {event.organizer.name} ({event.organizer.email}) ·{" "}
            {event._count.tickets} bookings · {event.seatsBooked}/
            {event.seatsTotal} seats
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm font-semibold text-indigo-600">
          <a href="#ticket-types">Ticket types ({event.tiers.length})</a>
          <a href="#ticket-buyers">Ticket buyers ({event._count.tickets})</a>
          <Link href={`/events/${event.slug}`}>View public page</Link>
          <Link href="/admin/events">All events</Link>
        </div>
      </div>

      <div id="ticket-buyers" className="scroll-mt-24">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold">🎟️ Ticket buyers &amp; sales</h2>
              <p className="text-sm text-slate-600">
                {confirmedOrdersCount} confirmed order
                {confirmedOrdersCount === 1 ? "" : "s"} · {confirmedSeats}{" "}
                seat{confirmedSeats === 1 ? "" : "s"} ·{" "}
                <strong>{confirmedRevenueLabel}</strong>
                {pendingOrdersCount > 0
                  ? ` · ${pendingOrdersCount} pending`
                  : ""}
                {event._count.tickets > tickets.length
                  ? ` · showing latest ${tickets.length} of ${event._count.tickets}`
                  : ""}
              </p>
            </div>
          </div>
          {tickets.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No tickets sold on GoDesi for this event yet.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Date</th>
                    <th className="py-2 pr-3 font-semibold">Buyer</th>
                    <th className="py-2 pr-3 font-semibold">Ticket</th>
                    <th className="py-2 pr-3 font-semibold">Qty</th>
                    <th className="py-2 pr-3 font-semibold">Amount</th>
                    <th className="py-2 pr-3 font-semibold">Method</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 pr-3 font-semibold">Code</th>
                    <th className="py-2 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tickets.map((t) => {
                    const isImportedEvent = event.organizer.email === WIRE_EMAIL;
                    return (
                    <tr key={t.id} className="align-top">
                      <td className="whitespace-nowrap py-2 pr-3 text-slate-600">
                        {t.createdAt.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          timeZone: zone,
                        })}{" "}
                        {t.createdAt.toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                          timeZone: zone,
                        })}
                      </td>
                      <td className="py-2 pr-3">
                        <p className="font-semibold text-slate-900">
                          {t.buyerName}
                        </p>
                        <p className="text-slate-600">{t.buyerEmail}</p>
                        <form
                          action={adminUpdateTicketPhoneAction}
                          className="mt-1 flex items-center gap-1"
                        >
                          <input type="hidden" name="ticketId" value={t.id} />
                          <input
                            type="tel"
                            name="buyerPhone"
                            defaultValue={t.buyerPhone ?? ""}
                            placeholder="Add phone #"
                            aria-label={`Phone number for ${t.buyerName}`}
                            className="w-32 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 focus:border-indigo-500 focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Save
                          </button>
                        </form>
                      </td>
                      <td className="py-2 pr-3 text-slate-700">
                        {t.tier?.name ?? "Standard"}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 font-semibold">
                        {t.quantity}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 font-semibold">
                        {isImportedEvent && (t.amountMinor ?? 0) === 0
                          ? "RSVP"
                          : formatMinor(t.amountMinor ?? 0, t.currency)}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 uppercase text-slate-600">
                        {isImportedEvent && t.provider === "free"
                          ? "RSVP"
                          : (t.provider ?? "—")}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3">
                        <Badge
                          tone={
                            t.status === "CONFIRMED"
                              ? "green"
                              : t.status === "PENDING"
                                ? "amber"
                                : "slate"
                          }
                        >
                          {t.status}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 font-mono">
                        <Link
                          href={`/tickets/${t.code}`}
                          className="text-indigo-600 underline"
                        >
                          {t.code.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap py-2 text-right">
                        {t.status === "CANCELLED" ? (
                          <span className="text-[11px] text-slate-400">Cancelled</span>
                        ) : (t.provider === "stripe" || t.provider === "paypal") &&
                          (t.amountMinor ?? 0) > 0 ? (
                          <span className="text-[11px] text-slate-400">
                            {t.status === "CONFIRMED" ? "Paid online" : "Checkout open"}
                          </span>
                        ) : (
                          <form action={adminCancelTicketAndEmailAction}>
                            <input type="hidden" name="ticketId" value={t.id} />
                            <button
                              type="submit"
                              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                            >
                              Cancel &amp; email
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div id="ticket-types" className="scroll-mt-24">
        <Card>
          <h2 className="font-bold">🎟️ Ticket types</h2>
          <p className="text-sm text-slate-600">
            Early bird, couple pass, online seat — each with its own price and
            seats. Price a type at 0 and it becomes a free RSVP. With no types at
            all, the single price and seat count below are used.
          </p>
          <TicketTypesForm
            eventId={event.id}
            currency={event.currency}
            timeZone={zone}
            needsPayoutTerms={!event.payoutTermsAt}
            tiers={event.tiers.map((t) => {
              const startParts = splitSaleWindow(t.salesStart, zone, "start");
              const endParts = splitSaleWindow(t.salesEnd, zone, "end");
              return {
                id: t.id,
                name: t.name,
                price: t.price,
                seatsTotal: t.seatsTotal,
                seatsBooked: t.seatsBooked,
                salesStartDate: startParts.date,
                salesStartTime: startParts.time,
                salesEndDate: endParts.date,
                salesEndTime: endParts.time,
                saleStatusLabel: tierWindowLabel(t, zone),
                saleEnded: Boolean(t.salesEnd && t.salesEnd <= new Date()),
                soldOut: t.soldOut,
                hidden: t.hidden,
                kind: t.kind,
              };
            })}
          />
        </Card>
      </div>

      <Card>
        <AdminEventForm
          categories={categories}
          venues={venues}
          ticketTypeCount={event.tiers.length}
          ticketTypesHref="#ticket-types"
          event={{
            id: event.id,
            title: event.title,
            description: event.description,
            date,
            time,
            endDate: end?.date ?? "",
            endTime: end?.time ?? "",
            timeZone: zone,
            venue: event.venue,
            hallName: event.hallName ?? "",
            hallCapacity: event.hallCapacity,
            venueUrl: event.venueUrl ?? "",
            city: event.city,
            frequency: event.frequency,
            recurrence: event.recurrence ?? "",
            categorySlug: parentSlug,
            subcategorySlug: subSlug,
            mode: event.mode,
            onlineUrl: event.onlineUrl ?? "",
            genres: event.genres,
            languages: event.languages,
            websiteUrl: event.websiteUrl ?? "",
            price: event.price,
            currency: event.currency,
            seatsTotal: event.seatsTotal,
            seatsBooked: event.seatsBooked,
            imageUrl: event.imageUrl ?? "",
            videoUrl: event.videoUrl ?? "",
            liveUrl: event.liveUrl ?? "",
            liveTicketOnly: event.liveTicketOnly,
            askReferredBy: event.askReferredBy,
            albumUrl: event.albumUrl ?? "",
            featured: event.featured,
            status: event.status,
            speakers: speakerDefaults(event.speakers),
          }}
        />
      </Card>

      {event.partnerStatus === "NONE" ? null : (
        <Card>
          <h2 className="font-bold">🤝 Godesi promotion partnership</h2>
          <p className="text-sm text-slate-600">
            Status: <strong>{event.partnerStatus}</strong>
            {event.partnerAgreedAt
              ? ` · organiser agreed ${event.partnerAgreedAt.toLocaleDateString()}`
              : ""}
            {event.partnerProofAt
              ? ` · proof uploaded ${event.partnerProofAt.toLocaleDateString()}`
              : " · no proof uploaded yet"}
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Banner", url: event.partnerBannerUrl },
              { label: "Standee", url: event.partnerStandeeUrl },
              { label: "Ticket sales", url: event.partnerSalesUrl },
            ].map((proof) => (
              <div key={proof.label}>
                <p className="text-xs font-bold uppercase text-slate-500">
                  {proof.label}
                </p>
                {proof.url ? (
                  <a href={proof.url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proof.url}
                      alt={`${proof.label} proof`}
                      className="mt-1 h-24 w-full rounded-xl border border-slate-200 object-cover"
                    />
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-slate-400">Not uploaded</p>
                )}
              </div>
            ))}
          </div>

          <form action={reviewPartnerAction} className="mt-3 space-y-2">
            <input type="hidden" name="id" value={event.id} />
            <input
              name="partnerNote"
              defaultValue={event.partnerNote ?? ""}
              placeholder="Internal note (optional)"
              className={inputClass}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                name="decision"
                value="APPROVED"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              >
                Approve — feature &amp; promote
              </button>
              <button
                type="submit"
                name="decision"
                value="REJECTED"
                className="rounded-xl border border-red-300 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50"
              >
                Reject
              </button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
