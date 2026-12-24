"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { type ActionState, fieldError } from "@/lib/actions";
import { emailEnabled, escapeHtml, sendEmail, shell } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import { invalidateDirectory } from "@/lib/cache";
import {
  claimPackageSummary,
  createLeadUnlockToken,
  maskEmail,
  maskName,
  maskPhone,
} from "@/lib/leadMonetization";
import { venueSeoPath } from "@/lib/venueMarketplace";

const unlockCheckoutSchema = z.object({
  token: z.string().trim().min(8).max(80),
  buyerName: z.string().trim().min(2, "Enter your name").max(100),
  buyerEmail: z.string().trim().email("Enter a valid email to receive the lead").max(160),
});

/** Starts a one-time Stripe Checkout to unlock a single unclaimed Business or Venue lead. */
export async function startLeadUnlockCheckoutAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = unlockCheckoutSchema.safeParse({
    token: formData.get("token"),
    buyerName: formData.get("buyerName"),
    buyerEmail: formData.get("buyerEmail"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  }
  if (!stripeEnabled()) {
    return { error: "Card payments are temporarily unavailable — please call 732-877-8585." };
  }

  const { token, buyerName, buyerEmail } = parsed.data;

  const [venueLead, businessLead] = await Promise.all([
    db.venueBooking.findUnique({
      where: { unlockToken: token },
      include: { venue: { select: { name: true, city: true, state: true } } },
    }),
    db.cardLead.findUnique({
      where: { unlockToken: token },
      include: { business: { select: { name: true, city: true } } },
    }),
  ]);

  if (!venueLead && !businessLead) {
    return { error: "This lead unlock link is invalid or expired." };
  }

  if (venueLead?.unlockedAt || businessLead?.unlockedAt) {
    redirect(`/leads/unlock/${token}`);
  }

  const leadKind = venueLead ? "venue" : "business";
  const leadId = venueLead ? venueLead.id : businessLead!.id;
  const priceUsd = Math.max(5, venueLead ? venueLead.unlockPriceUsd : businessLead!.unlockPriceUsd);
  const title = venueLead
    ? `Unlock Venue Lead — ${venueLead.venue.name} (${venueLead.venue.city})`
    : `Unlock Customer Lead — ${businessLead!.business.name} (${businessLead!.business.city})`;
  const description = venueLead
    ? `Full customer name, phone, email & event details (${venueLead.eventType ?? "Event"} on ${venueLead.eventDate.toISOString().slice(0, 10)}).`
    : `Full customer name, phone, email & inquiry details for ${businessLead!.business.name}.`;

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: buyerEmail,
    metadata: {
      kind: "lead-unlock",
      leadKind,
      leadId,
      buyerName,
      buyerEmail,
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: priceUsd * 100,
          product_data: {
            name: title,
            description,
          },
        },
      },
    ],
    success_url: `${siteUrl()}/leads/unlock/${token}?paid=1`,
    cancel_url: `${siteUrl()}/leads/unlock/${token}`,
  });

  if (!session.url) {
    return { error: "Could not start Stripe Checkout. Please try again." };
  }
  redirect(session.url);
}

/** Admin updates the unlock price for a specific venue or business lead. */
export async function adminUpdateLeadPriceAction(formData: FormData) {
  await requireRole("ADMIN");
  const kind = String(formData.get("kind") ?? "");
  const id = String(formData.get("id") ?? "");
  const rawPrice = Number.parseInt(String(formData.get("priceUsd") ?? ""), 10);
  if (!id || !Number.isFinite(rawPrice)) return;
  const priceUsd = Math.min(500, Math.max(5, rawPrice));

  if (kind === "venue") {
    const existing = await db.venueBooking.findUnique({ where: { id }, select: { unlockToken: true } });
    await db.venueBooking.update({
      where: { id },
      data: {
        unlockPriceUsd: priceUsd,
        ...(existing?.unlockToken ? {} : { unlockToken: createLeadUnlockToken() }),
      },
    });
  } else if (kind === "business") {
    const existing = await db.cardLead.findUnique({ where: { id }, select: { unlockToken: true } });
    await db.cardLead.update({
      where: { id },
      data: {
        unlockPriceUsd: priceUsd,
        ...(existing?.unlockToken ? {} : { unlockToken: createLeadUnlockToken() }),
      },
    });
  }
  revalidatePath("/admin/unclaimed-leads");
}

const teaserSchema = z.object({
  kind: z.enum(["venue", "business"]),
  id: z.string().min(1),
  toEmail: z.string().trim().email("Enter a valid business email"),
});

/** Admin emails a masked lead teaser + Unlock & Claim links to the unclaimed business/venue. */
export async function adminSendLeadTeaserEmailAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await requireRole("ADMIN");
    const parsed = teaserSchema.safeParse({
      kind: formData.get("kind"),
      id: formData.get("id"),
      toEmail: formData.get("toEmail"),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Check the email address." };
    }
    if (!emailEnabled()) {
      return { error: "Email sending is not configured." };
    }

    const pkg = claimPackageSummary();
    if (parsed.data.kind === "venue") {
      const lead = await db.venueBooking.findUnique({
        where: { id: parsed.data.id },
        include: { venue: { select: { id: true, name: true, city: true, state: true, slug: true, stateSlug: true, citySlug: true } } },
      });
      if (!lead) return { error: "Lead not found." };
      const token = lead.unlockToken ?? createLeadUnlockToken();
      if (!lead.unlockToken) {
        await db.venueBooking.update({ where: { id: lead.id }, data: { unlockToken: token } });
      }
      const unlockUrl = `${siteUrl()}/leads/unlock/${token}`;
      const claimUrl = `${siteUrl()}${venueSeoPath(lead.venue)}#claim`;

      await sendEmail({
        to: parsed.data.toEmail,
        subject: `New customer inquiry for ${lead.venue.name} on GoDesi.com`,
        html: shell(
          `You have a new event inquiry for ${escapeHtml(lead.venue.name)}`,
          `<p style="margin:0 0 12px">A customer just requested a quote for <strong>${escapeHtml(lead.venue.name)}</strong> (${escapeHtml(lead.venue.city)}${lead.venue.state ? `, ${escapeHtml(lead.venue.state)}` : ""}) on <strong>GoDesi.com</strong>.</p>
          <div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;margin:0 0 14px;font-size:14px">
            <strong>Inquiry Preview (Contact Locked)</strong><br/>
            Event Date: <strong>${lead.eventDate.toISOString().slice(0, 10)}</strong><br/>
            ${lead.eventType ? `Event Type: <strong>${escapeHtml(lead.eventType)}</strong><br/>` : ""}
            ${lead.guestCount ? `Estimated Guests: <strong>${lead.guestCount}</strong><br/>` : ""}
            ${lead.hall ? `Hall Requested: <strong>${escapeHtml(lead.hall)}</strong><br/>` : ""}
            Customer: ${escapeHtml(maskName(lead.name))} · ${escapeHtml(maskPhone(lead.phone))} · ${escapeHtml(maskEmail(lead.email))}
          </div>
          <p style="margin:0 0 12px"><strong>Two ways to get this customer:</strong></p>
          <p style="margin:0 0 10px"><a href="${unlockUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">1. Unlock This Lead ($${lead.unlockPriceUsd}) →</a></p>
          <p style="margin:0 0 14px"><a href="${claimUrl}" style="display:inline-block;background:#d97706;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">2. Claim ${escapeHtml(lead.venue.name)} + Marketing Package ($${pkg.priceUsd}) — Get All Future Leads Direct →</a></p>
          <p style="margin:0;font-size:12px;color:#64748b">GoDesi.com — Marketing &amp; lead generation for South Asian venues and businesses across the USA.</p>`,
        ),
      });
      return { success: `Teaser sent to ${parsed.data.toEmail}` };
    }

    const lead = await db.cardLead.findUnique({
      where: { id: parsed.data.id },
      include: { business: { select: { name: true, city: true, slug: true } } },
    });
    if (!lead) return { error: "Lead not found." };
    const token = lead.unlockToken ?? createLeadUnlockToken();
    if (!lead.unlockToken) {
      await db.cardLead.update({ where: { id: lead.id }, data: { unlockToken: token } });
    }
    const unlockUrl = `${siteUrl()}/leads/unlock/${token}`;
    const claimUrl = `${siteUrl()}/business/${lead.business.slug}#claim`;

    await sendEmail({
      to: parsed.data.toEmail,
      subject: `New customer lead for ${lead.business.name} on GoDesi.com`,
      html: shell(
        `You have a new customer inquiry for ${escapeHtml(lead.business.name)}`,
        `<p style="margin:0 0 12px">A visitor just inquired about <strong>${escapeHtml(lead.business.name)}</strong> (${escapeHtml(lead.business.city)}) on <strong>GoDesi.com</strong>.</p>
        <div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;margin:0 0 14px;font-size:14px">
          <strong>Inquiry Preview (Contact Locked)</strong><br/>
          Customer: ${escapeHtml(maskName(lead.name))} · ${escapeHtml(maskPhone(lead.phone))} · ${escapeHtml(maskEmail(lead.email))}
          ${lead.note ? `<br/>Note: ${escapeHtml(lead.note.slice(0, 140))}` : ""}
        </div>
        <p style="margin:0 0 12px"><strong>Two ways to connect with this customer:</strong></p>
        <p style="margin:0 0 10px"><a href="${unlockUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">1. Unlock This Lead ($${lead.unlockPriceUsd}) →</a></p>
        <p style="margin:0 0 14px"><a href="${claimUrl}" style="display:inline-block;background:#d97706;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">2. Claim ${escapeHtml(lead.business.name)} + Marketing Package ($${pkg.priceUsd}) — Get All Future Leads Direct →</a></p>`,
      ),
    });
    return { success: `Teaser sent to ${parsed.data.toEmail}` };
  } catch (error) {
    return fieldError(error);
  }
}

/** Bulk-activates all unclaimed PENDING businesses and PENDING/DRAFT venues so they capture leads immediately. */
export async function adminBulkActivateUnclaimedAction(
  prevState: ActionState,
): Promise<ActionState> {
  void prevState;
  try {
    await requireRole("ADMIN");
    const [bizRes, venueRes] = await Promise.all([
      db.business.updateMany({
        where: { ownerId: null, status: "PENDING" },
        data: { status: "APPROVED" },
      }),
      db.venue.updateMany({
        where: { ownerId: null, status: { in: ["PENDING", "DRAFT"] } },
        data: { status: "ACTIVE", bookable: true },
      }),
    ]);

    invalidateDirectory();
    revalidatePath("/admin/unclaimed-leads");
    revalidatePath("/admin/venues");
    revalidatePath("/venues");
    return {
      success: `Activated ${bizRes.count} unclaimed business(es) and ${venueRes.count} unclaimed venue(s).`,
    };
  } catch (error) {
    return fieldError(error);
  }
}
