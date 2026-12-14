import { writeFileSync } from "node:fs";
import { sendEmail } from "@/lib/email";

/**
 * Shikshayatan Cultural Center 38th Anniversary: announce the live GoDesi event
 * page ($25/$50 ticketing) and share free artist & org profile claim links with
 * Purnima A. Desai. Writes a preview to /tmp/shikshayatan-claim.html; pass
 * --send to email it.
 *
 *   npx tsx scripts/send-shikshayatan-claim.ts [--send]
 */
const TO = "shikshayatanculturalcenter@gmail.com";
const SITE = "https://godesi.com";
const EVENT_URL = `${SITE}/events/shikshayatan-38th-anniversary`;

const PROFILES = [
  {
    name: "Shikshayatan Cultural Center",
    role: "Organization",
    slug: "shikshayatan-cultural-center-flushing",
  },
  {
    name: "Purnima A. Desai",
    role: "Founder & President · Vocal",
    slug: "purnima-a-desai-flushing",
  },
  { name: "Rosy Dutta Pandit", role: "Vocal", slug: "rosy-dutta-pandit" },
  { name: "Sanchari Bhattacharyya", role: "Vocal", slug: "sanchari-bhattacharyya" },
  { name: "Satyaki Dutta", role: "Sarod", slug: "satyaki-dutta" },
  { name: "Rajendra Persaud", role: "Tabla", slug: "rajendra-persaud" },
  { name: "Ravi Misra", role: "Harmonium", slug: "ravi-misra" },
  { name: "Azam Ali Khan", role: "Tabla", slug: "azam-ali-khan-tabla" },
  { name: "Suresh Ketwaroe", role: "Vocalist & Guitarist", slug: "suresh-ketwaroe" },
  {
    name: "Manik Malhotra",
    role: "Saregama Desi Beats",
    slug: "manik-malhotra-saregama-desi-beats",
  },
  {
    name: "Scholar Narinder Kapoor Ji",
    role: "Srimad Bhagvad Geeta Scholar",
    slug: "scholar-narinder-kapoor-ji",
  },
];

const profileItems = PROFILES.map((item) => {
  const url = `${SITE}/business/${item.slug}`;
  const claim = `${url}?claim=1`;
  return `<li style="margin:6px 0"><b>${item.name}</b> (${item.role}) — <a href="${url}">${url}</a> · <a href="${claim}">Claim page</a></li>`;
}).join("\n");

const html = `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#1f2937;line-height:1.55">
<p>Namaste Purnima ji,</p>
<p>Thank you so much for sharing the flyer for the <b>Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan</b>! I am Anil Aggarwal from GoDesi.com, and we are honored to help promote your celebration.</p>
<div style="border:2px solid #b0124f;border-radius:12px;padding:14px 18px;margin:16px 0;background:#fdf2f8">
<p style="margin:0;font-size:17px"><b>Your 38th Anniversary event is live on GoDesi.com</b></p>
<p style="margin:6px 0 0;font-size:14px;color:#374151">Friday, December 18, 2026 · 6:00 PM – 10:00 PM · The Community Center (Parvati and Lakshmi Hall), Flushing, NY<br>Online ticketing is open: <b>$25 General Admission</b> and <b>$50 VIP</b>.</p>
<p style="margin:12px 0 0"><a href="${EVENT_URL}" style="display:inline-block;background:#b0124f;color:#fff;text-decoration:none;font-weight:700;padding:11px 18px;border-radius:8px">View Event &amp; Tickets →</a></p>
<p style="margin:8px 0 0;font-size:13px;color:#6b7280"><a href="${EVENT_URL}">${EVENT_URL}</a></p>
</div>
<p>We also created <b>free GoDesi.com profiles</b> for Shikshayatan Cultural Center, for you, and for each of your featured performing artists:</p>
<ul style="padding-left:20px;margin:10px 0">
${profileItems}
</ul>
<p><b>Please share these links with your performing artists</b> so each artist can claim their free page on GoDesi.com. Claiming a page takes just a minute and lets them add their own photos, YouTube videos, bio, and contact or booking info so community members and event organizers can reach them directly.</p>
<p>If you would like any updates made to the event page or any of the profiles, just reply to this email or call me anytime.</p>
<p>Warm regards,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

async function main() {
  writeFileSync("/tmp/shikshayatan-claim.html", html);
  if (!process.argv.includes("--send")) {
    return console.log("Preview: /tmp/shikshayatan-claim.html");
  }
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }
  const ok = await sendEmail({
    to: TO,
    subject:
      "Shikshayatan 38th Anniversary is live on GoDesi.com + free artist profiles to claim",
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
