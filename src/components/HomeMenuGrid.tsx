import { siteMenuLinks } from "@/lib/siteMenu";
import {
  DiscoMenuGrid,
  PianoCategoryGrid,
  type PianoCategoryItem,
} from "./DiscoMenuGrid";

const CORE_CATEGORIES: PianoCategoryItem[] = [
  {
    href: "/search",
    icon: "🗂️",
    label: "Businesses",
    hint: "Restaurants, tiffin, pandits & local pros",
  },
  {
    href: "/venues",
    icon: "🏛️",
    label: "Venues & Halls",
    hint: "Banquet halls & ballrooms nationwide",
  },
  {
    href: "/events",
    icon: "🎉",
    label: "Events & Tickets",
    hint: "Concerts, Garba, NYE 2027 & meetups",
  },
  {
    href: "/wedding",
    icon: "💍",
    label: "Wedding Vendors",
    hint: "Caterers, DJs, henna, photo & decor",
  },
  {
    href: "/leads/new",
    icon: "🙋",
    label: "Request a Service",
    hint: "Free concierge matching — no login",
  },
  {
    href: "/farmaish",
    icon: "🎶",
    label: "Farmaish Live",
    hint: "QR song requests & Best Singer Awards",
  },
  {
    href: "/website",
    icon: "🌐",
    label: "Website Preview",
    hint: "Build & preview your AI business website",
  },
  {
    href: "/deals",
    icon: "🏷️",
    label: "Local Deals",
    hint: "Discounts & offers from Desi businesses",
  },
  {
    href: "/classifieds",
    icon: "🏠",
    label: "Rooms & Classifieds",
    hint: "Rentals, jobs, roommates & buy/sell",
  },
];

/**
 * Colorful piano-key 9-category consumer grid above the fold, with the full
 * GoDesi directory map kept one tap away in a collapsible drawer (and ☰ Menu).
 */
export function HomeMenuGrid() {
  const allLinks = siteMenuLinks().filter(
    (link) => link.href !== "/" && link.href !== "/pooja",
  );

  return (
    <div className="space-y-2.5">
      <PianoCategoryGrid items={CORE_CATEGORIES} />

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
