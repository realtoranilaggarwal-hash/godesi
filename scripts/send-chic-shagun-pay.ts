import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * Chic Shagun: pay $100 for the GoDesi Premium listing, and how to claim/edit it.
 * Writes a preview to /tmp/chic-shagun-pay.html; pass --send to email it.
 *
 *   npx tsx scripts/send-chic-shagun-pay.ts [--send]
 */
const TO = "chicshagun@gmail.com";
const SITE = "https://godesi.com";
const PAGE = `${SITE}/business/chic-shagun-iselin`;
const CLAIM = `${PAGE}?claim=1`;
const PAY = `${SITE}/pay/chic-shagun-6ccbcd7a494a`;
const BANNER = "https://wui097wknpuic6dl.public.blob.vercel-storage.com/banners/chic-shagun/chic-shagun-sidebar-v2.png";

const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.5">
<p>Namaste Ajay ji and Deepti ji,</p>
<p>Your <b>GoDesi Premium listing</b> for Chic Shagun is ready: <a href="${PAGE}">see your page</a>. It has your new address (63 Middlesex Ave, Iselin), phone numbers, store hours, Instagram, Facebook and your YouTube videos, and it is in GoDesi's Wedding &amp; Event Services section.</p>
<p>We also made this banner. It shows on the side of GoDesi pages and links to your page:</p>
<p><a href="${PAGE}"><img src="${BANNER}" width="300" height="250" alt="Chic Shagun banner" style="border:0;display:block"></a></p>
<div style="border:2px solid #b0124f;border-radius:12px;padding:14px 18px;margin:14px 0;background:#fdf2f8">
<p style="margin:0;font-size:18px"><b>Please pay $100</b> for 1 year of Premium listing and banner.</p>
<p style="margin:10px 0 0"><a href="${PAY}" style="display:inline-block;background:#b0124f;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px">Pay $100 →</a></p>
<p style="margin:10px 0 0;font-size:13px;color:#6b7280">Secure card payment by Stripe. You get a receipt by email.</p>
</div>
<p>Once you pay, your Premium listing and banner are live on the internet for 1 year.</p>
<p><b>To make changes yourself, claim your page (free):</b></p>
<ol style="padding-left:20px">
<li>Open <a href="${CLAIM}">your claim link</a>.</li>
<li>Sign in with Google or your email, using <b>chicshagun@gmail.com</b>.</li>
<li>Follow the steps to confirm you own Chic Shagun.</li>
<li>Then edit your page any time: photos, offers, products, hours, WhatsApp and more. You can also see how many people visit your page.</li>
</ol>
<p>Or just reply to this email with any changes and we'll make them for you.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/chic-shagun-pay.html", html);
  if (!process.argv.includes("--send")) return console.log("Preview: /tmp/chic-shagun-pay.html");
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const ok = await sendEmail({
    to: TO,
    subject: "Chic Shagun: your GoDesi Premium listing is ready — pay $100",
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
