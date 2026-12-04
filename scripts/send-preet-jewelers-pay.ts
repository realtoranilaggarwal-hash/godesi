import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * Preet Jewelers: preview of the GoDesi Premium listing until tonight, the $500
 * package or 4 AI videos ($200) to keep it, and how to claim/edit it.
 * Writes a preview to /tmp/preet-jewelers-pay.html; pass --send to email it.
 *
 *   npx tsx scripts/send-preet-jewelers-pay.ts [--send]
 */
const TO = "info@preetjewelers.com";
const SITE = "https://godesi.com";
const PAGE = `${SITE}/business/preet-jewelers-iselin`;
const CLAIM = `${PAGE}?claim=1`;
const PACKAGE = `${SITE}/advertise/proposal`;
const VIDEOS = `${SITE}/pay/preet-jewelers-videos-5b1e9c27a4d3`;
const EXAMPLES = "https://www.youtube.com/playlist?list=PLWppF3dDiHeA";
const BANNER = "https://wui097wknpuic6dl.public.blob.vercel-storage.com/banners/preet-jewelers/preet-sidebar.png";

const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.5">
<p>Namaste Balbir Singh ji and Ketan ji,</p>
<p>Thank you for talking with us. Your <b>GoDesi Premium listing</b> for Preet Jewelers is ready: <a href="${PAGE}">see your page</a>. It has your jewelry photos as the header, your address, phone, website, Instagram and Facebook, and it is featured in GoDesi's Jewellery Stores section.</p>
<p>We also made this banner. It shows on the side of GoDesi pages and links to your page:</p>
<p><a href="${PAGE}"><img src="${BANNER}" width="300" height="250" alt="Preet Jewelers banner" style="border:0;display:block"></a></p>
<div style="border:2px solid #b8860b;border-radius:12px;padding:14px 18px;margin:14px 0;background:#fffbeb">
<p style="margin:0;font-size:18px"><b>This is a preview, valid until 11:59 PM tonight.</b></p>
<p style="margin:8px 0 0">To keep it active, choose one of these. If neither is picked by the end of today, the preview ends.</p>
<p style="margin:12px 0 0"><b>1. GoDesi Starter Partnership — $500</b> (special until Dec 31): GoDesi Elite interview and feature, featured business profile, a 10-second promo video, side banner for 12 months, an AI website and 2 New Year's Eve party tickets.</p>
<p style="margin:8px 0 0"><a href="${PACKAGE}" style="display:inline-block;background:#b8860b;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px">See the $500 package →</a></p>
<p style="margin:14px 0 0"><b>2. Don't need a website? 4 AI videos — $50 each ($200)</b>: four 10-second videos of your collections and offers for Instagram, YouTube Shorts and WhatsApp, like <a href="${EXAMPLES}">these GoDesi videos</a>, plus your Premium listing and banner for 1 year.</p>
<p style="margin:8px 0 0"><a href="${VIDEOS}" style="display:inline-block;background:#1f2433;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px">Pay $200 for 4 videos →</a></p>
<p style="margin:10px 0 0;font-size:13px;color:#6b7280">Secure card payment by Stripe. You get a receipt by email.</p>
</div>
<p><b>To make changes yourself, claim your page (free):</b></p>
<ol style="padding-left:20px">
<li>Open <a href="${CLAIM}">your claim link</a>.</li>
<li>Sign in with Google or your email, using <b>info@preetjewelers.com</b>.</li>
<li>Follow the steps to confirm you own Preet Jewelers.</li>
<li>Then edit your page any time: photos, offers, collections, hours, WhatsApp and more. You can also see how many people visit your page.</li>
</ol>
<p>Or just reply to this email with any changes and we'll make them for you.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/preet-jewelers-pay.html", html);
  if (!process.argv.includes("--send")) return console.log("Preview: /tmp/preet-jewelers-pay.html");
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const subject = "Preet Jewelers: your GoDesi Premium listing preview — choose a package today to keep it";
  const ok = await sendEmail({ to: TO, subject, html, replyTo: "godesibiz@gmail.com" });
  if (!ok) {
    console.error("Send failed");
    process.exit(1);
  }
  await sendEmail({ to: "godesibiz@gmail.com", subject: `[Copy] ${subject}`, html });
  console.log(`Sent to ${TO} (copy to godesibiz@gmail.com)`);
}

main();
