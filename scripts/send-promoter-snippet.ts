import { readFileSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { escapeHtml, sendEmail } from "@/lib/email";
import { canonicalEmail, inviteOptOutUrl } from "@/lib/invites";

/**
 * How GoDesi helps event promoters, to organizers who already post events on
 * GoDesi, or to a list file of `email|name` lines (--file). Skips InviteOptOut.
 * Writes /tmp/promoter-snippet.html; --send emails them.
 *
 *   npx tsx scripts/send-promoter-snippet.ts [--file list.txt] [--send]
 */
const db = new PrismaClient();
const SITE = "https://godesi.com";
const SUBJECT = "Fill more seats at your next desi event with GoDesi.com";

const PROMOTERS: [string, string][] = [
  ["MSquare Fit", "info@msquarefit.com"],
  ["Throw Social", "marketing@throwsocialdc.com"],
  ["Liz", "liz_leyla@yahoo.com"],
  ["Asif ji", "asifvr@gmail.com"],
  ["Abhishek ji", "abhishek_am3@yahoo.com"],
  ["Vandana ji", "vandympuri@gmail.com"],
  ["Jason", "nursing.summit2027@gmail.com"],
  ["Ajith", "ajithps025@gmail.com"],
  ["Supriya ji", "eventvision26@gmail.com"],
  ["Leo", "leoferns2019@gmail.com"],
  ["Krafty Hands team", "kraftyhandsmarlboronj@gmail.com"],
];

const a = (path: string) => `<a href="${SITE}${path}" style="color:#4f46e5">godesi.com${path}</a>`;

const fileArg = process.argv.indexOf("--file");
const FROM_FILE = fileArg > 0;
const RECIPIENTS: [string, string][] = FROM_FILE
  ? readFileSync(process.argv[fileArg + 1], "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [email, name] = line.split("|");
        return [name?.trim() || "team", email.trim()];
      })
  : PROMOTERS;

function emailHtml(name: string, email: string) {
  const thanks = FROM_FILE ? "" : " Thank you for posting your events on GoDesi!";
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.5">
<p>Namaste ${escapeHtml(name)},</p>
<p>This is Anil from GoDesi.com, the desi community site for NJ and the USA.${thanks} Here is everything GoDesi can do to help you fill seats at your next garba, Diwali mela, concert, party, workshop or puja:</p>
<ul style="padding-left:20px">
<li><b>List your event free</b>, unlimited events: ${a("/events/new")}</li>
<li><b>Already on Sulekha, Eventbrite or Facebook?</b> Paste that link and GoDesi fills in the date, venue and poster: ${a("/events/push")}</li>
<li><b>Sell tickets online:</b> card payment, instant QR tickets by email, price tiers (Early bird, VIP, Family), coupon codes and a live seat count</li>
<li><b>Low fees:</b> 2% GoDesi fee on the free plan, 0% on Pro/Premium (the card processor charges about 2.9% + 30¢)</li>
<li><b>More reach:</b> your event also shows on EventRinger.com and GoDesi.wiki, and festival events on Diwali.cc, without retyping</li>
<li><b>Video and photos:</b> add a YouTube video and your Google Photos album from last year's event</li>
<li><b>Vendors and sponsors:</b> tick "sponsorship slots open" or "vendor booths available" so they can find you</li>
<li><b>Free featured spot:</b> put one GoDesi standee at your entrance and we pin your event to the top of GoDesi events and design your web banners: ${a("/events/partner")}</li>
</ul>
<p>How it works: ${a("/events/how-it-works")}<br>Want more reach? Advertise at our New Year's Eve and Valentine's parties too: ${a("/media-kit")}</p>
<p>Call or text me at <a href="tel:+17328778585">732-877-8585</a>, or just reply, and I'll help you post your next event.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com</p>
<p style="font-size:12px;color:#9ca3af">Don't want emails from GoDesi? <a href="${inviteOptOutUrl(email)}" style="color:#9ca3af">Never email me again</a>.</p>
</div>`;
}

async function main() {
  const [firstName, firstEmail] = RECIPIENTS[0];
  writeFileSync("/tmp/promoter-snippet.html", emailHtml(firstName, firstEmail));
  if (!process.argv.includes("--send")) return console.log(`Preview: /tmp/promoter-snippet.html (${RECIPIENTS.length})`);
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || !process.env.AUTH_SECRET || !process.env.NEXT_PUBLIC_SITE_URL) {
    console.error("RESEND_API_KEY, EMAIL_FROM, AUTH_SECRET and NEXT_PUBLIC_SITE_URL must be set to send");
    process.exit(1);
  }
  const optedOut = new Set(
    (await db.inviteOptOut.findMany({ select: { emailCanonical: true } })).map((o) => o.emailCanonical),
  );
  const result = { sent: 0, skipped: 0, failed: [] as string[] };
  const seen = new Set<string>();
  for (const [name, email] of RECIPIENTS) {
    const canonical = canonicalEmail(email);
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    if (optedOut.has(canonical)) {
      result.skipped++;
      continue;
    }
    const ok = await sendEmail({
      to: email,
      subject: SUBJECT,
      html: emailHtml(name, email),
      replyTo: "godesibiz@gmail.com",
      headers: { "List-Unsubscribe": `<${inviteOptOutUrl(email)}>` },
    });
    if (ok) result.sent++;
    else result.failed.push(email);
    await new Promise((r) => setTimeout(r, 600));
  }
  await sendEmail({ to: "godesibiz@gmail.com", subject: `[Copy] ${SUBJECT}`, html: emailHtml(firstName, firstEmail) });
  console.log(result);
}

main().finally(() => db.$disconnect());
