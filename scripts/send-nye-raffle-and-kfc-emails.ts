import { PrismaClient } from "@prisma/client";
import { sendEmail } from "@/lib/email";
import { NYE_2027_EVENT_SLUG } from "@/lib/nyeSponsorLevels";

/**
 * Sends two NYE 2027 emails:
 *  1. Supporter thank-you email to Karaoke Fun Club of Toms River, NJ (KFC).
 *  2. Raffle Prizes & Luxury Gift Hampers announcement to all confirmed NYE 2027
 *     ticket buyers, Meridian Oil & Gas, Karaoke Fun Club, Suhag Jewelers, and
 *     Ahuja Perfumes (Ahuja Brands).
 *
 * Dry-run by default; pass --send to actually email.
 *
 *   DATABASE_URL=... EMAIL_FROM="GoDesi <no-reply@godesi.com>" RESEND_API_KEY=... \
 *     npx tsx scripts/send-nye-raffle-and-kfc-emails.ts [--send]
 */
const db = new PrismaClient();

const SITE = "https://godesi.com";
const NYEP = "https://www.newyearevesparty.com";
const EVENT_URL = `${SITE}/events/${NYE_2027_EVENT_SLUG}#raffle-and-gifts`;
const NYEP_EVENT_URL = `${NYEP}/events/grand-new-years-eve-party-2027#raffle-and-gifts`;
const KFC_BLOG_GODESI = `${SITE}/events/${NYE_2027_EVENT_SLUG}/blog/karaoke-fun-club-toms-river-nye-2027-supporter`;
const KFC_BLOG_NYEP = `${NYEP}/blog/karaoke-fun-club-toms-river-nye-2027-supporter`;

const KFC_EMAIL = "ankurvyas27@gmail.com";
const EXTRA_RECIPIENTS: { email: string; name: string }[] = [
  { email: "suhagjewelers@gmail.com", name: "Suhag Jewelers Team" },
  { email: "harman@giftexpress.com", name: "Harman Ahuja (Ahuja Perfumes)" },
  { email: "info@ahujabrands.com", name: "Ahuja Perfumes Team" },
  { email: "seshu.ganta@meridianoilandgas.com", name: "Seshu Ganta (Meridian Oil & Gas)" },
  { email: KFC_EMAIL, name: "Ankur & Annette (Karaoke Fun Club)" },
];

const kfcSubject =
  "Thank You Karaoke Fun Club of Toms River, NJ — Featured as NYE 2027 Community Supporter!";

const kfcHtml = `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#1f2937;line-height:1.6">
<p>Namaste Ankur ji, Annette ji, and the entire <b>Karaoke Fun Club of Toms River, NJ (KFC)</b> family,</p>
<p>Thank you so much for supporting the <b>Grand New Year's Eve 2027 Party</b> at Royal Albert's Palace! We have proudly added your official <b>KFC — Karaoke Fun Club of Toms River, NJ</b> logo and spotlight as a <b>Community Supporter</b> on both GoDesi.com and NewYearEvesParty.com:</p>
<p style="margin:16px 0"><a href="${KFC_BLOG_NYEP}"><img src="${SITE}/images/supporters/kfc-karaoke-fun-club.jpg" alt="Karaoke Fun Club of Toms River NJ" style="width:100%;max-width:580px;border-radius:12px;border:2px solid #d97706;display:block"></a></p>
<ul style="padding-left:20px">
<li><b>NewYearEvesParty.com Supporter Spotlight:</b> <a href="${KFC_BLOG_NYEP}">${KFC_BLOG_NYEP}</a></li>
<li><b>GoDesi.com Supporter Spotlight:</b> <a href="${KFC_BLOG_GODESI}">${KFC_BLOG_GODESI}</a></li>
<li><b>Your Club Page on GoDesi:</b> <a href="${SITE}/clubs/karaoke-fun-club-toms-river">${SITE}/clubs/karaoke-fun-club-toms-river</a></li>
</ul>
<p>Please feel free to share your supporter link with all your club members and friends — we can't wait to celebrate and sing together on December 31st!</p>
<p>Warm regards,<br><b>Anil Aggarwal</b><br>GoDesi.com &amp; NewYearEvesParty.com · (732) 983-7958</p>
</div>`;

const giftsSubject =
  "NYE 2027 Raffle Prizes & Luxury Gift Hampers Announced — Watches, 5 Red Hampers & More!";

const giftsHtml = `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#1f2937;line-height:1.6">
<p>Hello NYE 2027 Guests, Sponsors &amp; Supporters,</p>
<p>We are excited to announce the <b>Live Raffle Prizes &amp; Luxury Gift Hampers</b> lined up for the <b>Grand New Year's Eve 2027 Party</b> on Thursday, December 31, 2026 at Royal Albert's Palace!</p>

<div style="border:2px solid #d97706;border-radius:12px;padding:16px;margin:16px 0;background:#fffbeb">
<p style="margin:0;font-size:16px;font-weight:700;color:#92400e">⌚ 3 Luxury Gold Watches (Live Raffle) — Sponsored by Realtor Anil Aggarwal</p>
<p style="margin:6px 0 12px;font-size:14px">Three lucky guests will win these sparkling gold-tone crystal watches in our live NYE raffle, courtesy of <a href="https://anilsellsnj.com/"><b>Realtor Anil Aggarwal</b></a>.</p>
<table width="100%" cellpadding="4" cellspacing="0" border="0"><tr>
<td width="33%" align="center"><img src="${SITE}/images/nye-gifts/watch-1.jpg" alt="Raffle Watch 1" style="width:100%;max-width:165px;border-radius:8px;border:1px solid #fcd34d"></td>
<td width="33%" align="center"><img src="${SITE}/images/nye-gifts/watch-2.jpg" alt="Raffle Watch 2" style="width:100%;max-width:165px;border-radius:8px;border:1px solid #fcd34d"></td>
<td width="33%" align="center"><img src="${SITE}/images/nye-gifts/watch-3.jpg" alt="Raffle Watch 3" style="width:100%;max-width:165px;border-radius:8px;border:1px solid #fcd34d"></td>
</tr></table>
</div>

<div style="border:2px solid #be123c;border-radius:12px;padding:16px;margin:16px 0;background:#fff1f2">
<p style="margin:0;font-size:16px;font-weight:700;color:#9f1239">🎁 5 Red Luxury Gift Hampers — Sponsored by Meridian Oil &amp; Gas</p>
<p style="margin:6px 0 12px;font-size:14px">Our Official Platinum Sponsor, <a href="${SITE}/business/meridian-oil-and-gas-mckinney"><b>Meridian Oil &amp; Gas</b></a>, is gifting <b>5 festive red 23-piece luxury spa &amp; home gift hampers</b>!</p>
<p style="margin:0;text-align:center"><img src="${SITE}/images/nye-gifts/meridian-red-hamper.jpg" alt="Meridian Oil & Gas Red Luxury Gift Hamper" style="width:100%;max-width:440px;border-radius:10px;border:1px solid #fda4af"></p>
</div>

<div style="border:1px dashed #d97706;border-radius:12px;padding:14px 16px;margin:16px 0;background:#fefce8">
<p style="margin:0;font-size:15px;font-weight:700;color:#78350f">✨ More Sponsor Gifts — Coming Soon!</p>
<ul style="margin:8px 0 0;padding-left:20px;font-size:14px">
<li><b>Suhag Jewelers</b> (Official Gold Sponsor) — special gifts to be confirmed soon!</li>
<li><b>Ahuja Perfumes / Ahuja Brands</b> (Official Gold Sponsor) — luxury fragrance gifts to be confirmed soon!</li>
</ul>
<p style="margin:8px 0 0;font-size:13px;color:#64748b">Suhag Jewelers &amp; Ahuja Perfumes teams: please reply to this email whenever you'd like to confirm your gift items so we can spotlight them right away!</p>
</div>

<p>We also warmly welcome <b>Karaoke Fun Club of Toms River, NJ (KFC)</b> as our newest Community Supporter!</p>
<p style="margin:16px 0">
<a href="${NYEP_EVENT_URL}" style="display:inline-block;background:#d97706;color:#fff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:8px;margin-right:8px">See Raffle &amp; Gifts on NewYearEvesParty.com →</a>
<a href="${EVENT_URL}" style="display:inline-block;background:#1e293b;color:#fff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:8px">View on GoDesi.com →</a>
</p>
<p>See you on New Year's Eve!<br><b>Anil Aggarwal</b><br>GoDesi.com &amp; NewYearEvesParty.com · (732) 983-7958</p>
</div>`;

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const NYE_EVENT_SLUGS = [NYE_2027_EVENT_SLUG, "singles-new-years-eve-party-2027-nj"];

async function main() {
  const send = process.argv.includes("--send");
  const events = await db.event.findMany({
    where: { slug: { in: NYE_EVENT_SLUGS } },
    select: { id: true, slug: true, title: true },
  });
  if (!events.length) {
    console.error(`No NYE events found for slugs: ${NYE_EVENT_SLUGS.join(", ")}`);
    process.exit(1);
  }

  const tickets = await db.ticket.findMany({
    where: { eventId: { in: events.map((e) => e.id) }, status: "CONFIRMED" },
    select: { buyerEmail: true, buyerName: true },
  });

  const recipients = new Map<string, string>();
  for (const t of tickets) {
    const email = t.buyerEmail.trim().toLowerCase();
    if (email) recipients.set(email, t.buyerName || email);
  }
  for (const extra of EXTRA_RECIPIENTS) {
    const email = extra.email.trim().toLowerCase();
    if (!recipients.has(email)) recipients.set(email, extra.name);
  }

  console.log(`Mode: ${send ? "SEND" : "DRY-RUN"}`);
  console.log(`1) KFC supporter email -> ${KFC_EMAIL}`);
  console.log(`2) Raffle & gifts email -> ${recipients.size} recipients:`);
  for (const [email, name] of Array.from(recipients.entries())) {
    console.log(`   - ${name} <${email}>`);
  }

  if (!send) return;

  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error("RESEND_API_KEY and EMAIL_FROM must be set to send");
    process.exit(1);
  }

  const kfcOk = await sendEmail({
    to: KFC_EMAIL,
    subject: kfcSubject,
    html: kfcHtml,
    replyTo: "godesibiz@gmail.com",
  });
  console.log(`KFC supporter email to ${KFC_EMAIL}: ${kfcOk ? "OK" : "FAILED"}`);
  await sleep(650);

  let sentCount = 0;
  let failedCount = 0;
  for (const [email] of Array.from(recipients.entries())) {
    const ok = await sendEmail({
      to: email,
      subject: giftsSubject,
      html: giftsHtml,
      replyTo: "godesibiz@gmail.com",
    });
    if (ok) sentCount += 1;
    else failedCount += 1;
    console.log(`Raffle/gifts email -> ${email}: ${ok ? "OK" : "FAILED"}`);
    await sleep(650);
  }

  const copyOk = await sendEmail({
    to: "godesibiz@gmail.com",
    subject: `[Copy] ${giftsSubject}`,
    html: giftsHtml,
  });
  console.log(
    `Done: kfc=${kfcOk ? "OK" : "FAILED"}, sent=${sentCount}, failed=${failedCount}, copy=${copyOk ? "OK" : "FAILED"}`,
  );
  if (!kfcOk || failedCount > 0 || !copyOk) {
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
