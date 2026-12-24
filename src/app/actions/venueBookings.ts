"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { type ActionState, fieldError } from "@/lib/actions";
import { escapeHtml, sendEmail, shell } from "@/lib/email";
import { SITE } from "@/lib/site";
import { siteUrl } from "@/lib/format";
import { venueHallPath, venuePath } from "@/lib/venues";
import {
  createLeadUnlockToken,
  DEFAULT_VENUE_LEAD_PRICE_USD,
} from "@/lib/leadMonetization";

const bookingSchema = z.object({
  venueId: z.string().min(1),
  hall: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => value || undefined),
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: z.string().trim().min(7, "Enter a phone or WhatsApp number").max(40),
  eventDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a preferred event date"),
  eventType: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => value || undefined),
  guestCount: z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      const n = Number.parseInt(value, 10);
      return Number.isFinite(n) && n > 0 ? Math.min(n, 50000) : undefined;
    }),
  notes: z
    .string()
    .trim()
    .max(1500)
    .optional()
    .transform((value) => value || undefined),
});

/** Saves a venue / hall booking inquiry and notifies the venue owner or GoDesi staff. */
export async function submitVenueBookingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    if (String(formData.get("company") ?? "").trim()) {
      return { success: "Booking inquiry received." };
    }

    const parsed = bookingSchema.safeParse({
      venueId: formData.get("venueId"),
      hall: formData.get("hall") ?? undefined,
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      eventDate: formData.get("eventDate"),
      eventType: formData.get("eventType") ?? undefined,
      guestCount: formData.get("guestCount") ?? undefined,
      notes: formData.get("notes") ?? undefined,
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Check the form." };
    }

    const venue = await db.venue.findUnique({
      where: { id: parsed.data.venueId },
      include: {
        owner: { select: { email: true, name: true } },
      },
    });
    if (!venue) return { error: "That venue no longer exists." };
    if (venue.status !== "ACTIVE" || !venue.bookable) {
      return { error: "This venue is not currently accepting booking inquiries." };
    }

    const eventDate = new Date(`${parsed.data.eventDate}T12:00:00Z`);
    if (Number.isNaN(eventDate.getTime())) {
      return { error: "Pick a valid event date." };
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const [recentByEmail, recentForVenue] = await Promise.all([
      db.venueBooking.count({
        where: {
          email: { equals: parsed.data.email, mode: "insensitive" },
          createdAt: { gte: oneHourAgo },
        },
      }),
      db.venueBooking.count({
        where: {
          venueId: venue.id,
          createdAt: { gte: oneHourAgo },
        },
      }),
    ]);
    if (recentByEmail >= 3 || recentForVenue >= 10) {
      return {
        error:
          "Too many booking inquiries recently. Please wait an hour or contact the venue directly.",
      };
    }

    const hall = parsed.data.hall ?? null;
    const isClaimed = Boolean(venue.ownerId);
    const unlockToken = isClaimed ? null : createLeadUnlockToken();

    await db.venueBooking.create({
      data: {
        venueId: venue.id,
        hall,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        eventDate,
        eventType: parsed.data.eventType ?? null,
        guestCount: parsed.data.guestCount ?? null,
        notes: parsed.data.notes ?? null,
        unlockToken,
        unlockPriceUsd: DEFAULT_VENUE_LEAD_PRICE_USD,
        unlockedAt: isClaimed ? new Date() : null,
      },
    });

    const pageUrl = `${siteUrl()}${hall ? venueHallPath(venue, hall) : venuePath(venue)}`;
    const venueLabel = hall ? `${hall} at ${venue.name}` : venue.name;
    // Only send directly to venue-configured recipients once ownership is verified.
    const recipient = isClaimed
      ? venue.bookingEmail || venue.owner?.email || SITE.supportEmail
      : SITE.supportEmail;

    const unlockUrl = unlockToken ? `${siteUrl()}/leads/unlock/${unlockToken}` : `${siteUrl()}/admin/unclaimed-leads`;
    const unclaimedNote = !isClaimed
      ? `<p style="margin:14px 0 0;padding:10px 12px;background:#fef3c7;border-radius:8px;font-size:13px;color:#92400e">
          <strong>Unclaimed venue ($${DEFAULT_VENUE_LEAD_PRICE_USD} lead):</strong> Send the unlock link to ${escapeHtml(venue.name)}${venue.bookingEmail ? ` (suggested email: ${escapeHtml(venue.bookingEmail)})` : ""}:<br/>
          <a href="${unlockUrl}">${unlockUrl}</a><br/>
          <a href="${siteUrl()}/admin/unclaimed-leads">Open Unclaimed Leads Desk →</a>
        </p>`
      : "";

    const html = shell(
      `New hall booking inquiry: ${escapeHtml(venueLabel)}`,
      `<p style="margin:0 0 12px">Someone requested to book <strong>${escapeHtml(venueLabel)}</strong> (${escapeHtml(venue.city)}${venue.state ? `, ${escapeHtml(venue.state)}` : ""}) on GoDesi.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        <tr><td style="padding:4px 0;color:#64748b;width:120px">Venue / Hall</td><td style="padding:4px 0"><strong>${escapeHtml(venueLabel)}</strong></td></tr>
        <tr><td style="padding:4px 0;color:#64748b">Event date</td><td style="padding:4px 0">${escapeHtml(parsed.data.eventDate)}</td></tr>
        ${parsed.data.eventType ? `<tr><td style="padding:4px 0;color:#64748b">Event type</td><td style="padding:4px 0">${escapeHtml(parsed.data.eventType)}</td></tr>` : ""}
        ${parsed.data.guestCount ? `<tr><td style="padding:4px 0;color:#64748b">Guests</td><td style="padding:4px 0">${parsed.data.guestCount}</td></tr>` : ""}
        <tr><td style="padding:4px 0;color:#64748b">Name</td><td style="padding:4px 0">${escapeHtml(parsed.data.name)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b">Email</td><td style="padding:4px 0"><a href="mailto:${escapeHtml(parsed.data.email)}">${escapeHtml(parsed.data.email)}</a></td></tr>
        <tr><td style="padding:4px 0;color:#64748b">Phone</td><td style="padding:4px 0"><a href="tel:${escapeHtml(parsed.data.phone)}">${escapeHtml(parsed.data.phone)}</a></td></tr>
      </table>
      ${parsed.data.notes ? `<p style="margin:12px 0 0;white-space:pre-line;background:#f8fafc;padding:10px 12px;border-radius:8px;font-size:14px">${escapeHtml(parsed.data.notes)}</p>` : ""}
      ${unclaimedNote}
      <p style="margin:16px 0 0"><a href="${pageUrl}" style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;padding:10px 16px;border-radius:10px;font-weight:700">View page on GoDesi →</a></p>`,
    );

    await sendEmail({
      to: recipient,
      subject: `Hall booking inquiry: ${venueLabel} (${parsed.data.eventDate})`,
      html,
      replyTo: SITE.alertsEmail || "godesibiz@gmail.com",
    });

    return {
      success: `Booking inquiry sent for ${venueLabel}! We've notified the venue team — they'll reach out at ${parsed.data.phone} or ${parsed.data.email}.`,
    };
  } catch (error) {
    return fieldError(error);
  }
}
