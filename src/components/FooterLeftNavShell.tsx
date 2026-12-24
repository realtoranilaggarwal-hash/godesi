"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  PostSidebarNav,
  type PostSidebarSection,
} from "@/components/PostSidebarNav";
import { LeftRailRadioPicker } from "@/components/QuickRadioPicker";

/**
 * Mirrors the 5 footer link tiers so every destination opened from the bottom
 * footer shows where it sits in the GoDesi link tree on the left side.
 */
const FOOTER_TIERS: PostSidebarSection[] = [
  {
    title: "📂 Directory",
    options: [
      { href: "/blog", icon: "📝", label: "Blog" },
      { href: "/bollywood", icon: "🎬", label: "Bollywood news" },
      { href: "/search", icon: "🪪", label: "Cards" },
      { href: "/categories", icon: "🧭", label: "Categories" },
      { href: "/guide", icon: "🗺️", label: "City guides" },
      { href: "/clubs", icon: "🎤", label: "Clubs" },
      { href: "/farmaish", icon: "🎶", label: "Farmaish (Song Requests)" },
      { href: "/farmaish/awards", icon: "🏆", label: "Best Singer Awards 2027" },
      { href: "/deals", icon: "🏷️", label: "Deals & offers" },
      { href: "/coupons", icon: "🎟️", label: "Coupons: buy, sell, free" },
      { href: "/shop", icon: "🛍️", label: "Desi shop" },
      { href: "/events", icon: "🎉", label: "Events" },
      { href: "/classifieds", icon: "📣", label: "Free desi classifieds" },
      { href: "/gigs", icon: "🛠️", label: "Gigs — services $5–$100" },
      { href: "/jobs", icon: "💼", label: "Jobs & mini jobs" },
      { href: "/leads", icon: "📋", label: "Leads" },
      { href: "/resources", icon: "🔗", label: "Links" },
      { href: "/news", icon: "📰", label: "News" },
      { href: "/find", icon: "🔎", label: "Search everything" },
      { href: "/travel", icon: "✈️", label: "Travel — flights & hotels" },
      { href: "/venues", icon: "🏛️", label: "Venues" },
    ],
  },
  {
    title: "🏪 For business",
    options: [
      { href: "/advertise", icon: "📢", label: "Advertise on Godesi" },
      { href: "/marketing-shop", icon: "🎯", label: "Marketing Shop" },
      { href: "/claim", icon: "✨", label: "Claim godesi.com/yourname" },
      { href: "/claim-business", icon: "✅", label: "How to claim your business" },
      { href: "/dashboard", icon: "📊", label: "Dashboard" },
      { href: "/tools", icon: "🧰", label: "Free business tools" },
      { href: "/website", icon: "🌐", label: "Custom websites" },
      { href: "/signup", icon: "➕", label: "List your business free" },
      { href: "/venues/join", icon: "🏛️", label: "List your venue" },
      { href: "/badge", icon: "🏅", label: "“Listed on Godesi” badge" },
      { href: "/pricing", icon: "⭐", label: "Membership plans" },
      { href: "/advertise/proposal", icon: "🤝", label: "Partnership packages" },
      { href: "/walloffame", icon: "🧱", label: "Wall of Fame — $10 a brick" },
      { href: "/website/examples", icon: "🖼️", label: "Website examples" },
      { href: "/why-godesi", icon: "💡", label: "Why Godesi" },
      { href: "/why-list", icon: "📈", label: "Why list on Godesi?" },
    ],
  },
  {
    title: "🤝 Community",
    options: [
      { href: "/ambassador/dashboard", icon: "📊", label: "Ambassador dashboard" },
      { href: "/ambassador", icon: "🤝", label: "Become an ambassador" },
      { href: "/connect", icon: "🫂", label: "Connect" },
      { href: "/alumni", icon: "🎓", label: "Find your batchmates" },
      { href: "/chatter", icon: "💬", label: "GoDesi Chatter" },
      { href: "/professionals", icon: "👔", label: "GoDesi Professionals" },
      { href: "/buzz", icon: "🌍", label: "#godesi social wall" },
      { href: "/earn", icon: "💸", label: "Money & side hustles" },
      { href: "/people", icon: "👥", label: "People on GoDesi" },
      { href: "/rishta/new", icon: "💍", label: "Post a Rishta profile" },
      { href: "/rewards", icon: "🎁", label: "Refer & earn rewards" },
      { href: "/rishta", icon: "❤️", label: "Rishta — marriage profiles" },
      { href: "/news/report", icon: "✍️", label: "Share news" },
    ],
  },
  {
    title: "📺 Live, media & daily",
    options: [
      { href: "/live/submit", icon: "➕", label: "Add radio or TV channel" },
      { href: "/desi-elite/apply", icon: "✨", label: "Apply for GoDesi Elite" },
      { href: "/astrology", icon: "🔮", label: "Astrology guides" },
      { href: "/pooja", icon: "🙏", label: "Book a video pooja" },
      { href: "/crypto-fear-greed", icon: "😱", label: "Crypto Fear & Greed" },
      { href: "/usd-to-inr", icon: "💱", label: "Dollar to rupee today" },
      { href: "/festivals", icon: "🪔", label: "Festival calendar" },
      { href: "/games", icon: "🎮", label: "Free games" },
      { href: "/desi-elite", icon: "🌟", label: "GoDesi Elite" },
      { href: "/desi-elite/awards", icon: "🏆", label: "GoDesi Elite Awards" },
      { href: "/media", icon: "🎙️", label: "GoDesi Media" },
      { href: "/media/join", icon: "🪪", label: "Join the media team" },
      { href: "/live-radio", icon: "🎧", label: "Listen live — desi radio" },
      { href: "/markets", icon: "📈", label: "Markets today" },
      { href: "/leaderboard", icon: "🏅", label: "Top contributors" },
      { href: "/trending", icon: "🔥", label: "Trending hashtags" },
      { href: "/visa-bulletin", icon: "🛂", label: "Visa Bulletin for India" },
      { href: "/live-tv", icon: "📺", label: "Watch live — desi TV" },
    ],
  },
  {
    title: "🏛️ Company",
    options: [
      { href: "/about", icon: "ℹ️", label: "About us" },
      { href: "/contact", icon: "✉️", label: "Contact us" },
      { href: "/cookies", icon: "🍪", label: "Cookie policy" },
      { href: "/faq", icon: "❓", label: "FAQ" },
      { href: "/complaints", icon: "⚠️", label: "How to file a complaint" },
      { href: "/privacy", icon: "🔒", label: "Privacy policy" },
      { href: "/refunds", icon: "💳", label: "Refund policy" },
      { href: "/report", icon: "🚩", label: "Report an issue" },
      { href: "/feeds", icon: "📡", label: "RSS feeds" },
      { href: "/sitemap", icon: "🗺️", label: "Sitemap" },
      { href: "/terms", icon: "📄", label: "Terms of service" },
      { href: "/safety", icon: "🛡️", label: "Trust & safety" },
    ],
  },
];

/**
 * Pages that already render their own dedicated left sidebar (dashboard,
 * posting rails, event section tabs, wedding/classifieds/directory rails).
 */
const OWN_LEFT_SIDEBAR_PREFIXES = [
  "/dashboard",
  "/listings/new",
  "/leads/new",
  "/jobs/new",
  "/events/new",
  "/clubs",
  "/connect/new",
  "/religious/new",
  "/news/report",
  "/rishta/new",
  "/chatter",
  "/trending",
  "/visa-bulletin",
  "/wedding",
  "/classifieds",
  "/categories",
  "/search",
  "/business",
  "/blog",
  "/resources",
  "/find",
  "/safety",
];

const ALL_FOOTER_HREFS = FOOTER_TIERS.flatMap((t) =>
  t.options.map((o) => o.href),
).sort((a, b) => b.length - a.length);

function matchFooterHref(pathname: string): string | null {
  if (!pathname || pathname === "/") return null;
  // Event detail pages (/events/<slug>) have their own EventJumpTabs left rail.
  if (pathname.startsWith("/events/") && pathname !== "/events/new") {
    return null;
  }
  for (const prefix of OWN_LEFT_SIDEBAR_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return null;
    }
  }
  for (const href of ALL_FOOTER_HREFS) {
    if (pathname === href || pathname.startsWith(`${href}/`)) {
      return href;
    }
  }
  return null;
}

export function FooterLeftNavShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const activeHref = matchFooterHref(pathname);

  if (!activeHref) {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      <aside className="w-full shrink-0 space-y-3 lg:sticky lg:top-32 lg:w-56">
        <PostSidebarNav
          title="Explore GoDesi"
          sections={FOOTER_TIERS}
          activeHref={activeHref}
        />
        <div className="hidden lg:block">
          <LeftRailRadioPicker />
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
