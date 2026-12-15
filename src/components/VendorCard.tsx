import Link from "next/link";
import type { BusinessListItem } from "@/lib/businesses";
import { Badge, Stars } from "@/components/ui";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { PlaceLink } from "@/components/PlaceLink";
import { formatMoney, whatsappLink } from "@/lib/format";
import { listingCategoryCover } from "@/lib/cityCovers";

function priceLabel(vendor: BusinessListItem) {
  if (vendor.startingPrice !== null) {
    return `From ${formatMoney(vendor.startingPrice, vendor.priceCurrency ?? "USD")}`;
  }
  return vendor.customQuote ? "Custom quote" : "Price on request";
}

/**
 * Compact photo-first card for the wedding marketplace: image, price, rating,
 * service and city, with WhatsApp one tap away.
 */
export function VendorCard({ vendor }: { vendor: BusinessListItem }) {
  const cover = vendor.coverUrl ?? vendor.logoUrl;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <Link href={`/business/${vendor.slug}`} className="relative block">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt={vendor.name}
            loading="lazy"
            className="h-28 w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={
              listingCategoryCover(vendor) ??
              "/images/categories/default.jpg"
            }
            alt=""
            aria-hidden
            loading="lazy"
            className="h-28 w-full object-cover"
          />
        )}
        {vendor.plan !== "FREE" || vendor.featured ? (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            ⭐ Featured
          </span>
        ) : null}
        <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          {priceLabel(vendor)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <div className="flex items-start justify-between gap-1.5">
          <Link
            href={`/business/${vendor.slug}`}
            className="line-clamp-1 text-xs font-bold text-slate-900 hover:text-rose-600 sm:text-[13px]"
          >
            {vendor.name}
          </Link>
          {vendor.plan !== "FREE" ? (
            <Badge tone="indigo">{vendor.plan}</Badge>
          ) : null}
        </div>
        {vendor.verifiedProvider ? (
          <p className="text-[10px] font-bold text-emerald-700">
            ✅ Verified Vendor
          </p>
        ) : null}

        <p className="truncate text-[11px] font-semibold text-slate-500">
          {vendor.subcategoryName ?? vendor.category} · 📍{" "}
          <PlaceLink city={vendor.city} country={vendor.country} />
        </p>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <Stars rating={vendor.rating} />
          <span className="truncate">
            {vendor.reviewCount
              ? `${vendor.rating.toFixed(1)} (${vendor.reviewCount})`
              : "New"}
          </span>
        </div>

        {vendor.description ? (
          <p className="line-clamp-2 text-[11px] leading-snug text-slate-600">
            {vendor.description}
          </p>
        ) : null}

        <div className="mt-auto flex gap-1.5 pt-1.5">
          <Link
            href={`/business/${vendor.slug}`}
            className="flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-[11px] font-semibold hover:bg-slate-50"
          >
            Profile
          </Link>
          {vendor.whatsappNumber ? (
            <WhatsAppButton
              slug={vendor.slug}
              href={whatsappLink(
                vendor.whatsappNumber,
                `Hi ${vendor.name}, I found you on Godesi and need a quote for my wedding.`,
              )}
              label="WhatsApp"
              className="flex-1 !rounded-lg !px-2 !py-1.5 !text-[11px]"
            />
          ) : (
            <Link
              href={`/business/${vendor.slug}?claim=1`}
              className="flex-1 rounded-lg bg-amber-500 px-2 py-1.5 text-center text-[11px] font-semibold text-white hover:bg-amber-600"
            >
              Claim
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
