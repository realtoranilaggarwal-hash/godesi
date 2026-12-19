"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { approveOfflineGroup } from "@/lib/offlinePay";
import { releaseAssignedBalconyReservations } from "@/lib/events";

/**
 * Door check-in by the event organiser or an admin. Only the first scan sets
 * checkedInAt; a second one comes back as a duplicate so a reused QR is caught.
 */
export async function checkInTicketAction(formData: FormData) {
  const user = await requireUser();
  const code = String(formData.get("code") ?? "").trim();
  const ticket = await db.ticket.findUnique({
    where: { code },
    select: { id: true, status: true, event: { select: { organizerId: true } } },
  });
  if (!ticket) redirect("/dashboard/tickets");
  const page = `/tickets/${encodeURIComponent(code)}`;
  if (user.role !== "ADMIN" && user.id !== ticket.event.organizerId) redirect(page);
  if (ticket.status !== "CONFIRMED") redirect(page);

  const claimed = await db.ticket.updateMany({
    where: { id: ticket.id, status: "CONFIRMED", checkedInAt: null },
    data: { checkedInAt: new Date() },
  });
  redirect(`${page}?checkin=${claimed.count ? "done" : "duplicate"}`);
}

async function organiserPayGroup(formData: FormData) {
  const user = await requireUser();
  const payGroup = String(formData.get("payGroup") ?? "").trim();
  const ticket = payGroup
    ? await db.ticket.findUnique({
        where: { id: payGroup },
        select: { payGroup: true, event: { select: { organizerId: true } } },
      })
    : null;
  if (
    !ticket ||
    ticket.payGroup !== payGroup ||
    (ticket.event.organizerId !== user.id && !can(user, "events"))
  ) {
    redirect("/dashboard/tickets");
  }
  return payGroup;
}

/** Organiser confirms a Zelle/Venmo payment arrived: the buyer's QR tickets are issued and emailed. */
export async function approveOfflinePaymentAction(formData: FormData) {
  const payGroup = await organiserPayGroup(formData);
  const result = await approveOfflineGroup(payGroup);
  revalidatePath("/dashboard/tickets");
  redirect(
    `/dashboard/tickets?pay=${result.soldOut ? "soldout" : "approved"}#offline-payments`,
  );
}

/** The money never arrived: cancel the pending tickets so they don't hold the order open. */
export async function rejectOfflinePaymentAction(formData: FormData) {
  const payGroup = await organiserPayGroup(formData);
  const pending = await db.ticket.findMany({
    where: { payGroup, status: "PENDING" },
    select: { id: true },
  });
  await releaseAssignedBalconyReservations(pending.map((ticket) => ticket.id));
  await db.ticket.updateMany({
    where: { payGroup, status: "PENDING" },
    data: { status: "CANCELLED" },
  });
  revalidatePath("/dashboard/tickets");
  redirect("/dashboard/tickets?pay=rejected#offline-payments");
}

const offlineSettingsSchema = z.object({
  eventId: z.string().min(1),
  zelleTo: z.string().trim().max(80),
  zelleName: z.string().trim().max(40),
  venmoHandle: z.string().trim().max(40),
  payContacts: z.string().trim().max(80),
});

/** Zelle number/email, Venmo handle and contact names shown at checkout for one event. */
export async function saveOfflinePayAction(formData: FormData) {
  const user = await requireUser();
  const parsed = offlineSettingsSchema.safeParse({
    eventId: formData.get("eventId") ?? "",
    zelleTo: formData.get("zelleTo") ?? "",
    zelleName: formData.get("zelleName") ?? "",
    venmoHandle: formData.get("venmoHandle") ?? "",
    payContacts: formData.get("payContacts") ?? "",
  });
  if (!parsed.success) redirect("/dashboard/tickets?pay=invalid#offline-payments");
  const event = await db.event.findUnique({
    where: { id: parsed.data.eventId },
    select: { id: true, slug: true, organizerId: true },
  });
  if (!event || (event.organizerId !== user.id && !can(user, "events"))) {
    redirect("/dashboard/tickets");
  }
  const venmo = parsed.data.venmoHandle.replace(/^@*/, "");
  await db.event.update({
    where: { id: event.id },
    data: {
      zelleTo: parsed.data.zelleTo || null,
      zelleName: parsed.data.zelleName || null,
      venmoHandle: venmo ? `@${venmo}` : null,
      payContacts: parsed.data.payContacts || null,
    },
  });
  revalidatePath("/dashboard/tickets");
  revalidatePath(`/events/${event.slug}`);
  redirect("/dashboard/tickets?pay=saved#offline-payments");
}

/**
 * The holder cancels a free booking before the event starts; the seats go back
 * on sale. Paid bookings need a refund, so they go through the organiser.
 */
export async function cancelMyTicketAction(formData: FormData) {
  const user = await requireUser();
  const code = String(formData.get("code") ?? "");
  const ticket = await db.ticket.findUnique({
    where: { code },
    include: {
      event: { select: { slug: true, startsAt: true } },
      tier: { select: { kind: true } },
    },
  });
  if (!ticket || ticket.userId !== user.id) redirect("/dashboard/tickets");
  if (
    ticket.status !== "CONFIRMED" ||
    ticket.checkedInAt ||
    ticket.amountMinor > 0 ||
    ticket.event.startsAt.getTime() < Date.now()
  ) {
    redirect(`/tickets/${code}`);
  }

  await db.$transaction(async (tx) => {
    const claimed = await tx.ticket.updateMany({
      where: { id: ticket.id, status: "CONFIRMED", checkedInAt: null },
      data: { status: "CANCELLED" },
    });
    if (!claimed.count) return;
    if (ticket.tier?.kind !== "SPONSOR") {
      await tx.event.update({
        where: { id: ticket.eventId },
        data: { seatsBooked: { decrement: ticket.quantity } },
      });
    }
    if (ticket.tierId) {
      await tx.ticketTier.update({
        where: { id: ticket.tierId },
        data: { seatsBooked: { decrement: ticket.quantity } },
      });
    }
  });
  revalidatePath(`/events/${ticket.event.slug}`);
  redirect(`/tickets/${code}?cancelled=1`);
}
