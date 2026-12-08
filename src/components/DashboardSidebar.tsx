"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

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

const TIER_EVENT = "godesi:dashboard-tier";

const OVERVIEW_TIERS = [
  { id: "tier-1", label: "Profiles & digital card", short: "Profile" },
  { id: "tier-2", label: "Page stats & referrals", short: "Stats" },
  { id: "tier-3", label: "Events, requirements & ads", short: "Events" },
  { id: "tier-4", label: "Perks & offers", short: "Perks" },
];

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
}: {
  businessSlug?: string | null;
  isAgent?: boolean;
  overviewHref?: string;
  signOut: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [chosenTier, setChosenTier] = useState<string | null>(null);

  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash.slice(1);
      setChosenTier(OVERVIEW_TIERS.some((tier) => tier.id === hash) ? hash : null);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [pathname]);
  const overviewActive = pathname === "/dashboard" && !chosenTier;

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
        { href: "/dashboard/listings", label: "My listings" },
      ],
    },
    {
      id: "account",
      title: "4. Plan, Rewards & Account",
      items: [
        { href: "/dashboard/plan", label: "My plan" },
        { href: "/dashboard/payouts", label: "Payouts" },
        { href: "/dashboard/rewards", label: "🎁 Refer & earn" },
        { href: "/dashboard/offers", label: "Member benefits" },
        { href: "/dashboard/notifications", label: "🔔 Notifications" },
        { href: "/dashboard/ads", label: "My ads" },
        { href: "/dashboard/advertise", label: "Advertise" },
      ],
    },
    {
      id: "post",
      title: "5. What would you like to Post on GoDesi?",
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

  // The phone menu folds away so the tier it jumps to is on screen.
  const jumpToTier = (id: string) => {
    setMobileOpen(false);
    setChosenTier(id);
    if (pathname === "/dashboard")
      window.dispatchEvent(new CustomEvent(TIER_EVENT, { detail: id }));
  };

  const navContent = (
    <div className="space-y-2">
      <Link
        href={overviewHref}
        onClick={() => setChosenTier(null)}
        aria-current={overviewActive ? "page" : undefined}
        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition ${
          overviewActive
            ? "bg-indigo-600 text-white shadow-sm"
            : "text-slate-800 hover:bg-slate-100"
        }`}
      >
        <span>🏠 Overview</span>
      </Link>
      <ul className="ml-4 space-y-0.5 border-l border-slate-200 pl-2">
        {OVERVIEW_TIERS.map((tier, index) => (
          <li key={tier.id}>
            <Link
              href={`${overviewHref}#${tier.id}`}
              onClick={() => jumpToTier(tier.id)}
              aria-current={
                pathname === "/dashboard" && chosenTier === tier.id
                  ? "location"
                  : undefined
              }
              className={`block rounded-lg px-2 py-1 text-xs font-medium ${
                pathname === "/dashboard" && chosenTier === tier.id
                  ? "bg-indigo-600 font-semibold text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-indigo-700"
              }`}
            >
              Tier {index + 1} · {tier.label}
            </Link>
          </li>
        ))}
      </ul>

      {tiers.map((tier) => {
        const isOpen = openTier === tier.id;
        const isPost = tier.id === "post";
        return (
          <div
            key={tier.id}
            className={
              isPost
                ? "rounded-xl border border-rose-300 bg-gradient-to-br from-amber-50 via-rose-50 to-fuchsia-50 shadow-sm"
                : "rounded-xl border border-slate-200 bg-slate-50/70"
            }
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenTier(isOpen ? null : tier.id)}
              className={
                isPost
                  ? "flex w-full items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 px-3 py-2 text-left text-xs font-extrabold tracking-wide text-white shadow-sm hover:opacity-95"
                  : "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold uppercase tracking-wide text-slate-700 hover:bg-slate-100"
              }
            >
              <span className={isPost ? "min-w-0 leading-snug" : "min-w-0 truncate"}>
                {tier.title}
              </span>
              <span className={isPost ? "[&_svg]:text-white" : undefined}>
                <Chevron open={isOpen} />
              </span>
            </button>
            <ul hidden={!isOpen} className="space-y-1 px-2 pb-2 pt-1.5">
              {tier.items.map((item) => {
                const active = itemActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`block rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                        active
                          ? isPost
                            ? "bg-rose-600 font-semibold text-white shadow-sm"
                            : "bg-indigo-600 font-semibold text-white shadow-sm"
                          : isPost
                            ? "text-rose-950 hover:bg-white hover:text-rose-700"
                            : "text-slate-700 hover:bg-white hover:text-indigo-700"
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

      {/* Phones and tablets: tier jumps float on the side while scrolling */}
      {pathname === "/dashboard" && !mobileOpen ? (
        <nav
          aria-label="Jump to a dashboard tier"
          className="fixed left-0 top-1/2 z-30 -translate-y-1/2 rounded-r-2xl border border-l-0 border-slate-200 bg-white/95 py-1 shadow-lg backdrop-blur lg:hidden"
        >
          <ul>
            {OVERVIEW_TIERS.map((tier, index) => (
              <li key={tier.id}>
                <Link
                  href={`${overviewHref}#${tier.id}`}
                  onClick={() => jumpToTier(tier.id)}
                  aria-label={`Tier ${index + 1} · ${tier.label}`}
                  aria-current={chosenTier === tier.id ? "location" : undefined}
                  className={`flex flex-col items-center gap-0.5 px-1.5 py-1.5 text-[10px] font-semibold ${
                    chosenTier === tier.id
                      ? "text-indigo-700"
                      : "text-slate-600 hover:text-indigo-700"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold ${
                      chosenTier === tier.id
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-indigo-300 bg-white text-indigo-700"
                    }`}
                  >
                    {index + 1}
                  </span>
                  {tier.short}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {/* Desktop sticky left sidebar */}
      <div className="hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:sticky lg:top-24 lg:block">
        <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-slate-400">
          My Account
        </p>
        {navContent}
      </div>
    </aside>
  );
}

/**
 * Collapsible tier card for /dashboard overview so new clients see essentials
 * first and expand extra sections only when needed.
 */
export function DashboardTier({
  id,
  title,
  subtitle,
  defaultOpen = false,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!id) return;
    const reveal = (target: string) => {
      if (target !== id) return;
      setOpen(true);
      requestAnimationFrame(() => {
        ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        ref.current?.querySelector("button")?.focus({ preventScroll: true });
      });
    };
    const fromHash = () => reveal(window.location.hash.slice(1));
    const fromEvent = (event: Event) =>
      reveal((event as CustomEvent<string>).detail);
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(TIER_EVENT, fromEvent);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(TIER_EVENT, fromEvent);
    };
  }, [id]);

  return (
    <section
      id={id}
      ref={ref}
      className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl px-5 py-4 text-left hover:bg-slate-50 transition"
      >
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          {subtitle ? (
            <p className="text-xs text-slate-500">{subtitle}</p>
          ) : null}
        </div>
        <Chevron open={open} />
      </button>
      <div hidden={!open} className="space-y-4 border-t border-slate-100 p-5">
        {children}
      </div>
    </section>
  );
}
