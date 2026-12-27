import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * DSL Limo Service: $100/year auto-renewing invoice + 5 side banners on GoDesi.com.
 * Writes a preview to /tmp/dsl-limo-pay.html; pass --send to email it.
 *
 *   npx tsx scripts/send-dsl-limo-pay.ts [--send]
 */
const TO = "info@dsllimoservice.com";
const SITE = "https://godesi.com";
const PAGE = `${SITE}/business/dsl-limo-service-parlin`;
const PAY = `${SITE}/pay/dsl-limo-service-1yr-9a4e7c2b1f6d`;

const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.55">
<p>Hello DSL Limo Service team,</p>
<p>Your <b>GoDesi.com business profile</b> for DSL Limo Service is ready: <a href="${PAGE}">view your page here</a>. It includes your Parlin, NJ address, 24/7 phone &amp; WhatsApp, website, airport transfers (EWR, JFK, LGA, TEB, HPN), black car, SUV, and Sprinter van services.</p>
<p>Here is your special <b>1-year package</b> for <b>$100/year</b>:</p>
<ul style="padding-left:20px">
<li><b>Featured GoDesi.com business profile</b> for 1 year</li>
<li><b>5 banners on the side</b> of GoDesi.com pages linking straight to your profile/website</li>
<li><b>$100/year</b> — automatically renews yearly via Stripe (cancel anytime)</li>
</ul>
<div style="border:2px solid #4f46e5;border-radius:12px;padding:16px 20px;margin:16px 0;background:#eef2ff">
<p style="margin:0;font-size:18px"><b>Invoice total: $100 / year</b></p>
<p style="margin:6px 0 0;font-size:14px;color:#334155">Includes your Featured GoDesi profile + 5 side banners. Auto-renews yearly; cancel anytime.</p>
<p style="margin:12px 0 0"><a href="${PAY}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px">Pay $100/year Invoice →</a></p>
<p style="margin:10px 0 0;font-size:13px;color:#64748b">Secure card payment via Stripe. You will receive a receipt by email.</p>
</div>
<p><b>Want to update your page or send banner artwork?</b></p>
<p>Just reply to this email with your banner designs/photos or any profile updates and we will set up all 5 side banners and apply your changes for you — or sign up on <a href="${SITE}">GoDesi.com</a> using <b>${TO}</b> and reply so we can grant you direct edit access at no extra cost.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/dsl-limo-pay.html", html);
  if (!process.argv.includes("--send")) {
    console.log("Preview written to /tmp/dsl-limo-pay.html");
    return;
  }
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const subject = "DSL Limo Service: your GoDesi profile is ready — $100/year invoice (+ 5 side banners)";
  const ok = await sendEmail({
    to: TO,
    subject,
    html,
    replyTo: "godesibiz@gmail.com",
  });
  if (!ok) {
    console.error("Send failed");
    process.exit(1);
  }
  await sendEmail({
    to: "godesibiz@gmail.com",
    subject: `[Copy] ${subject}`,
    html,
  });
  console.log(`Sent invoice email to ${TO} (copy to godesibiz@gmail.com)`);
}

main();
