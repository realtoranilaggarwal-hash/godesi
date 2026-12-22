import { db } from "@/lib/db";
import { escapeHtml, sendEmail, shell, emailEnabled } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { canonicalEmail, inviteOptOutUrl } from "@/lib/invites";
import {
  PARTNER_PROMO_CODE,
  PARTNER_PROMO_LIMIT,
  PARTNER_PROMO_PRICES,
  nyeIsOn,
} from "@/lib/partnerPackage";
import { SITE } from "@/lib/site";

/**
 * Sponsorship outreach to local New Jersey vendors for the sold-out Grand New
 * Year's Eve Party at the Big Ball Room: email 1, then reminders on day 4 and
 * day 10. Recipients are enrolled from NJ `Business` (unclaimed, publicEmail)
 * and `Prospect` rows, deduplicated by canonical email. An address stops as
 * soon as it opts out, becomes a partner (`PartnerFollowUp`), or claims a
 * listing.
 */
export const NYE_VENDOR_CAMPAIGN = "nye-soldout-sponsors";
const DAY_MS = 24 * 60 * 60 * 1000;
/** Days after email 1 that each reminder goes out. */
const REMINDER_DAYS = [4, 10];
/** Resend's daily quota is shared with receipts and other daily emails. */
const DAILY_LIMIT = 30;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const NJ_CITY_TOKENS = [
  "edison",
  "iselin",
  "fords",
  "oak tree",
  "woodbridge",
  "metuchen",
  "piscataway",
  "south plainfield",
  "plainfield",
  "north brunswick",
  "east brunswick",
  "new brunswick",
  "south brunswick",
  "monroe",
  "plainsboro",
  "princeton",
  "jersey city",
  "hoboken",
  "newark",
  "parsippany",
  "colonia",
  "avenel",
  "rahway",
  "carteret",
  "perth amboy",
  "sayreville",
  "old bridge",
  "parlin",
  "kendall park",
  "somerset",
  "franklin park",
  "bridgewater",
  "freehold",
  "marlboro",
  "manalapan",
  "cherry hill",
  "voorhees",
] as const;

export function nyeVendorInviteEmail(step: number, email: string, businessName: string) {
  const rawName = businessName.trim() || "your business";
  const name = escapeHtml(rawName);
  const proposalUrl = `${siteUrl()}/advertise/proposal`;
  const promoCode = escapeHtml(PARTNER_PROMO_CODE);
  const starterPromoUsd = PARTNER_PROMO_PRICES.starter;
  const optOutUrl = inviteOptOutUrl(email);

  const subject =
    step === 0
      ? `Sold out: put ${rawName} in front of 1,500+ guests this New Year's Eve`
      : step === 1
        ? `Last chance: put ${rawName} in front of 1,500+ guests this New Year's Eve`
        : `Final call: New Year's Eve is almost here — sponsor with ${rawName}`;

  const footer = `<p style="margin:14px 0 0;font-size:12px;color:#94a3b8">You're receiving this because ${name} is listed as a local New Jersey business. You'll receive at most two short follow-ups. <a href="${optOutUrl}" style="color:#94a3b8">Never email me again</a>, or write to ${SITE.supportEmail}. ${escapeHtml(SITE.mailingAddress)}</p>`;

  if (step === 0) {
    const html = shell(
      "Sold out: reach 1,500+ guests this New Year's Eve",
      `<p style="margin:0 0 12px">Namaste! Our <b>Grand New Year's Eve Party at the Big Ball Room is officially sold out</b> with <b>600+ guests</b>. With four additional New Year's Eve parties happening at the same venue that night, your marketing reaches <b>~1,200–1,500 local guests</b> in one evening.</p>
       <p style="margin:0 0 12px">We still have a few sponsor spots open for <b>${name}</b>:</p>
       <div style="margin:0 0 14px;padding:14px 16px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc">
         <p style="margin:0 0 6px;font-size:15px"><b>$500 Starter Partnership</b> <span style="color:#e11d48;font-weight:700">(only $${starterPromoUsd} with code ${promoCode} for the first ${PARTNER_PROMO_LIMIT} partners)</span></p>
         <ul style="margin:0;padding-left:18px;color:#334155;line-height:1.55">
           <li>2 complimentary New Year's Eve party tickets</li>
           <li>Your banner displayed at the event</li>
           <li>12 months of marketing on GoDesi.com (800–1,000 daily visitors)</li>
           <li>Featured GoDesi business profile</li>
           <li>GoDesi Elite interview &amp; feature</li>
           <li>AI-enabled SEO website</li>
         </ul>
       </div>
       <div style="margin:0 0 14px;padding:14px 16px;border:1px solid #fde68a;border-radius:12px;background:#fffbeb">
         <p style="margin:0 0 6px;font-size:15px"><b>$2,000 Premium Partnership</b></p>
         <ul style="margin:0;padding-left:18px;color:#334155;line-height:1.55">
           <li>Everything in the Starter Partnership</li>
           <li>VIP table for 10 guests</li>
           <li>Your logo on the New Year's Eve supporters banner</li>
           <li>Personalized table placard</li>
           <li>Personalized 10% client discount code</li>
         </ul>
       </div>
       <p style="margin:0 0 14px;color:#334155">Don't need event tickets? We also have <b>introductory promotional options</b> without tickets — just ask and we'll tailor a spot for ${name}.</p>
       <p style="margin:0 0 16px"><a href="${proposalUrl}"
         style="display:inline-block;background:#e11d48;color:#fff;font-weight:800;padding:12px 18px;border-radius:12px;text-decoration:none">
         Pick a partnership package →</a></p>
       <p style="margin:0 0 12px;font-size:14px;color:#334155">Use promo code <b>${promoCode}</b> at <a href="${proposalUrl}" style="color:#4f46e5;font-weight:700">godesi.com/advertise/proposal</a> to get the Starter Partnership for <b>$${starterPromoUsd}</b> (first ${PARTNER_PROMO_LIMIT} partners).</p>
       <p style="margin:0 0 12px">Questions or want a ticket-free promo option? WhatsApp us at <a href="https://wa.me/17329837958" style="color:#16a34a;font-weight:700">(732) 983-7958</a> or reply to this email.</p>
       ${footer}`,
    );
    return { subject, html };
  }

  const urgency =
    step === 1
      ? `Last chance — New Year's Eve is almost here! Our Grand New Year's Eve Party at the Big Ball Room is sold out (600+ guests, and ~1,200–1,500 people across all five parties at the venue that night).`
      : `Final call — the party is right around the corner! Don't miss putting <b>${name}</b> in front of 1,200–1,500 local New Jersey guests at the sold-out Big Ball Room New Year's Eve celebration.`;

  const html = shell(
    step === 1 ? "Last chance: New Year's Eve is almost here" : "Final call: put your brand at our sold-out NYE party",
    `<p style="margin:0 0 12px">Namaste! ${urgency}</p>
     <p style="margin:0 0 12px;color:#334155">Lock in the <b>$500 Starter Partnership</b> for just <b>$${starterPromoUsd}</b> with promo code <b>${promoCode}</b> (first ${PARTNER_PROMO_LIMIT} partners — includes 2 tickets, event banner, 12 months on GoDesi.com, featured profile, Elite interview &amp; AI-enabled SEO website), upgrade to the <b>$2,000 Premium Partnership</b> (VIP table for 10, supporters banner logo, table placard &amp; 10% client discount code), or ask about our <b>introductory promotional options without tickets</b>.</p>
     <p style="margin:0 0 16px"><a href="${proposalUrl}"
       style="display:inline-block;background:#e11d48;color:#fff;font-weight:800;padding:12px 18px;border-radius:12px;text-decoration:none">
       Reserve ${name}'s spot →</a></p>
     <p style="margin:0 0 12px">WhatsApp us at <a href="https://wa.me/17329837958" style="color:#16a34a;font-weight:700">(732) 983-7958</a> or reply to this email to get your banner included before print cutoff.</p>
     ${footer}`,
  );
  return { subject, html };
}

/**
 * Enrolls NJ vendors from `db.business` (unclaimed, approved, with publicEmail)
 * and `db.prospect` (with email), deduplicated by canonical email, skipping
 * addresses already in this campaign or in `inviteOptOut`.
 */
async function enroll() {
  const [businesses, prospects, existingRows, optOutRows] = await Promise.all([
    db.business.findMany({
      where: {
        status: "APPROVED",
        ownerId: null,
        publicEmail: { not: null },
        OR: [
          { state: { equals: "NJ", mode: "insensitive" } },
          { state: { equals: "New Jersey", mode: "insensitive" } },
          {
            OR: [{ state: null }, { state: "" }],
            AND: [
              {
                OR: NJ_CITY_TOKENS.map((token) => ({
                  city: { contains: token, mode: "insensitive" as const },
                })),
              },
            ],
          },
        ],
      },
      select: { id: true, publicEmail: true },
      orderBy: { createdAt: "asc" },
    }),
    db.prospect.findMany({
      where: {
        email: { not: null },
        listedSlug: null,
        OR: [
          { state: { equals: "NJ", mode: "insensitive" } },
          { state: { equals: "New Jersey", mode: "insensitive" } },
          {
            OR: [{ state: null }, { state: "" }],
            AND: [
              {
                OR: NJ_CITY_TOKENS.flatMap((token) => [
                  { city: { contains: token, mode: "insensitive" as const } },
                  { address: { contains: token, mode: "insensitive" as const } },
                ]),
              },
            ],
          },
        ],
      },
      select: { email: true },
      orderBy: { createdAt: "asc" },
    }),
    db.localOutreach.findMany({
      where: { campaign: NYE_VENDOR_CAMPAIGN },
      select: { email: true },
    }),
    db.inviteOptOut.findMany({
      select: { emailCanonical: true },
    }),
  ]);

  const byEmail = new Map<string, string[]>();
  for (const row of businesses) {
    const email = canonicalEmail(row.publicEmail ?? "");
    if (!EMAIL_RE.test(email)) continue;
    byEmail.set(email, [...(byEmail.get(email) ?? []), row.id]);
  }
  for (const row of prospects) {
    const email = canonicalEmail(row.email ?? "");
    if (!EMAIL_RE.test(email)) continue;
    if (!byEmail.has(email)) {
      byEmail.set(email, []);
    }
  }

  const existing = new Set(existingRows.map((r) => r.email));
  const optedOut = new Set(optOutRows.map((r) => r.emailCanonical));
  const fresh = Array.from(byEmail).filter(
    ([email]) => !existing.has(email) && !optedOut.has(email),
  );

  if (fresh.length) {
    await db.localOutreach.createMany({
      data: fresh.map(([email, businessIds]) => ({
        campaign: NYE_VENDOR_CAMPAIGN,
        email,
        businessIds,
      })),
      skipDuplicates: true,
    });
  }
  return fresh.length;
}

/** Why this address should get no more emails, or null to keep going. */
async function stopReason(email: string, businessIds: string[]) {
  const optedOut = await db.inviteOptOut.findUnique({ where: { emailCanonical: email } });
  if (optedOut) return "unsubscribed";

  const partner = await db.partnerFollowUp.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (partner) return "partner";

  if (businessIds.length > 0) {
    const listings = await db.business.findMany({
      where: { id: { in: businessIds } },
      select: {
        ownerId: true,
        featuredUntil: true,
        status: true,
        claims: { where: { status: { in: ["PENDING", "APPROVED"] } }, select: { id: true } },
      },
    });
    if (listings.some((b) => b.ownerId || b.claims.length)) return "claimed";
    if (listings.some((b) => b.featuredUntil && b.featuredUntil > new Date())) return "paid";
    if (!listings.some((b) => b.status === "APPROVED")) return "removed";
  }

  const claimedByEmail = await db.business.findFirst({
    where: {
      publicEmail: { equals: email, mode: "insensitive" },
      OR: [
        { ownerId: { not: null } },
        { claims: { some: { status: { in: ["PENDING", "APPROVED"] } } } },
      ],
    },
    select: { id: true },
  });
  if (claimedByEmail) return "claimed";

  const listedProspect = await db.prospect.findFirst({
    where: {
      email: { equals: email, mode: "insensitive" },
      listedSlug: { not: null },
    },
    select: { id: true },
  });
  if (listedProspect) return "claimed";

  return null;
}

async function resolveVendorName(email: string, businessIds: string[]) {
  if (businessIds.length > 0) {
    const business = await db.business.findFirst({
      where: { id: { in: businessIds }, status: "APPROVED", ownerId: null },
      select: { name: true },
      orderBy: { createdAt: "asc" },
    });
    if (business?.name) return business.name;
  }
  const prospect = await db.prospect.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { name: true },
    orderBy: { createdAt: "asc" },
  });
  return prospect?.name ?? "your business";
}

/** Daily: reminders that are due first, then new addresses, up to the daily limit. */
export async function sendNyeVendorInvites(limit = DAILY_LIMIT) {
  if (!nyeIsOn()) return { enrolled: 0, sent: 0, stopped: 0, skipped: "event passed" };

  const enrolled = await enroll();
  if (!emailEnabled()) return { enrolled, sent: 0, stopped: 0, skipped: "email disabled" };

  const now = Date.now();
  const open = await db.localOutreach.findMany({
    where: { campaign: NYE_VENDOR_CAMPAIGN, stoppedAt: null },
    orderBy: { createdAt: "asc" },
  });
  const due = open
    .filter((row) => {
      if (row.step === 0) return true;
      const days = REMINDER_DAYS[row.step - 1];
      return (
        days !== undefined &&
        row.firstSentAt &&
        now >= row.firstSentAt.getTime() + days * DAY_MS
      );
    })
    .sort((a, b) => Number(a.step === 0) - Number(b.step === 0));

  let sent = 0;
  let stopped = 0;
  for (const row of due) {
    if (sent >= limit) break;
    const reason = await stopReason(row.email, row.businessIds);
    if (reason) {
      await db.localOutreach.update({
        where: { id: row.id },
        data: { stoppedAt: new Date(), stopReason: reason },
      });
      stopped += 1;
      continue;
    }

    const vendorName = await resolveVendorName(row.email, row.businessIds);
    const { subject, html } = nyeVendorInviteEmail(row.step, row.email, vendorName);
    const ok = await sendEmail({
      to: row.email,
      subject,
      html,
      replyTo: SITE.alertsEmail,
      headers: { "List-Unsubscribe": `<${inviteOptOutUrl(row.email)}>` },
    });
    // A failed send is usually the shared daily quota: stop and retry tomorrow.
    if (!ok) break;

    const step = row.step + 1;
    await db.localOutreach.update({
      where: { id: row.id },
      data: {
        step,
        lastSentAt: new Date(),
        ...(row.step === 0 ? { firstSentAt: new Date() } : {}),
        ...(step > REMINDER_DAYS.length ? { stoppedAt: new Date(), stopReason: "done" } : {}),
      },
    });
    sent += 1;
  }
  return { enrolled, sent, stopped, open: open.length - stopped };
}
