"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

type NavItem = { href: string; label: string };
type NavTier = { id: string; title: string; items: NavItem[] };

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="currentColor"
      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
        open ? "rotate-180" : ""
      }`}
    >
      <path
        fillRule="evenodd"
        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

const KIND_TO_POST_PATH: Record<string, string> = {
  PROPERTY_SALE: "/dashboard/post/property-sale",
  PROPERTY_RENT: "/dashboard/post/property-rent",
  ROOM_OFFERED: "/dashboard/post/room-offered",
  ROOM_WANTED: "/dashboard/post/room-wanted",
  MARKETPLACE: "/dashboard/post/marketplace",
};

function itemActive(
  pathname: string,
  href: string,
  kindParam: string | null,
) {
  if (href.includes("#")) return false;
  if (href === "/dashboard") return pathname === "/dashboard";
  if (
    kindParam &&
    KIND_TO_POST_PATH[kindParam] &&
    Object.values(KIND_TO_POST_PATH).includes(pathname)
  ) {
    return href === KIND_TO_POST_PATH[kindParam];
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const ACTIVE_TAB_CLASS =
  "ml-2 border-l-4 border-indigo-700 bg-indigo-100 font-extrabold text-indigo-950 shadow-[inset_0_3px_6px_rgba(30,27,75,0.28),inset_2px_0_4px_rgba(30,27,75,0.18)] ring-1 ring-inset ring-indigo-300";

const INACTIVE_TAB_CLASS =
  "font-medium text-slate-700 hover:bg-slate-100 hover:text-indigo-700";

/**
 * Left-side navigation for the client dashboard (/dashboard/*).
 * All sections and tabs stay visible on the left; Events, Gigs, and Listings
 * are separate tabs, and the active tab renders bold and pressed inward.
 */
export function DashboardSidebar({
  businessSlug,
  isAgent = false,
  overviewHref = "/dashboard",
  signOut,
  profileHelp,
}: {
  businessSlug?: string | null;
  isAgent?: boolean;
  overviewHref?: string;
  signOut: ReactNode;
  profileHelp?: ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const kindParam = searchParams.get("kind");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toggledTiers, setToggledTiers] = useState<Record<string, boolean>>({});
  const [hoveredTier, setHoveredTier] = useState<string | null>(null);
  const overviewActive = pathname === "/dashboard";

  const tiers: NavTier[] = [
    {
      id: "profile",
      title: "1. Profile & Card",
      items: [
        { href: "/dashboard/profile", label: "My business profile" },
        { href: "/dashboard/me", label: "My personal profile" },
        { href: "/dashboard/interests", label: "My interests" },
        { href: "/dashboard/media", label: "Manage gallery" },
        { href: "/dashboard/packages", label: "Packages & pricing" },
        { href: "/dashboard/reviews", label: "Reviews on my card" },
        { href: "/dashboard/stats", label: "📊 Page stats" },
        ...(businessSlug
          ? [{ href: "/dashboard/card", label: "🪪 View my digital card" }]
          : []),
        ...(isAgent
          ? [{ href: "/dashboard/agent", label: "Agent credentials" }]
          : []),
      ],
    },
    {
      id: "post",
      title: "2. Post on GoDesi",
      items: [
        { href: "/dashboard/post/property-sale", label: "🏠 Property for sale" },
        { href: "/dashboard/post/property-rent", label: "🔑 Property for rent" },
        { href: "/dashboard/post/room-offered", label: "🛏️ Room available" },
        { href: "/dashboard/post/room-wanted", label: "🔎 Looking for a room" },
        { href: "/dashboard/post/marketplace", label: "🛍️ Something to sell" },
        { href: "/dashboard/deals", label: "🏷️ A deal or coupon" },
        {
          href: "/dashboard/post/requirement",
          label: "📋 A requirement — get quotes",
        },
        { href: "/dashboard/post/job", label: "💼 Post a job" },
        { href: "/chatter", label: "💬 GoDesi Chatter (wall post)" },
        { href: "/dashboard/post/club", label: "🎤 Club" },
        { href: "/dashboard/post/connect", label: "🤝 Connect profile" },
        {
          href: "/dashboard/post/worship",
          label: "🛕 Temple / place of worship",
        },
        { href: "/dashboard/post/news", label: "📰 News / report" },
        {
          href: "/dashboard/post/rishta",
          label: "💍 Matrimonial (Rishta) profile",
        },
      ],
    },
    {
      id: "events",
      title: "3. Events",
      items: [
        { href: "/dashboard/post/event", label: "➕ Post an event" },
        { href: "/dashboard/tickets", label: "🎟️ My tickets & events" },
        { href: "/dashboard/coupons", label: "🏷️ Event coupons" },
        { href: "/dashboard/payouts", label: "💸 Event payouts" },
      ],
    },
    {
      id: "gigs",
      title: "4. Gigs",
      items: [
        { href: "/dashboard/gigs", label: "🛠️ My gigs" },
        { href: "/dashboard/requirements", label: "📋 My requirements" },
        { href: "/dashboard/gig-payouts", label: "💸 Gig payouts" },
      ],
    },
    {
      id: "listings",
      title: "5. Listings",
      items: [
        { href: "/dashboard/listings", label: "🗂️ My posts & listings" },
        { href: "/dashboard/jobs", label: "💼 My jobs" },
      ],
    },
    {
      id: "leads",
      title: "6. Leads, Bookings & Deals",
      items: [
        { href: "/dashboard/bookings", label: "📅 Bookings" },
        { href: "/dashboard/deals", label: "🏷️ Deals & offers" },
        { href: "/dashboard/card-leads", label: "Card leads" },
        { href: "/dashboard/scan-card", label: "📷 Scan card" },
        { href: "/dashboard/leads", label: "Unlocked leads" },
        { href: "/dashboard/browse-leads", label: "Browse leads" },
      ],
    },
    {
      id: "package",
      title: "7. My Package",
      items: [{ href: "/dashboard/plan", label: "⭐ My package" }],
    },
    {
      id: "advertise",
      title: "8. Advertise",
      items: [
        { href: "/dashboard/advertise", label: "📢 Advertise" },
        { href: "/dashboard/ads", label: "📊 My ads & stats" },
        { href: "/media-kit", label: "📄 GoDesi flyers (media kit)" },
        { href: "/dashboard/advertise#book", label: "📐 See sizes & rates" },
        {
          href: "/advertise/proposal",
          label: "🎆 New Year’s Eve Partnership — $500 / $2,000",
        },
        { href: "/marketing-shop", label: "🛍️ GoDesi Marketing Shop" },
        { href: "/resources", label: "🔗 Links & resources" },
        { href: "/pricing", label: "💳 Membership plans & pricing" },
      ],
    },
    {
      id: "walloffame",
      title: "9. Wall of Fame",
      items: [
        { href: "/walloffame", label: "🧱 Wall of Fame" },
        { href: "/walloffame#free-bricks", label: "🎁 Get free bricks" },
        { href: "/walloffame#book-brick", label: "🏗️ Book a brick" },
        { href: "/walloffame#who-booked", label: "🏆 See who booked it" },
      ],
    },
    {
      id: "tools",
      title: "10. Tools & Money",
      items: [
        { href: "/earn", label: "💸 Money & side hustles" },
        { href: "/tools", label: "🧰 Free business tools" },
        { href: "/website", label: "🌐 Custom websites" },
        { href: "/marketing", label: "📈 Free SEO & marketing" },
        { href: "/usd-to-inr", label: "💱 USD to INR today" },
        { href: "/visa-bulletin", label: "🛂 Visa Bulletin" },
        { href: "/crypto-fear-greed", label: "😱 Crypto mood" },
        { href: "/guide", label: "🗺️ City guides" },
      ],
    },
    {
      id: "community",
      title: "11. Community & Live",
      items: [
        { href: "/clubs", label: "🎤 Clubs" },
        { href: "/live-radio", label: "🎧 Live Desi Radio" },
        { href: "/live-tv", label: "📺 Live Desi TV" },
        { href: "/daily", label: "☀️ GoDesi Daily" },
        { href: "/festivals", label: "🪔 Festival calendar" },
        { href: "/pooja", label: "🙏 Video pooja" },
        { href: "/alumni", label: "🎓 Find batchmates" },
        { href: "/buzz", label: "🌍 #godesi social wall" },
        { href: "/trending?tag=%23godesi", label: "🔥 #godesi live trending" },
        { href: "/games", label: "🎮 Free games" },
      ],
    },
    {
      id: "account",
      title: "12. Rewards & Account",
      items: [
        { href: "/dashboard/rewards", label: "🎁 Refer & earn" },
        { href: "/dashboard/perks", label: "🎉 Member perks" },
        { href: "/dashboard/offers", label: "Member benefits" },
        { href: "/dashboard/notifications", label: "🔔 Notifications" },
      ],
    },
  ];

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const activeLabel =
    pathname === "/dashboard"
      ? "Overview"
      : tiers
          .flatMap((tier) => tier.items)
          .find((item) => itemActive(pathname, item.href, kindParam))?.label ??
        "My account";

  const activeTierId =
    tiers.find((tier) =>
      tier.items.some((item) => itemActive(pathname, item.href, kindParam)),
    )?.id ?? null;

  const toggleTier = (tierId: string, currentlyPinned: boolean) => {
    setToggledTiers((prev) => ({ ...prev, [tierId]: !currentlyPinned }));
  };

  const navContent = (
    <div className="space-y-1.5">
      <Link
        href={overviewHref}
        aria-current={overviewActive ? "page" : undefined}
        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${
          overviewActive ? ACTIVE_TAB_CLASS : `font-bold text-slate-800 hover:bg-slate-100`
        }`}
      >
        <span>🏠 Overview</span>
      </Link>

      {tiers.map((tier) => {
        const hasActive = tier.id === activeTierId;
        const isPinned = toggledTiers[tier.id] ?? hasActive;
        const isOpen = isPinned || hoveredTier === tier.id;
        return (
          <div
            key={tier.id}
            onMouseEnter={() => setHoveredTier(tier.id)}
            onMouseLeave={() =>
              setHoveredTier((prev) => (prev === tier.id ? null : prev))
            }
            className="rounded-xl"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleTier(tier.id, isPinned)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-xs font-bold uppercase tracking-wide transition ${
                hasActive
                  ? "bg-indigo-50 text-indigo-900"
                  : isOpen
                    ? "bg-slate-100 text-slate-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="min-w-0 truncate">{tier.title}</span>
              <Chevron open={isOpen} />
            </button>
            {isOpen ? (
              <ul className="mt-1 space-y-0.5 border-l border-slate-200 pl-2">
                {tier.items.map((item) => {
                  const active = itemActive(pathname, item.href, kindParam);
                  return (
                    <li key={`${tier.id}-${item.href}`}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`block rounded-lg px-2.5 py-1.5 text-xs transition ${
                          active ? ACTIVE_TAB_CLASS : INACTIVE_TAB_CLASS
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        );
      })}

      <div className="border-t border-slate-200 pt-2">{signOut}</div>
    </div>
  );

  return (
    <aside
      aria-label="Client dashboard navigation"
      className="w-full shrink-0 lg:sticky lg:top-32 lg:w-64"
    >
      {/* Mobile collapsible drawer trigger */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:hidden">
        <button
          type="button"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 text-left text-sm font-bold text-slate-900"
        >
          <span className="min-w-0 truncate">
            📂 Dashboard menu ·{" "}
            <span className="font-semibold text-indigo-600">{activeLabel}</span>
          </span>
          <Chevron open={mobileOpen} />
        </button>
        <div hidden={!mobileOpen} className="mt-3">
          {navContent}
        </div>
      </div>

      {/* Desktop left sidebar — always visible */}
      <div className="hidden space-y-4 lg:block">
        <div className="max-h-[calc(100vh-9rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-slate-400">
            My Account
          </p>
          {navContent}
        </div>
        {pathname === "/dashboard/profile" && profileHelp ? (
          <div>{profileHelp}</div>
        ) : null}
      </div>
    </aside>
  );
}
