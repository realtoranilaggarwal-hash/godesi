import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * Suhag Jewelers: let him know the banners were recolored to red & yellow as requested
 * and ask him to reply with sponsorship amount, LED screen inclusion, and seats needed
 * to finalize the NYE sponsorship deal now.
 * Writes a preview to /tmp/suhag-finalize.html; pass --send to email it.
 *
 *   npx tsx scripts/send-suhag-finalize.ts [--send]
 */
const TO = "suhagjewelers@gmail.com";
const SITE = "https://godesi.com";
const LISTING = `${SITE}/business/suhag-jewelers-iselin`;

const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.6">
<p>Namaste Suhag Jewelers team,</p>
<p>We have updated your <a href="${SITE}">GoDesi.com</a> banner colors to <b>red and yellow</b> as you requested, and the new banners are now live on the site (linking directly to your <a href="${LISTING}">Suhag Jewelers page</a>).</p>
<div style="border:2px solid #c8102e;border-radius:12px;padding:14px 18px;margin:16px 0;background:#fffbeb">
<p style="margin:0;font-size:16px;color:#7f0000"><b>Let&rsquo;s finalize your NYE sponsorship now</b></p>
<p style="margin:8px 0 0">Since the event is right around the corner, we need to lock in your sponsorship deal now. Please reply to this email with:</p>
<ol style="margin:8px 0 0;padding-left:20px">
<li><b>Sponsorship amount</b> &mdash; how much you are thinking of paying</li>
<li><b>LED screen inclusion</b> &mdash; whether you want your brand featured on the LED screen</li>
<li><b>Seats needed</b> &mdash; how many seats you need for the event</li>
</ol>
</div>
<p>Please reply directly to this email or call me at <b>(732) 983-7958</b> so we can finalize everything right away.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/suhag-finalize.html", html);
  if (!process.argv.includes("--send")) return console.log("Preview: /tmp/suhag-finalize.html");
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const subject = "Suhag Jewelers: your new red & gold banners are live — let's finalize your NYE sponsorship";
  const ok = await sendEmail({ to: TO, subject, html, replyTo: "godesibiz@gmail.com" });
  if (!ok) {
    console.error("Send failed");
    process.exit(1);
  }
  await sendEmail({ to: "godesibiz@gmail.com", subject: `[Copy] ${subject}`, html, replyTo: "godesibiz@gmail.com" });
  console.log(`Sent to ${TO} (copy to godesibiz@gmail.com)`);
}

main();
