import { randomBytes } from "node:crypto";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { emailEnabled, escapeHtml, sendEmail, shell } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { SITE } from "@/lib/site";
import { partnerPackageFor } from "@/lib/partnerPackage";
import { venueSeoPath } from "@/lib/venueMarketplace";
import { invalidateDirectory } from "@/lib/cache";
import { weddingVendorJoined } from "@/lib/weddingLaunch";
import { syncFounderBrickLink } from "@/lib/memberBricks";

export const DEFAULT_VENUE_LEAD_PRICE_USD = 50;
export const DEFAULT_BUSINESS_LEAD_PRICE_USD = 35;

export function createLeadUnlockToken(): string {
  return randomBytes(16).toString("hex");
}

export function claimPackageSummary(now = new Date()) {
  return partnerPackageFor("starter", now);
}

export function maskName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Customer";
  if (parts.length === 1) return `${parts[0][0]}***`;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "Locked";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "•••-•••-••••";
  return `(•••) •••-${digits.slice(-4)}`;
}

export function maskEmail(email: string | null | undefined): string {
  if (!email || !email.includes("@")) return "Locked";
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}•••@${domain}`;
}

/** Called by Stripe webhook when a venue or business pays to unlock a single lead. */
export async function fulfillLeadUnlockPayment(session: Stripe.Checkout.Session) {
  const leadKind = session.metadata?.leadKind;
  const leadId = session.metadata?.leadId;
  if (!leadKind || !leadId) return;

  const buyerEmail =
    session.customer_details?.email ||
    session.customer_email ||
    session.metadata?.buyerEmail ||
    null;
  const buyerName =
    session.customer_details?.name || session.metadata?.buyerName || null;

  if (leadKind === "venue") {
    const lead = await db.venueBooking.findUnique({
      where: { id: leadId },
      include: { venue: { select: { id: true, name: true, city: true, state: true, slug: true, stateSlug: true, citySlug: true } } },
    });
    if (!lead || lead.stripeSessionId === session.id) return;

    await db.venueBooking.update({
      where: { id: lead.id },
      data: {
        unlockedAt: lead.unlockedAt ?? new Date(),
        unlockedByEmail: buyerEmail,
        unlockedByName: buyerName,
        stripeSessionId: session.id,
      },
    });

    if (emailEnabled()) {
      const unlockUrl = lead.unlockToken
        ? `${siteUrl()}/leads/unlock/${lead.unlockToken}`
        : `${siteUrl()}${venueSeoPath(lead.venue)}`;
      const venueLabel = lead.hall ? `${lead.hall} at ${lead.venue.name}` : lead.venue.name;
      const html = shell(
        `Lead unlocked: ${escapeHtml(venueLabel)}`,
        `<p style="margin:0 0 12px">Your GoDesi venue lead for <strong>${escapeHtml(venueLabel)}</strong> is now unlocked. Here are the customer's full contact details:</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          <tr><td style="padding:4px 0;color:#64748b;width:120px">Customer</td><td style="padding:4px 0"><strong>${escapeHtml(lead.name)}</strong></td></tr>
          <tr><td style="padding:4px 0;color:#64748b">Phone</td><td style="padding:4px 0"><a href="tel:${escapeHtml(lead.phone)}">${escapeHtml(lead.phone)}</a></td></tr>
          <tr><td style="padding:4px 0;color:#64748b">Email</td><td style="padding:4px 0"><a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a></td></tr>
          <tr><td style="padding:4px 0;color:#64748b">Event date</td><td style="padding:4px 0">${lead.eventDate.toISOString().slice(0, 10)}</td></tr>
          ${lead.eventType ? `<tr><td style="padding:4px 0;color:#64748b">Event type</td><td style="padding:4px 0">${escapeHtml(lead.eventType)}</td></tr>` : ""}
          ${lead.guestCount ? `<tr><td style="padding:4px 0;color:#64748b">Guests</td><td style="padding:4px 0">${lead.guestCount}</td></tr>` : ""}
          ${lead.notes ? `<tr><td style="padding:4px 0;color:#64748b;vertical-align:top">Notes</td><td style="padding:4px 0">${escapeHtml(lead.notes)}</td></tr>` : ""}
        </table>
        <p style="margin:14px 0 0"><a href="${unlockUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">View Unlocked Lead →</a></p>`,
      );
      if (buyerEmail) {
        await sendEmail({
          to: buyerEmail,
          subject: `Unlocked GoDesi Venue Lead — ${venueLabel}`,
          html,
        });
      }
      await sendEmail({
        to: SITE.supportEmail,
        subject: `[PAID LEAD $${Math.round((session.amount_total ?? 0) / 100)}] Venue Lead Unlocked — ${venueLabel}`,
        html,
      });
    }
    return;
  }

  if (leadKind === "business") {
    const lead = await db.cardLead.findUnique({
      where: { id: leadId },
      include: { business: { select: { name: true, city: true, slug: true } } },
    });
    if (!lead || lead.stripeSessionId === session.id) return;

    await db.cardLead.update({
      where: { id: lead.id },
      data: {
        unlockedAt: lead.unlockedAt ?? new Date(),
        unlockedByEmail: buyerEmail,
        unlockedByName: buyerName,
        stripeSessionId: session.id,
      },
    });

    if (emailEnabled()) {
      const unlockUrl = lead.unlockToken
        ? `${siteUrl()}/leads/unlock/${lead.unlockToken}`
        : `${siteUrl()}/business/${lead.business.slug}`;
      const html = shell(
        `Lead unlocked: ${escapeHtml(lead.business.name)}`,
        `<p style="margin:0 0 12px">Your GoDesi customer lead for <strong>${escapeHtml(lead.business.name)}</strong> is now unlocked:</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          <tr><td style="padding:4px 0;color:#64748b;width:120px">Customer</td><td style="padding:4px 0"><strong>${escapeHtml(lead.name)}</strong></td></tr>
          ${lead.phone ? `<tr><td style="padding:4px 0;color:#64748b">Phone</td><td style="padding:4px 0"><a href="tel:${escapeHtml(lead.phone)}">${escapeHtml(lead.phone)}</a></td></tr>` : ""}
          ${lead.email ? `<tr><td style="padding:4px 0;color:#64748b">Email</td><td style="padding:4px 0"><a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a></td></tr>` : ""}
          ${lead.note ? `<tr><td style="padding:4px 0;color:#64748b;vertical-align:top">Details</td><td style="padding:4px 0">${escapeHtml(lead.note)}</td></tr>` : ""}
        </table>
        <p style="margin:14px 0 0"><a href="${unlockUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">View Unlocked Lead →</a></p>`,
      );
      if (buyerEmail) {
        await sendEmail({
          to: buyerEmail,
          subject: `Unlocked GoDesi Lead — ${lead.business.name}`,
          html,
        });
      }
      await sendEmail({
        to: SITE.supportEmail,
        subject: `[PAID LEAD $${Math.round((session.amount_total ?? 0) / 100)}] Business Lead Unlocked — ${lead.business.name}`,
        html,
      });
    }
  }
}

/** Called by Stripe webhook when an owner pays the GoDesi Claim + Marketing Package. */
export async function fulfillPaidClaimPayment(session: Stripe.Checkout.Session) {
  const claimKind = session.metadata?.claimKind;
  const claimId = session.metadata?.claimId;
  if (!claimKind || !claimId) return;

  const paidAmountUsd = Math.round((session.amount_total ?? 0) / 100);
  const packageTier = session.metadata?.tier ?? "starter";
  const oneYearFromNow = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

  if (claimKind === "venue") {
    const claim = await db.venueClaim.findUnique({
      where: { id: claimId },
      include: {
        venue: { select: { id: true, name: true, slug: true, city: true, state: true, stateSlug: true, citySlug: true, ownerId: true } },
        user: { select: { id: true, email: true, name: true } },
      },
    });
    if (!claim || claim.stripeSessionId === session.id) return;

    await db.$transaction([
      db.venueClaim.update({
        where: { id: claim.id },
        data: {
          status: "APPROVED",
          paidAt: new Date(),
          paidAmountUsd,
          packageTier,
          stripeSessionId: session.id,
        },
      }),
      ...(!claim.venue.ownerId
        ? [
            db.venue.update({
              where: { id: claim.venue.id },
              data: {
                ownerId: claim.userId,
                claimedAt: new Date(),
                status: "ACTIVE",
                verified: true,
                featured: true,
                featuredRank: 2,
              },
            }),
            db.venueClaim.updateMany({
              where: { venueId: claim.venue.id, id: { not: claim.id }, status: "PENDING" },
              data: { status: "REJECTED" },
            }),
          ]
        : []),
      db.user.update({
        where: { id: claim.userId },
        data: { plan: "PREMIUM", planExpiresAt: oneYearFromNow },
      }),
    ]);

    if (emailEnabled()) {
      const dashUrl = `${siteUrl()}/venues/dashboard/${claim.venue.id}`;
      const html = shell(
        `Venue claimed & upgraded: ${escapeHtml(claim.venue.name)}`,
        `<p style="margin:0 0 12px">Welcome to GoDesi! Your payment ($${paidAmountUsd}) is confirmed and <strong>${escapeHtml(claim.venue.name)}</strong> is now verified, featured, and linked to your account.</p>
        <p style="margin:0 0 12px">All future customer inquiries for this venue will be sent directly to you with $0 per-lead fees.</p>
        <p><a href="${dashUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">Open Venue Dashboard →</a></p>`,
      );
      if (claim.user.email) {
        await sendEmail({ to: claim.user.email, subject: `Your venue ${claim.venue.name} is now live & featured on GoDesi`, html });
      }
      await sendEmail({
        to: SITE.supportEmail,
        subject: `[PAID VENUE CLAIM $${paidAmountUsd}] ${claim.venue.name} (${claim.user.email})`,
        html,
      });
    }
    return;
  }

  if (claimKind === "business") {
    const claim = await db.businessClaim.findUnique({
      where: { id: claimId },
      include: {
        business: { select: { id: true, name: true, slug: true, ownerId: true } },
        user: { select: { id: true, email: true, name: true } },
      },
    });
    if (!claim || claim.stripeSessionId === session.id) return;

    await db.$transaction([
      db.businessClaim.update({
        where: { id: claim.id },
        data: {
          status: "APPROVED",
          paidAt: new Date(),
          paidAmountUsd,
          packageTier,
          stripeSessionId: session.id,
        },
      }),
      ...(!claim.business.ownerId
        ? [
            db.business.update({
              where: { id: claim.business.id },
              data: {
                ownerId: claim.userId,
                status: "APPROVED",
                featured: true,
                featuredRank: 2,
                featuredUntil: oneYearFromNow,
              },
            }),
            db.businessClaim.updateMany({
              where: { businessId: claim.business.id, id: { not: claim.id }, status: "PENDING" },
              data: { status: "REJECTED" },
            }),
          ]
        : []),
      db.user.update({
        where: { id: claim.userId },
        data: { plan: "PREMIUM", planExpiresAt: oneYearFromNow },
      }),
    ]);

    invalidateDirectory();
    await weddingVendorJoined(claim.userId).catch(() => null);
    await syncFounderBrickLink(claim.userId).catch(() => null);

    if (emailEnabled()) {
      const pageUrl = `${siteUrl()}/business/${claim.business.slug}`;
      const html = shell(
        `Business claimed & upgraded: ${escapeHtml(claim.business.name)}`,
        `<p style="margin:0 0 12px">Welcome to GoDesi! Your payment ($${paidAmountUsd}) is confirmed and <strong>${escapeHtml(claim.business.name)}</strong> is now claimed, verified, and featured on GoDesi.</p>
        <p style="margin:0 0 12px">All future customer inquiries will go directly to you with $0 per-lead fees, and your phone/contact details are now live on your page.</p>
        <p><a href="${pageUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">View Your Business Page →</a></p>`,
      );
      if (claim.user.email) {
        await sendEmail({ to: claim.user.email, subject: `Your business ${claim.business.name} is now claimed & featured on GoDesi`, html });
      }
      await sendEmail({
        to: SITE.supportEmail,
        subject: `[PAID BUSINESS CLAIM $${paidAmountUsd}] ${claim.business.name} (${claim.user.email})`,
        html,
      });
    }
  }
}
