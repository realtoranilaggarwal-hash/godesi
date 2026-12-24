"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { emailEnabled, sendEmail, shell } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { type ActionState } from "@/lib/actions";
import { SITE } from "@/lib/site";
import { effectivePlan } from "@/lib/plans";
import {
  createLeadUnlockToken,
  DEFAULT_BUSINESS_LEAD_PRICE_USD,
} from "@/lib/leadMonetization";

const leadSchema = z
  .object({
    slug: z.string().min(1).max(140),
    name: z.string().trim().min(2, "Tell us your name").max(80),
    phone: z.string().trim().max(30).optional(),
    email: z
      .string()
      .trim()
      .email("Enter a real email or leave it blank")
      .max(120)
      .optional()
      .or(z.literal("")),
    note: z.string().trim().max(500).optional(),
    /** Honeypot — real visitors never fill this in. */
    company: z.string().max(0).optional(),
  })
  .refine((d) => (d.phone ?? "").length > 0 || (d.email ?? "").length > 0, {
    message: "Leave a phone or email so they can reach you",
  });

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function shareCardLeadAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = leadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  }

  const { slug, name, phone, email, note, company } = parsed.data;
  // Bots that filled the honeypot get a silent success so they move on.
  if (company) return { success: "Done — they have your details." };

  const business = await db.business.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      city: true,
      status: true,
      ownerId: true,
      featured: true,
      publicEmail: true,
      phone: true,
      owner: { select: { email: true, name: true, plan: true, planExpiresAt: true } },
    },
  });
  if (!business || business.status !== "APPROVED") {
    return { error: "This card is not available right now" };
  }

  const isPaidOwner = Boolean(
    business.ownerId &&
      business.owner &&
      (business.featured || effectivePlan(business.owner) !== "FREE"),
  );
  const unlockToken = isPaidOwner ? null : createLeadUnlockToken();

  await db.cardLead.create({
    data: {
      businessId: business.id,
      name,
      phone: phone || null,
      email: email || null,
      note: note || null,
      unlockToken,
      unlockPriceUsd: DEFAULT_BUSINESS_LEAD_PRICE_USD,
      unlockedAt: isPaidOwner ? new Date() : null,
    },
  });

  if (emailEnabled()) {
    if (isPaidOwner && business.owner?.email) {
      await sendEmail({
        to: business.owner.email,
        subject: `New lead for ${business.name} on Godesi`,
        html: shell(
          `New lead for ${escape(business.name)}`,
          `<p><strong>${escape(name)}</strong> shared their details from your digital card:</p>
           <p>${phone ? `📞 ${escape(phone)}<br>` : ""}${
             email ? `✉️ ${escape(email)}<br>` : ""
           }${note ? `💬 ${escape(note)}` : ""}</p>
           <p><a href="${siteUrl()}/dashboard/card-leads">See all your card leads →</a></p>`,
        ),
      });
    } else {
      const unlockUrl = unlockToken ? `${siteUrl()}/leads/unlock/${unlockToken}` : `${siteUrl()}/admin/unclaimed-leads`;
      await sendEmail({
        to: SITE.supportEmail,
        subject: `[UNCLAIMED LEAD] ${business.name} (${business.city}) — ${name}`,
        html: shell(
          `Unclaimed business lead: ${escape(business.name)}`,
          `<p style="margin:0 0 10px"><strong>${escape(name)}</strong> inquired about <strong>${escape(business.name)}</strong> (${escape(business.city)}). Because this business has not claimed a paid package yet, the lead came to GoDesi.</p>
           <p style="margin:0 0 12px">${phone ? `📞 ${escape(phone)}<br>` : ""}${
             email ? `✉️ ${escape(email)}<br>` : ""
           }${note ? `💬 ${escape(note)}` : ""}</p>
           <p style="margin:0 0 10px;padding:10px 12px;background:#fef3c7;border-radius:8px;font-size:13px;color:#92400e">
             <strong>Sell this lead ($${DEFAULT_BUSINESS_LEAD_PRICE_USD}) or pitch Claim Package:</strong><br/>
             Unlock link to send business: <a href="${unlockUrl}">${unlockUrl}</a><br/>
             ${business.publicEmail ? `Suggested business email: ${escape(business.publicEmail)}<br/>` : ""}
             ${business.phone ? `Business phone: ${escape(business.phone)}<br/>` : ""}
             <a href="${siteUrl()}/admin/unclaimed-leads">Manage in Unclaimed Leads Desk →</a>
           </p>`,
        ),
      });
    }
  }

  return { success: `Done — your inquiry for ${business.name} has been received.` };
}
