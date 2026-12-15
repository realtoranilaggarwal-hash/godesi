import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * Harbor Air LLC / Roman Plaksiy: featured GoDesi Premium profiles are live +
 * $150/yr invoice link & $0 comp code AVANEL.
 * Writes a preview to /tmp/harbor-air-featured.html; pass --send to email it.
 *
 *   npx tsx scripts/send-harbor-air-featured.ts [--send]
 */
const TO = "harborairllc@yahoo.com";
const SITE = "https://godesi.com";
const BUSINESS_PAGE = `${SITE}/business/harbor-air-laurence-harbor`;
const PERSONAL_PAGE = `${SITE}/business/roman-plaksiy`;
const PAY = `${SITE}/pay/harbor-air-8588dd77a6fa`;
const PRICING = `${SITE}/pricing`;
const COUPON = "AVANEL";

const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.55">
<p>Hi Roman,</p>
<p>This is Anil Aggarwal from GoDesi.com. Your featured <b>GoDesi Premium</b> profiles for <b>Harbor Air LLC</b> are now live:</p>
<ul style="padding-left:20px">
<li><b>Business Page:</b> <a href="${BUSINESS_PAGE}">${BUSINESS_PAGE}</a></li>
<li><b>Your Personal Owner Profile:</b> <a href="${PERSONAL_PAGE}">${PERSONAL_PAGE}</a></li>
</ul>
<p>As a <b>Featured Premium</b> member, your profiles appear at the <b>top of search results in Home Services / AC Repair for 1 full year</b>, with your phone, WhatsApp, website, services, and NJ service areas.</p>
<div style="border:2px solid #0f766e;border-radius:12px;padding:16px 18px;margin:16px 0;background:#f0fdfa">
<p style="margin:0;font-size:17px"><b>Your $150/year Premium Invoice — Covered ($0 for Year 1)</b></p>
<p style="margin:10px 0 0">Here is your $150/year invoice link for your records: <a href="${PAY}">${PAY}</a></p>
<p style="margin:10px 0 0"><b>You do not need to pay $150:</b> use code <b style="background:#ccfbf1;padding:2px 6px;border-radius:4px;letter-spacing:0.5px">${COUPON}</b> at <a href="${PRICING}">godesi.com/pricing</a> checkout to pay <b>$0</b> — I am comping your first year against what I owe you.</p>
</div>
<p>If you want any photos, offers, or details updated on either page — or if you have any questions — just call or text me directly at <b><a href="tel:+17329837958">(732) 983-7958</a></b> or reply to this email.</p>
<p>Best regards,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/harbor-air-featured.html", html);
  if (!process.argv.includes("--send")) {
    return console.log("Preview: /tmp/harbor-air-featured.html");
  }
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const ok = await sendEmail({
    to: TO,
    subject: "Harbor Air LLC: your featured GoDesi Premium profiles are live (use code AVANEL for $0)",
    html,
    replyTo: "godesibiz@gmail.com",
  });
  if (!ok) {
    console.error("Send failed");
    process.exit(1);
  }
  console.log(`Sent to ${TO}`);
}

main();
