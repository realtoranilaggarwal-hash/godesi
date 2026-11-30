import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui";
import { siteUrl } from "@/lib/format";
import { MEDIA_UPGRADE_HREF, MEDIA_UPGRADE_PRICE_USD } from "@/lib/plans";
import { RSS_GUIDE_PATH } from "@/lib/rssGuide";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "RSS feeds explained: show your website's latest posts on GoDesi",
  description: `What an RSS feed is, how to find yours on WordPress, Wix, Squarespace, Blogger, Shopify or Substack, and how Featured GoDesi cards show your 5 latest posts. No website yet? GoDesi builds one with an RSS feed for $${WEBSITE_OFFER.customPriceUsd}.`,
  alternates: { canonical: `${siteUrl()}${RSS_GUIDE_PATH}` },
};

const FIND_FEED: { platform: string; feed: string }[] = [
  { platform: "WordPress", feed: "yoursite.com/feed" },
  { platform: "Wix", feed: "yoursite.com/blog-feed.xml" },
  {
    platform: "Squarespace",
    feed: "yoursite.com/blog?format=rss (use your blog page's address)",
  },
  {
    platform: "Blogger",
    feed: "yourblog.blogspot.com/feeds/posts/default?alt=rss",
  },
  { platform: "Shopify", feed: "yourstore.com/blogs/news.atom" },
  { platform: "Substack", feed: "yourname.substack.com/feed" },
  { platform: "Medium", feed: "medium.com/feed/@yourname" },
];

const LINK = "font-semibold text-indigo-700 underline";

export default function RssFeedGuidePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href="/dashboard/profile"
        className="text-sm font-semibold text-indigo-700 underline"
      >
        ← Back to editing your card
      </Link>

      <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-5 py-8 text-white sm:px-8">
        <p className="text-sm font-bold uppercase tracking-wide text-white/80">
          📰 RSS feeds, explained
        </p>
        <h1 className="mt-1 text-3xl font-black leading-tight sm:text-4xl">
          Show your website&apos;s latest posts on your GoDesi card
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-white/90">
          Write a post on your own website once, and it shows up on GoDesi by
          itself, with a link back to your site.
        </p>
      </section>

      <Card>
        <h2 className="text-xl font-bold text-slate-900">
          What is an RSS feed?
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          An RSS feed is a page on your website that lists your newest posts
          (title, date, a short summary and a link) in a standard format other
          sites can read. Most website builders make one for your blog
          automatically. It usually ends in <strong>/feed</strong>,{" "}
          <strong>/rss</strong> or <strong>.xml</strong>.
        </p>
      </Card>

      <Card>
        <h2 className="text-xl font-bold text-slate-900">
          How it works on GoDesi
        </h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>Find your feed address (see the list below).</li>
          <li>
            Open{" "}
            <Link href="/dashboard/profile" className={LINK}>
              your business card
            </Link>{" "}
            and paste it into <strong>Your website&apos;s RSS feed</strong>,
            then save.
          </li>
          <li>
            Your <strong>5 latest posts</strong> appear on your GoDesi card,
            each linking to your website. Visitors read the full post on your
            site.
          </li>
          <li>
            Post something new on your website and GoDesi picks it up within a
            few hours. Nothing to re-paste.
          </li>
        </ol>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          The RSS feed box is part of the <strong>Featured</strong> plan ($
          {MEDIA_UPGRADE_PRICE_USD} a year), which also shows every photo in
          your Google Photos album and your whole YouTube playlist.{" "}
          <Link href={MEDIA_UPGRADE_HREF} className={LINK}>
            Upgrade to Featured →
          </Link>
        </p>
      </Card>

      <Card>
        <h2 className="text-xl font-bold text-slate-900">
          Where to find your feed
        </h2>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {FIND_FEED.map((row) => (
            <li
              key={row.platform}
              className="flex flex-wrap justify-between gap-2 py-2"
            >
              <span className="font-semibold text-slate-800">
                {row.platform}
              </span>
              <code className="text-slate-600">{row.feed}</code>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate-700">
          Not sure it works? Paste the address into the free{" "}
          <a
            href="https://validator.w3.org/feed/"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            W3C Feed Validator
          </a>
          . If it says the feed is valid, GoDesi can read it.
        </p>
      </Card>

      <Card className="border-fuchsia-200 bg-fuchsia-50">
        <h2 className="text-xl font-bold text-slate-900">
          No website or no feed yet?
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          GoDesi can build you a custom website with a blog and an RSS feed for{" "}
          <strong>${WEBSITE_OFFER.customPriceUsd}</strong>. Your posts then show
          on your GoDesi card automatically.
        </p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link
            href="/website/custom"
            className="rounded-xl bg-fuchsia-600 px-4 py-2 font-semibold text-white hover:bg-fuchsia-700"
          >
            See custom websites →
          </Link>
          <a
            href={WEBSITE_OFFER.ownerPhoneTel}
            className="rounded-xl bg-white px-4 py-2 font-semibold text-fuchsia-700 ring-1 ring-fuchsia-300 hover:bg-fuchsia-100"
          >
            📞 Call Anil: {WEBSITE_OFFER.ownerPhoneDisplay}
          </a>
        </div>
      </Card>
    </div>
  );
}
