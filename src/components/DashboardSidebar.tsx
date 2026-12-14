"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

function itemActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Left-side tiered navigation for the client dashboard (/dashboard/*).
 * Clicking any tab opens its section in the right-hand panel; tiers collapse
 * so newly joined clients are not overwhelmed by too many links at once.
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
  const [mobileOpen, setMobileOpen] = useState(false);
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
      id: "leads",
      title: "2. Leads, Bookings & Deals",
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
      id: "events",
      title: "3. Events, Gigs & Listings",
      items: [
        { href: "/dashboard/tickets", label: "🎟️ My tickets & events" },
        { href: "/dashboard/coupons", label: "Event coupons" },
        { href: "/dashboard/gigs", label: "🛠️ My gigs" },
        { href: "/dashboard/listings", label: "My events" },
        { href: "/dashboard/requirements", label: "📋 My requirements" },
      ],
    },
    {
      id: "account",
      title: "4. Plan, Rewards & Account",
      items: [
        { href: "/dashboard/plan", label: "My plan" },
        { href: "/dashboard/payouts", label: "Payouts" },
        { href: "/dashboard/rewards", label: "🎁 Refer & earn" },
        { href: "/dashboard/perks", label: "🎉 Member perks" },
        { href: "/dashboard/offers", label: "Member benefits" },
        { href: "/dashboard/notifications", label: "🔔 Notifications" },
        { href: "/dashboard/ads", label: "My ads" },
        { href: "/dashboard/advertise", label: "Advertise" },
      ],
    },
    {
      id: "post",
      title: "5. Post on GoDesi",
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
        { href: "/dashboard/gigs", label: "🛠️ A gig (fixed-price service)" },
        { href: "/dashboard/post/job", label: "💼 A job or mini job" },
        { href: "/dashboard/post/event", label: "🎟️ Event" },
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
  ];

  const activeTierId =
    tiers.find((tier) =>
      tier.items.some((item) => itemActive(pathname, item.href)),
    )?.id ?? "profile";

  const [openTier, setOpenTier] = useState<string | null>(activeTierId);

  useEffect(() => {
    setOpenTier(activeTierId);
    setMobileOpen(false);
  }, [activeTierId, pathname]);

  const activeLabel =
    pathname === "/dashboard"
      ? "Overview"
      : tiers
          .flatMap((tier) => tier.items)
          .find((item) => itemActive(pathname, item.href))?.label ??
        "My account";

  const navContent = (
    <div className="space-y-2">
      <Link
        href={overviewHref}
        aria-current={overviewActive ? "page" : undefined}
        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition ${
          overviewActive
            ? "bg-indigo-600 text-white shadow-sm"
            : "text-slate-800 hover:bg-slate-100"
        }`}
      >
        <span>🏠 Overview</span>
      </Link>

      {tiers.map((tier) => {
        const isOpen = openTier === tier.id;
        return (
          <div key={tier.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenTier(isOpen ? null : tier.id)}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <span className="min-w-0 leading-snug">{tier.title}</span>
              <Chevron open={isOpen} />
            </button>
            <ul
              hidden={!isOpen}
              className="ml-4 space-y-0.5 border-l border-slate-200 pl-2"
            >
              {tier.items.map((item) => {
                const active = itemActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`block rounded-lg px-2 py-1 text-xs font-medium transition ${
                        active
                          ? "bg-indigo-600 font-semibold text-white shadow-sm"
                          : "text-slate-600 hover:bg-slate-100 hover:text-indigo-700"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <div className="border-t border-slate-200 pt-2">{signOut}</div>
    </div>
  );

  return (
    <aside
      aria-label="Client dashboard navigation"
      className="w-full shrink-0 lg:w-64"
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

      {/* Desktop left sidebar */}
      <div className="hidden space-y-4 lg:block">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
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
