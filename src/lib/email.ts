import { SITE } from "@/lib/site";
import { ticketQrEmailUrl } from "@/lib/ticketQr";
import { siteUrl } from "@/lib/format";
import type { BannerSlot } from "@prisma/client";
import { AD_PLACEMENTS } from "@/lib/ads";

/**
 * Transactional email through Resend's REST API. Sending is best-effort: a
 * provider outage must never break a signup or a ticket booking, so failures
 * are logged and surfaced to the caller as `false`.
 */
const ENDPOINT = "https://api.resend.com/emails";

/**
 * Both variables are required: EMAIL_FROM is only set once the sending domain is
 * verified, so OTP flows stay switched off until mail can actually be delivered.
 */
export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function emailEnabled() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function shell(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border:1px solid #e2e8f0;border-bottom:0;border-radius:16px 16px 0 0;padding:16px 24px">
      <a href="${siteUrl()}"><img src="${siteUrl()}/logo-godesi.png" alt="GoDesi.com" width="150" height="44" style="display:block;border:0;height:44px;width:150px" /></a>
    </div>
    <div style="background:linear-gradient(90deg,#f97316,#e11d48,#c026d3);height:6px;line-height:6px;font-size:0">&nbsp;</div>
    <div style="background:#fff;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 16px 16px;padding:24px">
      <h1 style="margin:0 0 12px;font-size:20px">${title}</h1>
      ${body}
    </div>
    <p style="margin:16px 0 0;font-size:12px;color:#64748b;text-align:center">
      <a href="${siteUrl()}" style="color:#64748b">${siteUrl().replace(/^https?:\/\//, "")}</a>
      · Need help? <a href="mailto:${SITE.supportEmail}" style="color:#64748b">${SITE.supportEmail}</a>
    </p>
  </div></body></html>`;
}

export async function sendEmail({
  to,
  subject,
  html,
  replyTo,
  headers,
}: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  headers?: Record<string, string>;
}) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return false;

  const staffInbox = [SITE.supportEmail, SITE.salesEmail].includes(to);
  const recipients = staffInbox && SITE.alertsEmail ? [SITE.alertsEmail] : [to];

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject,
        html,
        ...(replyTo || SITE.alertsEmail
          ? { reply_to: replyTo || SITE.alertsEmail }
          : {}),
        ...(headers ? { headers } : {}),
      }),
    });
    if (!response.ok) {
      console.error(
        "Resend send failed",
        response.status,
        await response.text(),
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error("Resend send error", error);
    return false;
  }
}

/** Sent when a password reset is asked for an address with no account. */
export function noAccountEmail() {
  return {
    subject: "No Godesi account under this email",
    html: shell(
      "We could not find your account",
      `<p style="margin:0 0 12px;color:#334155">Someone asked to reset a Godesi password for this address, but no account uses it.</p>
       <p style="margin:0 0 12px;color:#334155">You may have joined with a different email, or with Google or Facebook — try those buttons at <a href="${siteUrl()}/login" style="color:#4f46e5">${siteUrl().replace(/^https?:\/\//, "")}/login</a>.</p>
       <p style="margin:0;font-size:13px;color:#64748b">Still stuck? Reply to this email and we will find your account. If this was not you, ignore it.</p>`,
    ),
  };
}

export type OtpPurpose = "verify" | "reset";

export function otpEmail(code: string, email: string, purpose: OtpPurpose) {
  const link =
    purpose === "reset"
      ? `${siteUrl()}/forgot-password?email=${encodeURIComponent(email)}&sent=1`
      : `${siteUrl()}/verify-email`;
  const action = purpose === "reset" ? "Set a new password" : "Verify my email";
  return {
    subject: `${code} is your Godesi verification code`,
    html: shell(
      purpose === "reset" ? "Reset your password" : "Verify your email",
      `<p style="margin:0 0 16px;color:#334155">${
        purpose === "reset"
          ? "Use this code to set a new Godesi password."
          : "Use this code to confirm your email and finish setting up your Godesi account."
      } It expires in 10 minutes.</p>
       <p style="margin:0 0 16px;font-size:34px;font-weight:800;letter-spacing:8px">${code}</p>
       <p style="margin:0 0 16px"><a href="${link}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:12px">${action} →</a></p>
       <p style="margin:0 0 16px;font-size:13px;color:#334155">The button opens the page where you type the code${
         purpose === "reset" ? "" : " (sign in first if it asks)"
       }.</p>
       <p style="margin:0;font-size:13px;color:#64748b">If you did not ask for this, you can ignore this email — nothing changes without the code.</p>`,
    ),
  };
}

export function ticketEmail({
  eventTitle,
  when,
  venue,
  seats,
  code,
  ticketType,
  complimentary = false,
  admits,
  perks = [],
  bannerCodes = [],
  bannerSlot = "MOBILE",
  wallBricks = 0,
}: {
  eventTitle: string;
  when: string;
  venue: string;
  seats: number;
  code: string;
  ticketType?: string | null;
  /** A paid ticket type issued at $0, e.g. with a comp code. */
  complimentary?: boolean;
  /** People the booking lets in, when it differs from the ticket count (couples, sponsor passes). */
  admits?: number;
  /** Sponsor package contents, listed in the email. */
  perks?: string[];
  /** Single-use codes for the sponsor's free banner. */
  bannerCodes?: string[];
  /** Placement those codes are locked to. */
  bannerSlot?: BannerSlot;
  /** Wall of Fame bricks credited to the buyer's account. */
  wallBricks?: number;
}) {
  const people = admits ?? seats;
  const banner = AD_PLACEMENTS[bannerSlot];
  const sponsorHtml =
    perks.length || bannerCodes.length || wallBricks
      ? `<div style="margin:0 0 16px;padding:12px 14px;border:1px solid #fde68a;background:#fffbeb;border-radius:12px;color:#334155">
         <p style="margin:0 0 6px;font-weight:700">🤝 Thank you for sponsoring!</p>
         ${perks.length ? `<ul style="margin:0 0 8px;padding-left:18px">${perks.map((perk) => `<li>${perk}</li>`).join("")}</ul>` : ""}
         <p style="margin:0 0 8px;font-size:13px">The organiser will contact you for your logo, clip or business name.</p>
         ${bannerCodes.length ? `<p style="margin:0 0 8px;font-size:13px">Your free ${banner.size.width}×${banner.size.height} GoDesi banner: open <a href="${siteUrl()}/advertise?slot=${banner.slot}#book" style="color:#4f46e5">GoDesi advertising</a>, choose ${banner.name}, and enter code${bannerCodes.length > 1 ? "s" : ""} <strong>${bannerCodes.join(", ")}</strong> at checkout.</p>` : ""}
         ${wallBricks ? `<p style="margin:0;font-size:13px">Your ${wallBricks} Wall of Fame bricks are credited to your GoDesi account: open the <a href="${siteUrl()}/walloffame" style="color:#4f46e5">Wall of Fame</a>, drag a block of up to ${wallBricks} bricks and add your logo. The credit comes off at checkout.</p>` : ""}
       </div>`
      : "";
  const url = `${siteUrl()}/tickets/${code}`;
  return {
    subject: `Your ticket for ${eventTitle}`,
    html: shell(
      "You're going! 🎉",
      `<p style="margin:0 0 12px;color:#334155"><strong>${eventTitle}</strong></p>
       <p style="margin:0 0 4px;color:#334155">📅 ${when}</p>
       <p style="margin:0 0 4px;color:#334155">📍 ${venue}</p>
       <p style="margin:0 0 16px;color:#334155">🎫 ${ticketType ? `${ticketType} · ` : ""}${seats} ticket${seats > 1 ? "s" : ""}${people !== seats ? ` · admits ${people}` : ""} · booking code <strong>${code}</strong></p>
       ${complimentary ? `<p style="margin:0 0 16px;color:#047857;font-weight:700">✓ Complimentary · paid in full</p>` : ""}
       ${sponsorHtml}
       <p style="margin:0 0 16px"><img src="${ticketQrEmailUrl(code)}" alt="Ticket QR code" width="180" height="180" /></p>
       <p style="margin:0"><a href="${url}" style="display:inline-block;background:#4f46e5;color:#fff;border-radius:10px;padding:12px 18px;font-weight:700;text-decoration:none">Open my ticket</a></p>
       <p style="margin:16px 0 0;font-size:13px;color:#64748b">Show the QR code at the entrance, on your phone or printed. One code admits ${people}. Your tickets are also saved under My tickets on GoDesi.com.</p>
       <p style="margin:16px 0 0;font-size:12px;color:#94a3b8">Tickets issued by GoDesi.com</p>`,
    ),
  };
}

/** Comp tickets an organiser sends a buyer: a one-use code that makes the listed tickets free. */
export function compTicketEmail({
  name,
  eventTitle,
  eventSlug,
  items,
  code,
  fixedAmount,
}: {
  name: string;
  eventTitle: string;
  eventSlug: string;
  /** e.g. ["1 × Couple", "1 × Small Kid"] */
  items: string[];
  code: string;
  /** Set for fixed-amount codes, e.g. "$175": that much comes off instead of the tickets being free. */
  fixedAmount?: string;
}) {
  const url = `${siteUrl()}/events/${eventSlug}?comp=${encodeURIComponent(code)}`;
  const title = escapeHtml(eventTitle);
  const list = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const benefit = fixedAmount
    ? `${escapeHtml(fixedAmount)} comes off your order`
    : "those tickets will be free";
  return {
    subject: `Your tickets for ${eventTitle} are ready`,
    html: shell(
      `Your tickets for ${title} are ready 🎉`,
      `<p style="margin:0 0 12px;color:#334155">Hi ${escapeHtml(name)},</p>
       <ol style="margin:0 0 16px;padding-left:20px;color:#334155;line-height:1.6">
         <li>Log in at <a href="${siteUrl()}/login" style="color:#4f46e5">${siteUrl().replace(/^https?:\/\//, "")}</a> (sign up free with this email if you're new).</li>
         <li>Open the event: <a href="${url}" style="color:#4f46e5">${title}</a>.</li>
         <li>Select <ul style="margin:4px 0;padding-left:18px">${list}</ul></li>
         <li>Enter code <strong style="font-size:16px;letter-spacing:1px">${escapeHtml(code)}</strong> at checkout — ${benefit}.</li>
       </ol>
       <p style="margin:0 0 16px;color:#334155">Your QR passes arrive by email right after you book.</p>
       <p style="margin:0"><a href="${url}" style="display:inline-block;background:#4f46e5;color:#fff;border-radius:10px;padding:12px 18px;font-weight:700;text-decoration:none">Open the event</a></p>
       <p style="margin:16px 0 0;font-size:13px;color:#64748b">The code works once. Any extra tickets you add are charged at the normal price.</p>`,
    ),
  };
}

/** Morning-of reminder for a confirmed booking, with the cancel link. */
export function eventReminderEmail({
  name,
  eventTitle,
  when,
  venue,
  code,
}: {
  name: string;
  eventTitle: string;
  when: string;
  venue: string;
  code: string;
}) {
  const url = `${siteUrl()}/tickets/${encodeURIComponent(code)}`;
  name = escapeHtml(name);
  when = escapeHtml(when);
  venue = escapeHtml(venue);
  const title = escapeHtml(eventTitle);
  return {
    subject: `Reminder: ${eventTitle} is today`,
    html: shell(
      "See you today! 📅",
      `<p style="margin:0 0 12px;color:#334155">Hi ${name}, this is a reminder that you're registered for <strong>${title}</strong>.</p>
       <p style="margin:0 0 4px;color:#334155">📅 ${when}</p>
       <p style="margin:0 0 16px;color:#334155">📍 ${venue}</p>
       <p style="margin:0 0 16px"><a href="${url}" style="display:inline-block;background:#4f46e5;color:#fff;border-radius:10px;padding:12px 18px;font-weight:700;text-decoration:none">Open my registration</a></p>
       <p style="margin:0;font-size:13px;color:#64748b">Can't make it? Open your registration and cancel so your seat goes to someone else.</p>`,
    ),
  };
}
