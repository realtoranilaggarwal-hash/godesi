import { db } from "@/lib/db";
import { goldProgramSlugs } from "@/lib/deals";
import { escapeHtml, sendEmail, shell } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { formatGoldPrice } from "@/lib/goldPrice";

const nyDay = (d: Date) => d.toLocaleDateString("en-US", { timeZone: "America/New_York" });

export function goldReminderEmail(
  business: { name: string; slug: string },
  last: { cents: number; updatedAt: Date | null } | null,
) {
  const lastLine = last
    ? `Yesterday's price on GoDesi: <b>${formatGoldPrice(last.cents)}</b>${
        last.updatedAt
          ? ` (typed ${last.updatedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" })})`
          : ""
      }.`
    : `No price yet, so your gold bar says <b>"Call for today's rate"</b>.`;
  return {
    subject: `Good morning! Please update today's gold price for ${business.name}`,
    html: shell(
      `🪙 Today's gold price for ${escapeHtml(business.name)}`,
      `<p>Namaste! Please type today's spot price for a <b>1 oz gold bar</b> so GoDesi shoppers see the right rate.</p>
      <p>${lastLine}</p>
      <ol style="padding-left:18px;line-height:1.7">
        <li>Sign in at GoDesi.com with the store's email.</li>
        <li>Open <b>Dashboard → Deals</b>.</li>
        <li>Type today's price (for example 4920.19) and tap Save.</li>
      </ol>
      <p><a href="${siteUrl()}/dashboard/deals" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#b45309;color:#fff;font-weight:700;text-decoration:none">Update today's price →</a></p>
      <p style="font-size:14px;color:#475569">It takes 10 seconds. The gold bar on your
      <a href="${siteUrl()}/business/${business.slug}">GoDesi page</a> and your gold-price banners update within 10 minutes.</p>
      <p style="font-size:13px;color:#64748b">Questions? Call Anil at (732) 983-7958 or reply to this email.</p>`,
    ),
  };
}

/** Daily cron: asks each gold-price jeweler's staff to type today's price, unless already done today. */
export async function sendGoldPriceReminders(now = new Date()) {
  const slugs = await goldProgramSlugs(now);
  const businesses = await db.business.findMany({
    where: { slug: { in: slugs }, status: "APPROVED" },
    select: {
      name: true,
      slug: true,
      owner: { select: { email: true } },
      deals: {
        where: { goldPriceCents: { not: null } },
        orderBy: { goldPriceUpdatedAt: "desc" },
        take: 1,
        select: { goldPriceCents: true, goldPriceUpdatedAt: true },
      },
    },
  });
  const results: { slug: string; sent: boolean; reason?: string }[] = [];
  for (const business of businesses) {
    const deal = business.deals[0];
    if (deal?.goldPriceUpdatedAt && nyDay(deal.goldPriceUpdatedAt) === nyDay(now)) {
      results.push({ slug: business.slug, sent: false, reason: "updated today" });
      continue;
    }
    if (!business.owner?.email) {
      results.push({ slug: business.slug, sent: false, reason: "unclaimed" });
      continue;
    }
    const { subject, html } = goldReminderEmail(
      business,
      deal?.goldPriceCents ? { cents: deal.goldPriceCents, updatedAt: deal.goldPriceUpdatedAt } : null,
    );
    results.push({ slug: business.slug, sent: await sendEmail({ to: business.owner.email, subject, html }) });
  }
  return results;
}
