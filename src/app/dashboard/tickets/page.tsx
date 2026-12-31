import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { can, getCurrentUser } from "@/lib/auth";
import { formatMinor } from "@/lib/format";
import { formatEventDate, seatsLeft } from "@/lib/events";
import { LEGACY_EVENT_ZONE } from "@/lib/time";
import { splitSaleWindow, tierWindowLabel } from "@/lib/ticketTiers";
import { cancelEventAction, respondToTicketOfferAction } from "@/app/actions/events";
import { Alert, Badge, Card, EmptyState, LinkButton } from "@/components/ui";
import { TicketTypesForm } from "@/components/forms/TicketTypesForm";
import {
  OrganisedEventRow,
  TicketsDashboardTabs,
} from "@/components/TicketsDashboardTabs";
import {
  approveOfflinePaymentAction,
  rejectOfflinePaymentAction,
  saveOfflinePayAction,
} from "@/app/actions/tickets";
import { offlineMethodLabel } from "@/lib/offlinePay";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My tickets & events" };

export default async function MyTicketsPage({
  searchParams,
}: {
  searchParams: { booked?: string; pay?: string; tab?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/tickets");
  const canManageAllEvents = user.role === "ADMIN" || can(user, "events");

  const [tickets, events, offlineClaims, pendingOffers, recentOffers] = await Promise.all([
    db.ticket.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        event: {
          select: {
            title: true,
            slug: true,
            startsAt: true,
            timeZone: true,
            city: true,
          },
        },
        tier: { select: { name: true } },
      },
    }),
    db.event.findMany({
      where: canManageAllEvents ? {} : { organizerId: user.id },
      orderBy: { startsAt: "desc" },
      take: canManageAllEvents ? 50 : undefined,
      include: {
        _count: { select: { tickets: true } },
        tiers: {
          where: { kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR"] } },
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        },
      },
    }),
    db.ticket.findMany({
      where: {
        status: "PENDING",
        payGroup: { not: null },
        ...(canManageAllEvents ? {} : { event: { organizerId: user.id } }),
      },
      orderBy: { createdAt: "asc" },
      include: {
        tier: { select: { name: true } },
        event: { select: { title: true } },
      },
    }),
    db.eventTicketOffer.findMany({
      where: {
        status: "PENDING",
        ...(user.role === "ADMIN" ? {} : { event: { organizerId: user.id } }),
      },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: { event: { select: { title: true, slug: true } } },
    }),
    db.eventTicketOffer.findMany({
      where: {
        status: { not: "PENDING" },
        ...(user.role === "ADMIN" ? {} : { event: { organizerId: user.id } }),
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { event: { select: { title: true, slug: true } } },
    }),
  ]);
  const ticketOffers = [...pendingOffers, ...recentOffers];
  const claimGroups = Array.from(
    offlineClaims
      .reduce((groups, ticket) => {
        const key = ticket.payGroup!;
        groups.set(key, [...(groups.get(key) ?? []), ticket]);
        return groups;
      }, new Map<string, typeof offlineClaims>())
      .entries(),
  );
  const payNotice: Record<string, [string, "success" | "error"]> = {
    approved: ["✅ Payment approved. The buyer's QR tickets are emailed and ready to download.", "success"],
    rejected: ["The booking was cancelled.", "success"],
    saved: ["Zelle / Venmo details saved.", "success"],
    invalid: ["Check the Zelle / Venmo details and try again.", "error"],
    soldout: ["Not enough seats left to approve that order. Add seats under Ticket types, or refund the buyer and cancel it.", "error"],
  };

  const paymentsPanel = claimGroups.length ? (
    <Card>
      <h2 id="offline-payments" className="scroll-mt-36 text-lg font-bold">
        Zelle / Venmo payments to approve ({claimGroups.length})
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Check your Zelle or Venmo account. Tick yes only when the money is there; the
        buyer gets their QR tickets right away.
      </p>
      <ul className="mt-3 space-y-3">
        {claimGroups.map(([payGroup, group]) => {
          const first = group.find((t) => t.id === payGroup) ?? group[0];
          const due = group.reduce((sum, t) => sum + t.amountMinor, 0);
          const claimed = first.paidClaimMinor ?? 0;
          return (
            <li key={payGroup} className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm">
              <p className="font-bold text-slate-900">
                {first.buyerName} · {offlineMethodLabel(first.provider)}{" "}
                {formatMinor(claimed, first.currency)}
                {claimed !== due ? (
                  <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                    Order total {formatMinor(due, first.currency)}
                  </span>
                ) : null}
              </p>
              <p className="break-all text-slate-600">
                {first.buyerEmail}
                {first.buyerPhone ? ` · ${first.buyerPhone}` : ""} · {first.event.title}
              </p>
              <p className="text-slate-700">
                {group.map((t) => `${t.quantity} × ${t.tier?.name ?? "Ticket"}`).join(", ")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <form action={approveOfflinePaymentAction}>
                  <input type="hidden" name="payGroup" value={payGroup} />
                  <label className="flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white">
                    <input type="checkbox" required />
                    <button type="submit">Yes, received: send tickets</button>
                  </label>
                </form>
                <form action={rejectOfflinePaymentAction}>
                  <input type="hidden" name="payGroup" value={payGroup} />
                  <button
                    type="submit"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50"
                  >
                    Not received: cancel
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  ) : null;

  const ticketsPanel = (
    <Card>
      <h2 className="mb-3 text-lg font-bold">Tickets you booked</h2>
      {tickets.length ? (
        <ul className="divide-y divide-slate-100">
          {tickets.map((ticket) => (
            <li
              key={ticket.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            >
              <div className="min-w-0 break-words">
                <p className="font-medium">{ticket.event.title}</p>
                <p className="text-sm text-slate-500">
                  {formatEventDate(
                    ticket.event.startsAt,
                    ticket.event.timeZone,
                  )}{" "}
                  · {ticket.event.city} · {ticket.quantity}{" "}
                  {ticket.tier ? `${ticket.tier.name} ` : ""}ticket(s) ·{" "}
                  {ticket.amountMinor
                    ? formatMinor(ticket.amountMinor, ticket.currency)
                    : "Free"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                <Badge
                  tone={ticket.status === "CONFIRMED" ? "green" : "amber"}
                >
                  {ticket.status}
                </Badge>
                <Link
                  href={`/tickets/${ticket.code}`}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                >
                  View QR
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No tickets yet"
          body="Browse events and book your first seat."
        />
      )}
    </Card>
  );

  const eventsPanel = (
    <Card>
      <h2 className="mb-3 text-lg font-bold">Events you organise</h2>
      {events.length ? (
        <ul className="divide-y divide-slate-100">
          {events.map((event) => (
            <OrganisedEventRow
              key={event.id}
              offlinePayConfigured={Boolean(event.zelleTo || event.venmoHandle)}
              tiersCount={event.tiers.length}
              header={
                <>
                  <Link
                    href={`/events/${event.slug}`}
                    className="font-medium text-indigo-600"
                  >
                    {event.title}
                  </Link>
                  {event.sourceId ? null : (
                    <Link
                      href={`/events/${event.slug}/edit`}
                      className="ml-2 text-sm font-semibold text-slate-600 hover:underline"
                    >
                      ✏️ Edit
                    </Link>
                  )}
                  {canManageAllEvents ? (
                    <Link
                      href={`/admin/events/${event.id}#ticket-buyers`}
                      className="ml-2 text-sm font-semibold text-emerald-700 hover:underline"
                    >
                      🎟️ View buyers
                    </Link>
                  ) : null}
                  <p className="text-sm text-slate-500">
                    {formatEventDate(event.startsAt, event.timeZone)} ·{" "}
                    {event.seatsBooked}/{event.seatsTotal} booked ·{" "}
                    {seatsLeft(event)} left · {event._count.tickets} bookings
                  </p>
                </>
              }
              actions={
                <>
                  <Badge
                    tone={
                      event.status === "APPROVED"
                        ? "green"
                        : event.status === "PENDING"
                          ? "amber"
                          : "red"
                    }
                  >
                    {event.status}
                  </Badge>
                  {event.status !== "REJECTED" ? (
                    <form action={cancelEventAction}>
                      <input type="hidden" name="id" value={event.id} />
                      <button
                        type="submit"
                        className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : null}
                </>
              }
              offlinePayContent={
                <form
                  action={saveOfflinePayAction}
                  className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm"
                >
                  <p className="basis-full text-xs text-slate-500">
                    Optional; buyers pay you directly and you approve each order.
                  </p>
                  <input type="hidden" name="eventId" value={event.id} />
                  <label className="grow">
                    <span className="block text-xs font-semibold text-slate-600">Zelle phone or email</span>
                    <input name="zelleTo" defaultValue={event.zelleTo ?? ""} maxLength={80} placeholder="732-555-0100" className="w-full rounded-lg border border-slate-300 px-2 py-1.5" />
                  </label>
                  <label className="grow">
                    <span className="block text-xs font-semibold text-slate-600">Name on Zelle (for the QR)</span>
                    <input name="zelleName" defaultValue={event.zelleName ?? ""} maxLength={40} placeholder="ANIL" className="w-full rounded-lg border border-slate-300 px-2 py-1.5" />
                  </label>
                  <label className="grow">
                    <span className="block text-xs font-semibold text-slate-600">Venmo handle</span>
                    <input name="venmoHandle" defaultValue={event.venmoHandle ?? ""} maxLength={40} placeholder="@yourname" className="w-full rounded-lg border border-slate-300 px-2 py-1.5" />
                  </label>
                  <label className="grow">
                    <span className="block text-xs font-semibold text-slate-600">Buyers confirm with</span>
                    <input name="payContacts" defaultValue={event.payContacts ?? ""} maxLength={80} placeholder="Rachna or Anil" className="w-full rounded-lg border border-slate-300 px-2 py-1.5" />
                  </label>
                  <button type="submit" className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white">
                    Save
                  </button>
                </form>
              }
              ticketTypesContent={
                <TicketTypesForm
                  eventId={event.id}
                  currency={event.currency}
                  timeZone={event.timeZone || LEGACY_EVENT_ZONE}
                  needsPayoutTerms={!event.payoutTermsAt}
                  tiers={event.tiers.map((tier) => {
                    const zone = event.timeZone || LEGACY_EVENT_ZONE;
                    const startParts = splitSaleWindow(tier.salesStart, zone, "start");
                    const endParts = splitSaleWindow(tier.salesEnd, zone, "end");
                    return {
                      id: tier.id,
                      name: tier.name,
                      price: tier.price,
                      seatsTotal: tier.seatsTotal,
                      seatsBooked: tier.seatsBooked,
                      salesStartDate: startParts.date,
                      salesStartTime: startParts.time,
                      salesEndDate: endParts.date,
                      salesEndTime: endParts.time,
                      saleStatusLabel: tierWindowLabel(tier, zone),
                      saleEnded: Boolean(tier.salesEnd && tier.salesEnd <= new Date()),
                      soldOut: tier.soldOut,
                      hidden: tier.hidden,
                      kind: tier.kind,
                    };
                  })}
                />
              }
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No events yet"
          body="Publishing an event is free."
        />
      )}
    </Card>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My tickets &amp; events 🎟️</h1>
        <LinkButton href="/events/new">Post an event</LinkButton>
      </div>

      {searchParams.pay && payNotice[searchParams.pay] ? (
        <Alert tone={payNotice[searchParams.pay][1]}>{payNotice[searchParams.pay][0]}</Alert>
      ) : null}

      {searchParams.booked ? (
        <Alert tone="success">
          🎉 You&apos;re in! Each ticket type has its own QR code below, and we
          emailed them all to you.
        </Alert>
      ) : null}

      <TicketsDashboardTabs
        key={searchParams.tab ?? ""}
        paymentsCount={claimGroups.length}
        ticketsCount={tickets.length}
        eventsCount={events.length}
        defaultTab={
          searchParams.booked
            ? "tickets"
            : searchParams.tab === "events"
              ? "events"
              : undefined
        }
        paymentsPanel={paymentsPanel}
        ticketsPanel={ticketsPanel}
        eventsPanel={eventsPanel}
      />

      {ticketOffers.length ? (
        <Card>
          <h2 id="ticket-offers" className="scroll-mt-36 text-lg font-bold">
            Ticket price offers ({pendingOffers.length} pending)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Buyers can submit their own price offer on your event page. Confirm, counter with a new amount, or decline —
            the buyer is emailed automatically.
          </p>
          <ul className="mt-3 divide-y divide-slate-100">
            {ticketOffers.map((offer) => (
              <li key={offer.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold text-slate-900">
                    {offer.name}{" "}
                    <span className="font-normal text-slate-500">
                      ({offer.email}
                      {offer.phone ? ` · ${offer.phone}` : ""})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600">
                    <Link href={`/events/${offer.event.slug}`} className="font-semibold text-indigo-600 hover:underline">
                      {offer.event.title}
                    </Link>{" "}
                    · {offer.itemsSummary}
                  </p>
                  <p className="text-xs text-slate-700">
                    List: <span className="line-through">{formatMinor(offer.listTotalMinor, offer.currency)}</span> ·{" "}
                    <strong>Offered: {formatMinor(offer.offeredMinor, offer.currency)}</strong>
                    {offer.counterMinor ? (
                      <> · <strong className="text-indigo-700">Counter: {formatMinor(offer.counterMinor, offer.currency)}</strong></>
                    ) : null}
                  </p>
                  {offer.notes ? <p className="text-xs italic text-slate-500">&ldquo;{offer.notes}&rdquo;</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      offer.status === "CONFIRMED"
                        ? "green"
                        : offer.status === "COUNTERED"
                          ? "amber"
                          : offer.status === "DECLINED"
                            ? "red"
                            : "slate"
                    }
                  >
                    {offer.status}
                  </Badge>
                  <form action={respondToTicketOfferAction}>
                    <input type="hidden" name="offerId" value={offer.id} />
                    <input type="hidden" name="decision" value="CONFIRMED" />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Confirm
                    </button>
                  </form>
                  <form action={respondToTicketOfferAction} className="flex items-center gap-1">
                    <input type="hidden" name="offerId" value={offer.id} />
                    <input type="hidden" name="decision" value="COUNTERED" />
                    <input
                      type="number"
                      name="counterAmount"
                      min="1"
                      step="1"
                      required
                      placeholder="Counter $"
                      className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-lg border border-indigo-600 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                    >
                      Counter
                    </button>
                  </form>
                  <form action={respondToTicketOfferAction}>
                    <input type="hidden" name="offerId" value={offer.id} />
                    <input type="hidden" name="decision" value="DECLINED" />
                    <button
                      type="submit"
                      className="rounded-lg border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Decline
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
