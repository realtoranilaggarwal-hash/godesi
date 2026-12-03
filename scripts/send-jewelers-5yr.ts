import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { escapeHtml, sendEmail } from "@/lib/email";
import { canonicalEmail, inviteOptOutUrl } from "@/lib/invites";
import { JEWELER_5YR } from "@/lib/invoices";

/**
 * The Preet / Bangle House offer ($500 once for 5 years + 2 NYE tickets) to every
 * other jeweler in JEWELER_5YR, each with their own pay link. Skips InviteOptOut.
 * Writes a preview to /tmp/jewelers-5yr.html; pass --send to email them all.
 *
 *   npx tsx scripts/send-jewelers-5yr.ts [--send]
 */
const db = new PrismaClient();
const SITE = "https://godesi.com";
const SUBJECT = "Special for jewelers: 5 years of GoDesi marketing for $500 + 2 free New Year's Eve tickets";

function emailHtml(name: string, key: string, email: string) {
  const slug = key.replace(/-5yr-[0-9a-f]+$/, "");
  const page = `${SITE}/business/${slug}`;
  const pay = `${SITE}/pay/${key}`;
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.5">
<p>Namaste ${escapeHtml(name)} team,</p>
<p>GoDesi.com is the South Asian community site for Oak Tree Road and desi families across the USA: business listings, daily emails, social posts, AI videos and our community events, including the GoDesi New Year's Eve party. Jewelers on Oak Tree Road are joining us, and we'd love to have ${escapeHtml(name)} too:</p>
<div style="border:2px solid #b8860b;border-radius:12px;padding:14px 18px;margin:14px 0;background:#fffbeb">
<p style="margin:0;font-size:20px"><b>$500 once — 5 years of GoDesi marketing</b></p>
<ul style="margin:10px 0 0;padding-left:20px">
<li>Your featured Premium page on GoDesi: <a href="${page}">see your page</a></li>
<li>Your side banner with QR code on GoDesi pages, for 5 years</li>
<li>${escapeHtml(name)} in GoDesi's daily emails and social media posts</li>
<li><b>2 free tickets</b> to the GoDesi New Year's Eve party this year</li>
</ul>
<p style="margin:12px 0 0"><a href="${pay}" style="display:inline-block;background:#b8860b;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px">Pay $500 for 5 years →</a></p>
<p style="margin:10px 0 0;font-size:13px;color:#6b7280">One payment, no renewal. Secure card payment by Stripe; you get a receipt by email. Offer valid until Dec 31.</p>
</div>
<p>Once you pay, we design your banner and update your page within 24 hours, and send your 2 party tickets. Reply with your logo and a few photos, or we'll make them from your website.</p>
<p>Any questions, just reply to this email or call Anil.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
<p style="font-size:12px;color:#9ca3af">Don't want emails from GoDesi? <a href="${inviteOptOutUrl(email)}" style="color:#9ca3af">Never email me again</a>.</p>
</div>`;
}

async function main() {
  const [firstKey, firstName, , firstEmail] = JEWELER_5YR[0];
  writeFileSync("/tmp/jewelers-5yr.html", emailHtml(firstName, firstKey, firstEmail));
  if (!process.argv.includes("--send")) return console.log(`Preview: /tmp/jewelers-5yr.html (${JEWELER_5YR.length} jewelers)`);
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || !process.env.AUTH_SECRET) {
    console.error("RESEND_API_KEY, EMAIL_FROM and AUTH_SECRET must be set to send");
    process.exit(1);
  }
  const optedOut = new Set(
    (await db.inviteOptOut.findMany({ select: { emailCanonical: true } })).map((o) => o.emailCanonical),
  );
  const result = { sent: 0, skipped: 0, failed: [] as string[] };
  for (const [key, name, , email] of JEWELER_5YR) {
    if (optedOut.has(canonicalEmail(email))) {
      result.skipped++;
      continue;
    }
    const ok = await sendEmail({
      to: email,
      subject: SUBJECT,
      html: emailHtml(name, key, email),
      replyTo: "godesibiz@gmail.com",
      headers: { "List-Unsubscribe": `<${inviteOptOutUrl(email)}>` },
    });
    if (ok) result.sent++;
    else result.failed.push(email);
    await new Promise((r) => setTimeout(r, 600));
  }
  await sendEmail({ to: "godesibiz@gmail.com", subject: `[Copy] ${SUBJECT}`, html: emailHtml(firstName, firstKey, firstEmail) });
  console.log(result);
}

main().finally(() => db.$disconnect());
