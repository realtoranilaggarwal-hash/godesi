import type { Metadata } from "next";
import Link from "next/link";
import { Card, LinkButton } from "@/components/ui";
import { VideoEmbed } from "@/components/VideoEmbed";
import { BUSINESS_FEED_MAX } from "@/lib/businessFeed";
import { WEBSITE_BLOG_POST_PLANS } from "@/lib/websiteOffer";

export const metadata: Metadata = {
  title: "Automated content from your website on your GoDesi card",
  description:
    "GoDesi can build your website with fresh posts every week or day, and show your latest posts on your GoDesi card automatically. Already have a site with an RSS feed? Add it to your card.",
  alternates: { canonical: "/automated-content" },
};

/** YouTube explainer on RSS feeds; the section is hidden while this is null. */
const RSS_VIDEO_URL: string | null = null;

const FEED_EXAMPLES = [
  { site: "WordPress", url: "yoursite.com/feed" },
  { site: "Blogger", url: "yoursite.com/feeds/posts/default" },
  { site: "Wix", url: "yoursite.com/blog-feed.xml" },
  { site: "Squarespace", url: "yoursite.com/blog?format=rss" },
  { site: "Shopify", url: "yoursite.com/blogs/news.atom" },
];

export default function AutomatedContentPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">🔄 Automated content from your website on your GoDesi card</h1>
        <p className="text-slate-600">
          Your GoDesi card can show your {BUSINESS_FEED_MAX} latest posts by itself, each linking
          back to your website. Every new post you publish appears here without you lifting a
          finger, so your card always looks active.
        </p>
      </div>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">1. No website, or no time to write? GoDesi does it for you</h2>
        <p className="text-sm text-slate-700">
          GoDesi.com designs your website and adds fresh posts every week or every day, written
          around your business and the topics you pick. Each post comes with a picture and
          hashtags to share. We then show the {BUSINESS_FEED_MAX} newest posts on your GoDesi card.
        </p>
        <ul className="space-y-1 text-sm">
          {WEBSITE_BLOG_POST_PLANS.map((plan) => (
            <li key={plan.name} className="flex justify-between gap-3 border-b border-slate-100 pb-1">
              <span>
                <span className="font-semibold">{plan.name}</span>{" "}
                <span className="text-slate-500">· {plan.detail}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap font-semibold">{plan.price}</span>
            </li>
          ))}
        </ul>
        <LinkButton href="/website">Get my website with automatic posts</LinkButton>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">2. Already have a website with an RSS feed? Add it to your card</h2>
        <p className="text-sm text-slate-700">
          Paste your feed link under “Your website&apos;s RSS feed” in your business profile, and
          your {BUSINESS_FEED_MAX} latest posts show on your card from then on. This is included
          with a Featured card or a paid plan.
        </p>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/dashboard/profile">Add my RSS feed</LinkButton>
          <LinkButton href="/pricing" variant="secondary">
            See Featured and plans
          </LinkButton>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">What is an RSS feed?</h2>
        <p className="text-sm text-slate-700">
          An RSS feed is a page on your website that lists your newest blog posts or news in a
          format other sites can read. When you publish something new, the feed updates, and
          GoDesi picks it up and shows it on your card. Most website builders make one for you;
          it usually lives at an address like these:
        </p>
        <ul className="space-y-1 text-sm">
          {FEED_EXAMPLES.map((ex) => (
            <li key={ex.site}>
              <span className="font-semibold">{ex.site}:</span>{" "}
              <code className="rounded bg-slate-100 px-1">{ex.url}</code>
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-600">
          Not sure what yours is?{" "}
          <Link href="/contact" className="font-semibold text-indigo-700 hover:underline">
            Send us your website
          </Link>{" "}
          and we&apos;ll find it for you.
        </p>
        <VideoEmbed url={RSS_VIDEO_URL} title="What is an RSS feed?" />
      </Card>
    </div>
  );
}
