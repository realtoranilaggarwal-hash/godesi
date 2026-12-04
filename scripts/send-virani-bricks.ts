import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * Virani Jewelers: his $500 is wall credit — pick up to 50 Wall of Fame bricks free,
 * plus how staff update the daily gold price behind his new GoDesi banners.
 * Writes a preview to /tmp/virani-bricks.html; pass --send to email it.
 *
 *   npx tsx scripts/send-virani-bricks.ts [--send]
 */
const TO = "info@viranijewelers.com";
const SITE = "https://godesi.com";
const WALL = `${SITE}/walloffame`;
const DEALS = `${SITE}/dashboard/deals`;
const BANNER = `${SITE}/api/banners/gold-price?business=virani-jewelers-iselin&size=600x500`;

const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.5">
<p>Namaste Virani Jewelers team,</p>
<p>Thank you for your $500 GoDesi sponsorship. Two things for you today:</p>
<div style="border:2px solid #b8860b;border-radius:12px;padding:14px 18px;margin:14px 0;background:#fffbeb">
<p style="margin:0;font-size:18px"><b>1. Pick your spot on the GoDesi Wall of Fame — up to $500 free</b></p>
<p style="margin:8px 0 0">Your $500 is credit on the wall: that's <b>50 bricks</b> ($10 each). Early spots near the top are seen most.</p>
<ol style="margin:8px 0 0;padding-left:20px">
<li>Sign in at GoDesi with <b>info@viranijewelers.com</b>.</li>
<li>Open the <a href="${WALL}">Wall of Fame</a> and drag a box over the spot you want (up to 50 bricks, e.g. 10×5).</li>
<li>Upload your logo or banner and link. Your credit pays for it, so you pay $0.</li>
</ol>
<p style="margin:12px 0 0"><a href="${WALL}" style="display:inline-block;background:#b8860b;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px">Pick my bricks →</a></p>
</div>
<div style="border:2px solid #7f1d1d;border-radius:12px;padding:14px 18px;margin:14px 0">
<p style="margin:0;font-size:18px"><b>2. Your "Today's gold price" banner is live on GoDesi</b></p>
<p style="margin:8px 0 0"><img src="${BANNER}" width="300" height="250" alt="Virani Jewelers today's gold price" style="border:0;display:block"></p>
<p style="margin:8px 0 0">Every morning, your staff sign in with the same email and type today's 1 oz gold price at <a href="${DEALS}">${DEALS.replace("https://", "")}</a>. All your GoDesi banners update within 10 minutes. The QR code opens your GoDesi page so buyers can call or visit.</p>
</div>
<p>Any questions, just reply to this email or call Anil.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/virani-bricks.html", html);
  if (!process.argv.includes("--send")) return console.log("Preview: /tmp/virani-bricks.html");
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const subject = "Virani Jewelers: pick your $500 of GoDesi Wall of Fame bricks + your daily gold-price banner";
  const ok = await sendEmail({ to: TO, subject, html, replyTo: "godesibiz@gmail.com" });
  if (!ok) {
    console.error("Send failed");
    process.exit(1);
  }
  await sendEmail({ to: "godesibiz@gmail.com", subject: `[Copy] ${subject}`, html });
  console.log(`Sent to ${TO} (copy to godesibiz@gmail.com)`);
}

main();
