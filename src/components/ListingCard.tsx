import Link from "next/link";
import { Badge } from "@/components/ui";
import { PostedBy } from "@/components/PostedBy";
import { PlaceLink } from "@/components/PlaceLink";
import {
  FURNISHING_LABELS,
  GENDER_LABELS,
  KIND_LABELS,
  priceLabel,
} from "@/lib/listings";
import type {
  Furnishing,
  GenderPreference,
  ListingKind,
  PostedByRole,
} from "@prisma/client";
import { POSTED_BY_LABELS, propertyTypeLabel, sizeLabel } from "@/lib/property";
import { thumbImage } from "@/lib/proxyImage";
import { categoryCover } from "@/lib/cityCovers";
import { vehicleSummary } from "@/lib/vehicles";

export type ListingCardItem = {
  slug: string;
  kind: ListingKind;
  title: string;
  city: string;
  area: string | null;
  price: number;
  currency: string;
  perMonth: boolean;
  bedrooms: number | null;
  furnishing: Furnishing | null;
  genderPref: GenderPreference | null;
  categorySlug: string | null;
  featured: boolean;
  /** Property extras; absent on rooms and buy & sell cards. */
  propertyType?: string | null;
  postedByRole?: PostedByRole | null;
  bathrooms?: number | null;
  halfBaths?: number | null;
  builtUpArea?: number | null;
  carpetArea?: number | null;
  areaUnit?: string | null;
  lotSize?: number | null;
  lotUnit?: string | null;
  yearBuilt?: number | null;
  openHouseAt?: Date | null;
  nriFriendly?: boolean;
  investmentDeal?: boolean;
  images: { url: string }[];
  owner: { name: string; username: string | null; avatarUrl: string | null };
  /** Cars & Bikes spec, when the seller filled in the vehicle form. */
  vehicle?: {
    year: number;
    make: string;
    model: string;
    mileage: number | null;
    mileageUnit: string;
    fuelType: string | null;
    ownership: string | null;
  } | null;
};

/** Section art used when a listing's own category slug has no cover. */
const KIND_ART: Record<ListingKind, string> = {
  PROPERTY_SALE: "real-estate",
  PROPERTY_RENT: "real-estate",
  ROOM_WANTED: "rooms-roommates",
  ROOM_OFFERED: "rooms-roommates",
  MARKETPLACE: "buy-sell",
};

export function ListingCard({
  listing,
  cityBase = "/real-estate",
  categoryName,
  compact = false,
}: {
  listing: ListingCardItem;
  /** Small tile for the Buy & sell grid, four or five to a row. */
  compact?: boolean;
  /** Section the city link should filter, e.g. "/rooms" or "/marketplace". */
  cityBase?: string;
  /** Buy & sell category label, when the section knows the taxonomy. */
  categoryName?: string;
}) {
  const size = sizeLabel({
    builtUpArea: listing.builtUpArea ?? null,
    lotSize: listing.lotSize ?? null,
    lotUnit: listing.lotUnit ?? null,
    areaUnit: listing.areaUnit ?? null,
  });
  const openHouse =
    listing.openHouseAt && listing.openHouseAt > new Date()
      ? listing.openHouseAt.toLocaleString(undefined, {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "numeric",
        })
      : null;

  if (compact) {
    const image =
      listing.images[0]
        ? thumbImage(listing.images[0].url, 384)
        : categoryCover(listing.categorySlug) ??
          categoryCover(KIND_ART[listing.kind]) ??
          "/images/categories/default.jpg";
    return (
      <Link
        href={`/listings/${listing.slug}`}
        className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={listing.images[0] ? listing.title : ""}
            aria-hidden={listing.images[0] ? undefined : true}
            loading="lazy"
            className="h-28 w-full object-cover object-top"
          />
          {listing.featured ? (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-amber-950">
              Featured
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-0.5 p-2">
          <p className="line-clamp-2 text-xs font-bold leading-snug group-hover:text-indigo-600">
            {listing.title}
          </p>
          <p className="text-sm font-black text-emerald-700">
            {priceLabel(listing)}
          </p>
          {listing.vehicle ? (
            <p className="truncate text-[11px] font-semibold text-lime-800">
              🚗 {vehicleSummary(listing.vehicle)}
            </p>
          ) : null}
          <p className="truncate text-[11px] text-slate-500">
            📍 {listing.city}
            {categoryName ? ` · ${categoryName}` : ""}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/listings/${listing.slug}`} className="block">
        {listing.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbImage(listing.images[0].url, 640)}
            alt={listing.title}
            className="h-44 w-full object-cover object-top"
            loading="lazy"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={
              categoryCover(listing.categorySlug) ??
              categoryCover(KIND_ART[listing.kind]) ??
              "/images/categories/default.jpg"
            }
            alt=""
            aria-hidden
            loading="lazy"
            className="h-44 w-full object-cover object-top"
          />
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="indigo">{KIND_LABELS[listing.kind]}</Badge>
          {categoryName ? <Badge tone="green">{categoryName}</Badge> : null}
          {listing.featured ? <Badge tone="amber">Featured</Badge> : null}
          {listing.propertyType ? (
            <Badge tone="green">{propertyTypeLabel(listing.propertyType)}</Badge>
          ) : null}
          {listing.nriFriendly ? <Badge tone="indigo">🌏 NRI</Badge> : null}
          {listing.investmentDeal ? <Badge tone="amber">📈 Investment</Badge> : null}
          {listing.furnishing ? (
            <Badge tone="slate">{FURNISHING_LABELS[listing.furnishing]}</Badge>
          ) : null}
          {listing.genderPref && listing.genderPref !== "ANY" ? (
            <Badge tone="slate">{GENDER_LABELS[listing.genderPref]}</Badge>
          ) : null}
        </div>

        <Link
          href={`/listings/${listing.slug}`}
          className="font-bold leading-snug group-hover:text-indigo-600"
        >
          {listing.title}
        </Link>
        <p className="text-sm text-slate-600">
          📍 {listing.area ? `${listing.area}, ` : ""}
          <PlaceLink city={listing.city} base={cityBase} />
          {listing.bedrooms ? ` · ${listing.bedrooms} bed` : ""}
          {listing.bathrooms ? ` · ${listing.bathrooms} bath` : ""}
          {listing.halfBaths ? ` + ${listing.halfBaths} half` : ""}
        </p>
        {size ? (
          <p className="text-xs text-slate-500">
            📏 {size}
            {listing.yearBuilt ? ` · built ${listing.yearBuilt}` : ""}
          </p>
        ) : null}
        {openHouse ? (
          <p className="text-xs font-semibold text-emerald-700">
            🚪 Open house {openHouse}
          </p>
        ) : null}
        <p className="text-lg font-black text-emerald-700">{priceLabel(listing)}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <PostedBy user={listing.owner} />
          {listing.postedByRole ? (
            <span className="text-xs font-semibold text-slate-500">
              {POSTED_BY_LABELS[listing.postedByRole]}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
