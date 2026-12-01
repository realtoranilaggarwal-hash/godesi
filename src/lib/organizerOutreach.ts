import { db } from "@/lib/db";
import { escapeHtml, sendEmail, shell, emailEnabled } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { canonicalEmail, inviteOptOutUrl } from "@/lib/invites";
import { PLATFORM_FEE_BPS } from "@/lib/connect";
import { PLANS } from "@/lib/plans";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";
import { SITE } from "@/lib/site";

/**
 * "Push your event to GoDesi" emails to desi / South Asian event organisers:
 * email 1, then reminders on day 4 and day 10. New addresses go out region by
 * region (NJ, then PA, then NY, then the rest of the USA). Addresses come from
 * `ORGANIZER_PROSPECTS` and from event-running businesses in the imported desi
 * directories that never got the older one-off invite. An address stops when
 * it opts out, is already getting a partner proposal, or its owner has joined
 * GoDesi and posted an event.
 */
export const ORGANIZER_CAMPAIGN = "organizer-push-2027";
const DAY_MS = 24 * 60 * 60 * 1000;
const REMINDER_DAYS = [4, 10];
/** The cron runs once a day, so a reminder is due a little before the exact hour. */
const RUN_SLACK_MS = 60 * 60 * 1000;
/** Resend's daily quota is shared with receipts, the Oak Tree emails and the morning email. */
const DAILY_LIMIT = 20;

export type OrganizerRegion = "NJ" | "PA" | "NY" | "US";
/** GoDesi's "Connecting You With the Desi Community" YouTube Short. */
const INTRO_VIDEO_URL = "https://www.youtube.com/shorts/u6l4KnKUQuY";
const INTRO_VIDEO_THUMB = "https://i.ytimg.com/vi/u6l4KnKUQuY/hqdefault.jpg";

const REGION_ORDER: OrganizerRegion[] = ["NJ", "PA", "NY", "US"];

export type OrganizerProspect = {
  email: string;
  name: string;
  region: OrganizerRegion;
  /** Public page the address was taken from. */
  source: string;
};

/** Only addresses published on the organiser's own website. */
export const ORGANIZER_PROSPECTS: OrganizerProspect[] = [
  { email: "info@fianynjct.org", name: "Federation of Indian Associations NY-NJ-CT", region: "NJ", source: "https://fianynjct.org" },
  { email: "info@sanskritiofnj.org", name: "Sanskriti of New Jersey", region: "NJ", source: "https://sanskritiofnj.org" },
  { email: "icsofnj@hotmail.com", name: "Indian Culture Society of NJ", region: "NJ", source: "https://icsnj.org" },
  { email: "ibausa2023@gmail.com", name: "Indian Business Association", region: "NJ", source: "https://ibausa.org" },
  { email: "contact@indiasquare.org", name: "IndiaSquare Jersey City", region: "NJ", source: "https://indiasquare.com" },
  { email: "iacfnj@yahoo.com", name: "Indo-American Cultural Foundation of NJ", region: "NJ", source: "https://iacfnj.org" },
  { email: "info@gotimedjs.com", name: "Luxe Event Group", region: "NJ", source: "https://gotimedjs.com" },
  { email: "info@eventscapture.com", name: "Events Capture", region: "NY", source: "https://eventscapture.com" },
];

/** Directory trades that run desi events: halls, temples, planners, associations. */
const EVENT_TRADE =
  /planner|banquet|ballroom|hall|temple|mandir|masjid|mosque|gurudwara|gurdwara|auditorium|convention|event|association|society|cultural/i;

function regionOf(state: string | null): OrganizerRegion {
  return state === "NJ" || state === "PA" || state === "NY" ? state : "US";
}

/**
 * Hand-checked list plus event-running businesses from the imported desi
 * directories (`Prospect`), keyed by canonical email. `fresh` marks directory
 * rows that have never had the older one-off invite.
 */
async function allProspects() {
  const byEmail = new Map<string, OrganizerProspect & { fresh: boolean }>();
  const rows = await db.prospect.findMany({
    where: { email: { not: null } },
    select: { name: true, trade: true, state: true, email: true, sourceUrl: true, status: true, invitedAt: true },
    orderBy: { createdAt: "asc" },
  });
  for (const row of rows) {
    if (!EVENT_TRADE.test(row.trade)) continue;
    const email = canonicalEmail(row.email ?? "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    const fresh = row.status === "NEW" && !row.invitedAt;
    const prev = byEmail.get(email);
    if (prev && (prev.fresh || !fresh)) continue;
    byEmail.set(email, { email, name: row.name, region: regionOf(row.state), source: row.sourceUrl, fresh });
  }
  for (const p of ORGANIZER_PROSPECTS) {
    byEmail.set(canonicalEmail(p.email), { ...p, email: canonicalEmail(p.email), fresh: true });
  }
  return byEmail;
}

type ProspectMap = Awaited<ReturnType<typeof allProspects>>;

export function organizerPushEmail(step: number, email: string, name: string) {
  const who = escapeHtml(name);
  const push = `${siteUrl()}/events/push`;
  const pricing = `${siteUrl()}/pricing`;
  const freeFee = PLATFORM_FEE_BPS / 100;
  const subject =
    step === 0
      ? `${name}: promote your next event free on GoDesi.com`
      : step === 1
        ? `Reminder: push your next event to GoDesi (free)`
        : `Last reminder: your events on GoDesi.com`;
  const intro =
    step === 0
      ? `<p style="margin:0 0 12px">Namaste! I'm Anil from <b>GoDesi.com</b>, the desi community site for New
         Jersey and the USA. We'd love to help the <b>${who}</b> team reach more of the community with your
         next event.</p>`
      : `<p style="margin:0 0 12px">Namaste! A quick reminder that <b>${who}</b> can list its next event on
         <b>GoDesi.com</b> for free. It takes about two minutes.</p>`;
  const html = shell(
    "Push your event to GoDesi in 1-2-3",
    `${intro}
     <p style="margin:0 0 6px"><b>Already on Sulekha, Eventbrite or Facebook?</b> Paste that link on
     <a href="${push}" style="color:#4f46e5;font-weight:700">GoDesi Push</a>. GoDesi fills in the date, venue and
     poster, and you press Publish.</p>
     <ul style="margin:0 0 12px;padding-left:18px">
       <li><b>Listing is free</b>, unlimited events.</li>
       <li><b>Low ticket fees:</b> 0% GoDesi fee on the ${PLANS.PRO.name} and ${PLANS.PREMIUM.name} plans, and
       ${freeFee}% on the ${PLANS.FREE.name} plan. The card processor charges its own fee (about 2.9% + 30¢ per
       ticket), paid to them. <a href="${pricing}" style="color:#4f46e5">See plans</a></li>
       <li><b>Share your pictures:</b> link a Google Photos album and it shows as a gallery on your event page.</li>
       <li><b>Reviews:</b> show what guests said about your past events.</li>
       <li><b>Discount coupons:</b> make as many ticket codes as you like, e.g. early-bird or sponsor codes.</li>
     </ul>
     <p style="margin:0 0 16px"><a href="${push}"
       style="display:inline-block;background:#4f46e5;color:#fff;font-weight:800;padding:12px 18px;border-radius:12px;text-decoration:none">
       Push your event to GoDesi →</a></p>
     <p style="margin:0 0 6px"><b>See GoDesi in 30 seconds:</b></p>
     <p style="margin:0 0 16px"><a href="${INTRO_VIDEO_URL}" style="text-decoration:none">
       <img src="${INTRO_VIDEO_THUMB}" alt="▶ Watch: Connecting You With the Desi Community" width="240"
         style="display:block;width:240px;max-width:100%;border-radius:12px;border:0" /></a>
       <a href="${INTRO_VIDEO_URL}" style="color:#e11d48;font-weight:700">▶ Watch the video on YouTube</a></p>
     <p style="margin:0 0 12px">Questions? Call or text Anil at
     <a href="${WEBSITE_OFFER.ownerPhoneTel}">${WEBSITE_OFFER.ownerPhoneDisplay}</a>, or just reply to this email.</p>
     <p style="margin:14px 0 0;font-size:12px;color:#94a3b8">We emailed you because this address is listed publicly
     as the contact for ${who}. You'll get at most two reminders.
     <a href="${inviteOptOutUrl(email)}" style="color:#94a3b8">Never email me again</a>, or write to
     ${SITE.supportEmail}. GoDesi.com, ${SITE.mailingAddress}.</p>`,
  );
  return { subject, html };
}

async function enroll(prospects: ProspectMap) {
  const existing = new Set(
    (
      await db.localOutreach.findMany({
        where: { campaign: ORGANIZER_CAMPAIGN },
        select: { email: true },
      })
    ).map((r) => r.email),
  );
  const fresh = Array.from(prospects.values())
    .filter((p) => p.fresh && !existing.has(p.email))
    .map((p) => p.email);
  if (fresh.length) {
    await db.localOutreach.createMany({
      data: fresh.map((email) => ({ campaign: ORGANIZER_CAMPAIGN, email })),
      skipDuplicates: true,
    });
  }
  return fresh.length;
}

async function stopReason(email: string, step: number, prospects: ProspectMap) {
  const prospect = prospects.get(email);
  if (!prospect) return "removed";
  // The older one-off directory invite reached them while they were queued here.
  if (step === 0 && !prospect.fresh) return "invited";
  const optedOut = await db.inviteOptOut.findUnique({ where: { emailCanonical: email } });
  if (optedOut) return "unsubscribed";
  const partner = await db.partnerFollowUp.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (partner) return "partner";
  const member = await db.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, events: { some: {} } },
    select: { id: true },
  });
  if (member) return "joined";
  return null;
}

/** Daily: due reminders first, then new addresses region by region, up to the daily limit. */
export async function sendOrganizerInvites(limit = DAILY_LIMIT) {
  const prospects = await allProspects();
  const enrolled = await enroll(prospects);
  const regionRank = (email: string) =>
    REGION_ORDER.indexOf(prospects.get(email)?.region ?? "US");
  if (!emailEnabled()) return { enrolled, sent: 0, stopped: 0, skipped: "email disabled" };

  const now = Date.now();
  const open = await db.localOutreach.findMany({
    where: { campaign: ORGANIZER_CAMPAIGN, stoppedAt: null },
    orderBy: { createdAt: "asc" },
  });
  const due = open
    .filter((row) => {
      if (row.step === 0) return true;
      const days = REMINDER_DAYS[row.step - 1];
      return days !== undefined && row.firstSentAt && now >= row.firstSentAt.getTime() + days * DAY_MS - RUN_SLACK_MS;
    })
    .sort(
      (a, b) =>
        Number(a.step === 0) - Number(b.step === 0) ||
        (a.step === 0 ? regionRank(a.email) - regionRank(b.email) : 0),
    );

  let sent = 0;
  let stopped = 0;
  for (const row of due) {
    if (sent >= limit) break;
    const reason = await stopReason(row.email, row.step, prospects);
    if (reason) {
      await db.localOutreach.update({
        where: { id: row.id },
        data: { stoppedAt: new Date(), stopReason: reason },
      });
      stopped += 1;
      continue;
    }
    const prospect = prospects.get(row.email)!;
    const { subject, html } = organizerPushEmail(row.step, row.email, prospect.name);
    const ok = await sendEmail({ to: row.email, subject, html, replyTo: SITE.alertsEmail });
    if (!ok) break;
    // The older one-off directory invite skips anyone already contacted here.
    await db.prospect.updateMany({
      where: { email: { equals: row.email, mode: "insensitive" }, invitedAt: null },
      data: { invitedAt: new Date() },
    });
    const step = row.step + 1;
    await db.localOutreach.update({
      where: { id: row.id },
      data: {
        step,
        lastSentAt: new Date(),
        ...(row.step === 0 ? { firstSentAt: new Date() } : {}),
        ...(step > REMINDER_DAYS.length ? { stoppedAt: new Date(), stopReason: "done" } : {}),
      },
    });
    sent += 1;
  }
  return { enrolled, sent, stopped, open: open.length - stopped };
}
