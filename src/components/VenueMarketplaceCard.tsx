import Link from "next/link";
import {
  venueCategoryLabel,
  venueSeoPath,
} from "@/lib/venueMarketplace";
import { thumbImage } from "@/lib/proxyImage";

export type VenueCardItem = {
  id: string;
  slug: string | null;
  name: string;
  description: string | null;
  city: string;
  citySlug: string | null;
  state: string | null;
  stateSlug: string | null;
  zipCode: string | null;
  address: string | null;
  verified: boolean;
  featured: boolean;
  categories: string[];
  eventTypes: string[];
  maxCapacity: number | null;
  coverPhotoUrl: string | null;
  halls: string[];
  photos?: { url: string }[];
  _count?: {
    hallRecords?: number;
    events?: number;
  };
};

export function VenueMarketplaceCard({ venue }: { venue: VenueCardItem }) {
  const href = venueSeoPath(venue);
  const cover = venue.coverPhotoUrl || venue.photos?.[0]?.url || null;
  const hallCount = Math.max(
    venue._count?.hallRecords ?? 0,
    venue.halls?.length ?? 0,
  );
  const location = [venue.city, venue.state, venue.zipCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white p-3.5 shadow-sm transition hover:shadow-md ${
        venue.featured
          ? "border-amber-400/90 ring-1 ring-amber-300/60"
          : "border-slate-200"
      }`}
    >
      <div className="flex items-start gap-3">
        <Link
          href={href}
          aria-label={venue.name}
          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-amber-950 shadow-sm"
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbImage(cover, 384)}
              alt={`${venue.name} in ${venue.city}${venue.state ? `, ${venue.state}` : ""}`}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-2xl text-white">
              <span aria-hidden>🏛️</span>
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            {venue.featured ? (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-950">
                ★ Featured
              </span>
            ) : null}
            {venue.verified ? (
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-bold text-white">
                ✓ Verified
              </span>
            ) : null}
          </div>

          <Link
            href={href}
            className="mt-1 block truncate text-base font-black text-slate-900 hover:text-violet-700 hover:underline"
          >
            {venue.name}
          </Link>

          <p className="truncate text-xs font-medium text-slate-500">
            📍 {location}
          </p>
        </div>
      </div>

      {venue.description ? (
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {venue.description}
        </p>
      ) : null}

      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
        {venue.maxCapacity ? (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
            👥 Up to {venue.maxCapacity.toLocaleString()} guests
          </span>
        ) : null}
        {hallCount > 0 ? (
          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-800">
            🏛️ {hallCount} {hallCount === 1 ? "Hall" : "Halls"}
          </span>
        ) : null}
        {venue.categories.slice(0, 2).map((cat) => (
          <span
            key={cat}
            className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-900"
          >
            {venueCategoryLabel(cat)}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 mt-3">
        <Link
          href={`${href}#inquire`}
          className="rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1.5 text-xs font-black text-slate-950 shadow-sm hover:brightness-105"
        >
          Get Quote
        </Link>
        <Link
          href={href}
          className="text-xs font-bold text-violet-700 hover:underline"
        >
          View Venue →
        </Link>
      </div>
    </div>
  );
}
