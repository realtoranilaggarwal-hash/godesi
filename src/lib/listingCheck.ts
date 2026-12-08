import { db } from "@/lib/db";
import { escapeHtml, sendEmail, shell } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { LISTING_CHECK_DAYS, LISTING_REPLY_DAYS } from "@/lib/listings";

/** Daily batch cap so one run stays well inside the cron time limit. */
const BATCH = 50;

/**
 * Emails sellers whose Buy & sell items have gone a month without a word and
 * asks if they are still for sale. An item nobody answers for drops off the
 * marketplace after LISTING_REPLY_DAYS (see listingWhere) until the seller
 * taps "Yes, still available" or edits it.
 */
export async function sendListingAvailabilityChecks() {
  const unanswered = {
    kind: "MARKETPLACE" as const,
    status: "APPROVED" as const,
    availabilityAskedAt: null,
    confirmedAt: { lt: new Date(Date.now() - LISTING_CHECK_DAYS * 86_400_000) },
  };
  const due = await db.listing.findMany({
    where: unanswered,
    orderBy: { confirmedAt: "asc" },
    take: BATCH,
    select: {
      id: true,
      slug: true,
      title: true,
      owner: { select: { email: true, name: true } },
    },
  });

  const results: { slug: string; sent: boolean }[] = [];
  for (const listing of due) {
    if (!listing.owner.email) {
      results.push({ slug: listing.slug, sent: false });
      continue;
    }
    const title = escapeHtml(listing.title);
    const sent = await sendEmail({
      to: listing.owner.email,
      subject: `Is "${listing.title}" still for sale?`,
      html: shell(
        "Still for sale?",
        `<p>Hi ${escapeHtml(listing.owner.name ?? "there")},</p>
      <p>Your item <a href="${siteUrl()}/listings/${listing.slug}"><b>${title}</b></a> has been on GoDesi Buy &amp; sell for over ${LISTING_CHECK_DAYS} days. Is it still available?</p>
      <p><a href="${siteUrl()}/dashboard/listings" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#059669;color:#fff;font-weight:700;text-decoration:none">Yes, still available →</a></p>
      <p>Sold it? Remove it from the same page. If we don't hear back in ${LISTING_REPLY_DAYS} days we'll hide it from Buy &amp; sell — you can bring it back any time.</p>`,
      ),
    });
    if (sent) {
      // Skip items the seller confirmed or edited while this batch ran.
      await db.listing.updateMany({
        where: { id: listing.id, ...unanswered },
        data: { availabilityAskedAt: new Date() },
      });
    }
    results.push({ slug: listing.slug, sent: Boolean(sent) });
  }
  return results;
}
