import Link from "next/link";
import { siteMenuLinks } from "@/lib/siteMenu";
import { DiscoMenuGrid } from "./DiscoMenuGrid";

const CORE_CATEGORIES = [
  {
    href: "/search",
    icon: "🗂️",
    label: "Businesses",
    hint: "Restaurants, tiffin, pandits & local pros",
    accent: "from-indigo-50 to-white border-indigo-200/80 hover:border-indigo-400",
  },
  {
    href: "/venues",
    icon: "🏛️",
    label: "Venues & Halls",
    hint: "Banquet halls & ballrooms nationwide",
    accent: "from-violet-50 to-white border-violet-200/80 hover:border-violet-400",
  },
  {
    href: "/events",
    icon: "🎉",
    label: "Events & Tickets",
    hint: "Concerts, Garba, NYE 2027 & meetups",
    accent: "from-rose-50 to-white border-rose-200/80 hover:border-rose-400",
  },
  {
    href: "/wedding",
    icon: "💍",
    label: "Wedding Vendors",
    hint: "Caterers, DJs, henna, photo & decor",
    accent: "from-amber-50 to-white border-amber-200/80 hover:border-amber-400",
  },
  {
    href: "/leads/new",
    icon: "🙋",
    label: "Request a Service",
    hint: "Free concierge matching — no login",
    accent: "from-emerald-50 to-white border-emerald-200/80 hover:border-emerald-400",
  },
  {
    href: "/farmaish",
    icon: "🎶",
    label: "Farmaish Live",
    hint: "QR song requests & Best Singer Awards",
    accent: "from-fuchsia-50 to-white border-fuchsia-200/80 hover:border-fuchsia-400",
  },
  {
    href: "/deals",
    icon: "🏷️",
    label: "Local Deals",
    hint: "Discounts & offers from Desi businesses",
    accent: "from-orange-50 to-white border-orange-200/80 hover:border-orange-400",
  },
  {
    href: "/classifieds",
    icon: "🏠",
    label: "Rooms & Classifieds",
    hint: "Rentals, jobs, roommates & buy/sell",
    accent: "from-sky-50 to-white border-sky-200/80 hover:border-sky-400",
  },
];

/**
 * Focused 8-category consumer grid above the fold, with the full GoDesi
 * directory map kept one tap away in a collapsible drawer (and in the ☰ Menu).
 */
export function HomeMenuGrid() {
  const allLinks = siteMenuLinks().filter(
    (link) => link.href !== "/" && link.href !== "/pooja",
  );

  return (
    <div className="space-y-2.5">
      <nav
        aria-label="Core GoDesi categories"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {CORE_CATEGORIES.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`group flex items-start gap-2.5 rounded-2xl border bg-gradient-to-br p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow ${item.accent}`}
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-sm"
            >
              {item.icon}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-black text-slate-900 group-hover:text-indigo-700">
                {item.label}
              </span>
              <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-slate-600">
                {item.hint}
              </span>
            </span>
          </Link>
        ))}
      </nav>

      <details className="group rounded-2xl border border-slate-200 bg-white/90 px-3.5 py-2.5 shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold text-slate-700 hover:text-indigo-700">
          <span>
            Explore all {allLinks.length} GoDesi sections (Radio, Live TV, News,
            Jobs, Astrology, Travel &amp; more)
          </span>
          <span
            aria-hidden="true"
            className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 group-open:bg-indigo-50 group-open:text-indigo-700"
          >
            <span className="group-open:hidden">Show all ▾</span>
            <span className="hidden group-open:inline">Hide ▴</span>
          </span>
        </summary>
        <div className="mt-3">
          <DiscoMenuGrid links={allLinks} />
        </div>
      </details>
    </div>
  );
}
