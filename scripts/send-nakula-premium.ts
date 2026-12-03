import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * Astrologer Nakula: GoDesi Premium for $100 a year, auto-renewing.
 * Writes a preview to /tmp/nakula-premium.html; pass --send to email it.
 *
 *   npx tsx scripts/send-nakula-premium.ts [--send]
 */
const TO = "mrNakula2@gmail.com";
const PAY = "https://godesi.com/pay/nakula-premium-3f7a2c91d0e4";

const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.5">
<p>Namaste Nakula Ji,</p>
<p>As we discussed, you can start with <b>GoDesi Premium for $100 a year</b>:</p>
<ul style="padding-left:20px">
<li>A featured astrologer page on GoDesi.com</li>
<li>Your banner ads in GoDesi's astrology section and sidebar</li>
<li>A featured classified and a GoDesi News Desk story</li>
</ul>
<div style="border:2px solid #be123c;border-radius:12px;padding:14px 18px;margin:14px 0;background:#fff1f2">
<p style="margin:0;font-size:18px"><b>$100 a year</b>, renews automatically. Cancel any time by calling or WhatsApping Anil.</p>
<p style="margin:10px 0 0"><a href="${PAY}" style="display:inline-block;background:#be123c;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px">Pay $100 →</a></p>
<p style="margin:10px 0 0;font-size:13px;color:#6b7280">Secure card payment by Stripe. You get a receipt by email.</p>
</div>
<p>Once you pay, we'll set up your page and banners and send you the link. Any questions, just reply to this email.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/nakula-premium.html", html);
  if (!process.argv.includes("--send")) return console.log("Preview: /tmp/nakula-premium.html");
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const subject = "Nakula Ji: your GoDesi Premium — $100 a year";
  const ok = await sendEmail({ to: TO, subject, html, replyTo: "godesibiz@gmail.com" });
  if (!ok) {
    console.error("Send failed");
    process.exit(1);
  }
  await sendEmail({ to: "godesibiz@gmail.com", subject: `[Copy] ${subject}`, html });
  console.log(`Sent to ${TO} (copy to godesibiz@gmail.com)`);
}

main();
