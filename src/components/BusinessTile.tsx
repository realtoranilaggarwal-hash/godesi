import Link from "next/link";
import type { BusinessListItem } from "@/lib/businesses";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { StaffEditLink } from "@/components/StaffEditLink";
import { whatsappLink } from "@/lib/format";
import { thumbImage } from "@/lib/proxyImage";
import { listingCategoryCover } from "@/lib/cityCovers";

/**
 * News-style card for the business grids: thumbnail on the left, write-up
 * beside it, every line clamped so a long or short description never changes
 * the box — all tiles in a row are the same size.
 */
export function BusinessTile({
  business,
  premium = false,
  minimal = false,
}: {
  business: BusinessListItem;
  /** Adds the paid ribbon and gold frame. */
  premium?: boolean;
  /** Compact 3-per-row card: picture and business name only, no details. */
  minimal?: boolean;
}) {
  const image = business.coverUrl ?? business.logoUrl;
  const href = `/business/${business.slug}`;

  if (minimal) {
    return (
      <div
        className={`group relative flex h-full flex-col overflow-hidden rounded-xl border p-1.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
          premium
            ? "border-amber-300 bg-gradient-to-b from-amber-50 via-white to-rose-50 ring-1 ring-amber-300"
            : "border-slate-200 bg-white"
        }`}
      >
        <StaffEditLink
          href={`/admin/business/${business.slug}`}
          className="absolute right-1 top-1 z-10 shadow"
          label="✏️"
        />
        <Link href={href} className="flex flex-1 flex-col gap-1.5">
          <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-800">
            {image ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbImage(image, 384)}
                  alt=""
                  aria-hidden
                  loading="lazy"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-md"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbImage(image, 384)}
                  alt={`${business.name} — ${business.category} in ${business.city}`}
                  loading="lazy"
                  className="relative h-full w-full object-contain"
                />
              </>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={
                  listingCategoryCover(business) ??
                  "/images/categories/default.jpg"
                }
                alt={business.name}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            )}
            {premium ? (
              <span className="absolute left-1 top-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-white shadow">
                Sponsored
              </span>
            ) : null}
          </span>
          <span className="line-clamp-2 text-center text-xs font-bold leading-tight text-slate-900 group-hover:text-indigo-600">
            {business.name}
          </span>
        </Link>
      </div>
    );
  }

  const frame = `group relative flex h-full flex-col overflow-hidden rounded-2xl border p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
    premium
      ? "border-amber-300 bg-gradient-to-b from-amber-50 via-white to-rose-50 shadow-amber-100 ring-2 ring-amber-300"
      : "border-slate-200 bg-white"
  }`;
  const facts = [
    business.reviewCount ? `★ ${business.rating.toFixed(1)}` : null,
    business.verifiedProvider ? "✓ Verified" : null,
    business.yearsExperience ? `${business.yearsExperience}+ yrs` : null,
    business.priceFrom ? `From ${business.priceFrom}` : null,
  ].filter(Boolean);
  const blurb =
    business.description?.trim() ||
    (business.specialties.length
      ? business.specialties.slice(0, 4).join(" · ")
      : `${business.subcategoryName ?? business.category} in ${business.city}.`);

  return (
    <div className={frame}>
      <StaffEditLink
        href={`/admin/business/${business.slug}`}
        className="absolute right-2 top-2 z-10 shadow"
        label="✏️"
      />
      <Link href={href} className="flex gap-3">
        <span className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-800">
          {image ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbImage(image, 384)}
                alt=""
                aria-hidden
                loading="lazy"
                className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-md"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbImage(image, 384)}
                alt={`${business.name} — ${business.category} in ${business.city}`}
                loading="lazy"
                className="relative h-full w-full object-contain"
              />
            </>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={
                listingCategoryCover(business) ??
                "/images/categories/default.jpg"
              }
              alt={business.name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
          {premium ? (
            <span className="absolute left-1 top-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-white shadow">
              Sponsored
            </span>
          ) : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-1 font-semibold leading-snug text-slate-900 group-hover:text-indigo-600">
            {business.name}
          </span>
          <span className="line-clamp-1 text-xs text-slate-500">
            {business.subcategoryName ?? business.category} · {business.city}
          </span>
          <span className="mt-1 line-clamp-2 h-10 text-sm leading-5 text-slate-600">
            {blurb}
          </span>
        </span>
      </Link>
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
        <span className="line-clamp-1 min-w-0 text-[11px] font-semibold text-slate-600">
          {facts.length ? facts.join(" · ") : "On GoDesi"}
        </span>
        {business.whatsappNumber ? (
          <WhatsAppButton
            slug={business.slug}
            href={whatsappLink(
              business.whatsappNumber,
              `Hi ${business.name}, I found you on Godesi.`,
            )}
            label="WhatsApp"
            className="shrink-0 !px-2 !py-1 !text-xs"
          />
        ) : (
          <Link
            href={href}
            className="shrink-0 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-50"
          >
            View profile
          </Link>
        )}
      </div>
    </div>
  );
}
