import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * Preet Jewelers: $500 once for 5 years of GoDesi marketing + 2 free NYE tickets.
 * Writes a preview to /tmp/preet-jewelers-5yr.html; pass --send to email it.
 *
 *   npx tsx scripts/send-preet-jewelers-5yr.ts [--send]
 */
const TO = "info@preetjewelers.com";
const SITE = "https://godesi.com";
const PAGE = `${SITE}/business/preet-jewelers-iselin`;
const PAY = `${SITE}/pay/preet-jewelers-5yr-8d41c7e2b9a6`;
const BANNER = "https://wui097wknpuic6dl.public.blob.vercel-storage.com/banners/preet-jewelers/preet-sidebar.png";

const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.5">
<p>Namaste Balbir Singh ji and Ketan ji,</p>
<p>As we discussed, here is a special offer for Preet Jewelers:</p>
<div style="border:2px solid #b8860b;border-radius:12px;padding:14px 18px;margin:14px 0;background:#fffbeb">
<p style="margin:0;font-size:20px"><b>$500 once — 5 years of GoDesi marketing</b></p>
<ul style="margin:10px 0 0;padding-left:20px">
<li>Your featured Premium page on GoDesi: <a href="${PAGE}">see it here</a></li>
<li>Your side banner with QR code on GoDesi pages, for 5 years</li>
<li>Preet Jewelers in GoDesi's daily emails and social media posts</li>
<li><b>2 free tickets</b> to the GoDesi New Year's Eve party this year</li>
</ul>
<p style="margin:12px 0 0"><a href="${PAY}" style="display:inline-block;background:#b8860b;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px">Pay $500 for 5 years →</a></p>
<p style="margin:10px 0 0;font-size:13px;color:#6b7280">One payment, no renewal. Secure card payment by Stripe; you get a receipt by email.</p>
</div>
<p><a href="${PAGE}"><img src="${BANNER}" width="300" height="250" alt="Preet Jewelers banner" style="border:0;display:block"></a></p>
<p>Your preview is still valid until 11:59 PM tonight. Once you pay, your page and banner stay active for 5 years, and we'll send your 2 party tickets.</p>
<p>Any questions, just reply to this email or call Anil.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/preet-jewelers-5yr.html", html);
  if (!process.argv.includes("--send")) return console.log("Preview: /tmp/preet-jewelers-5yr.html");
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const subject = "Preet Jewelers: 5 years of GoDesi marketing for $500 + 2 free New Year's Eve tickets";
  const ok = await sendEmail({ to: TO, subject, html, replyTo: "godesibiz@gmail.com" });
  if (!ok) {
    console.error("Send failed");
    process.exit(1);
  }
  await sendEmail({ to: "godesibiz@gmail.com", subject: `[Copy] ${subject}`, html });
  console.log(`Sent to ${TO} (copy to godesibiz@gmail.com)`);
}

main();
