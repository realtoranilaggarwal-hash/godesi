import Link from "next/link";
import type { BusinessListItem } from "@/lib/businesses";
import { Badge, Card, Stars } from "@/components/ui";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { PlaceLink } from "@/components/PlaceLink";
import { whatsappLink } from "@/lib/format";
import { StaffEditLink } from "@/components/StaffEditLink";
import { LogoTile } from "@/components/LogoTile";
import { PLANS } from "@/lib/plans";
import { specialtyTagHref } from "@/lib/specialties";

/**
 * `premium` frames a paid or hand-picked card with a ribbon so it reads as an
 * upgrade; `compact` trims the body so free rows sit visually below it.
 */
export function BusinessCard({
  business,
  variant = "default",
}: {
  business: BusinessListItem;
  variant?: "default" | "compact" | "premium";
}) {
  const compact = variant === "compact";
  /** A paid Featured card carries the gold treatment wherever it appears. */
  const gold = business.plan === "PREMIUM";
  const premium = variant === "premium" || gold;

  return (
    <Card
      className={`relative flex flex-col ${compact ? "gap-2" : "gap-3"} ${
        premium
          ? "border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-white to-white shadow-md"
          : ""
      }`}
    >
      {premium ? (
        <span className="absolute -top-2.5 left-4 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-white shadow">
          ⭐ {gold ? "Featured" : "Premium"}
        </span>
      ) : null}
      <div className={`flex items-start gap-3 ${premium ? "pt-2" : ""}`}>
        <LogoTile
          name={business.name}
          icon={business.categoryIcon}
          imageUrl={business.logoUrl}
          categorySlug={business.categorySlug}
          className={`${
            premium ? "h-16 w-16" : compact ? "h-10 w-10" : "h-12 w-12"
          } ${gold ? "ring-2 ring-amber-400 ring-offset-2" : ""}`}
          emojiClassName={compact ? "text-xl" : premium ? "text-3xl" : "text-2xl"}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/business/${business.slug}`}
              className="truncate font-semibold text-slate-900 hover:text-indigo-600"
            >
              {business.name}
            </Link>
            {business.plan !== "FREE" ? (
              <Badge tone="indigo">{PLANS[business.plan].name}</Badge>
            ) : null}
            {premium && business.verifiedProvider ? (
              <Badge tone="green">✅ Verified</Badge>
            ) : null}
          </div>
          <p className="text-sm text-slate-500">
            {business.category} ·{" "}
            <PlaceLink city={business.city} country={business.country} />
          </p>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
            <Stars rating={business.rating} />
            <span>
              {business.reviewCount
                ? `${business.rating.toFixed(1)} (${business.reviewCount})`
                : "No reviews yet"}
            </span>
          </div>
        </div>
      </div>

      {business.vehicle && !compact ? (
        <div className="flex flex-wrap gap-1.5">
          {[
            String(business.vehicle.year),
            business.vehicle.mileage !== null
              ? `${business.vehicle.mileage.toLocaleString()} ${business.vehicle.mileageUnit}`
              : null,
            business.vehicle.fuelType,
            business.vehicle.ownership,
            business.vehicle.price !== null
              ? `${business.vehicle.currency === "INR" ? "₹" : "$"}${business.vehicle.price.toLocaleString()}${business.vehicle.negotiable ? " (neg.)" : ""}`
              : null,
          ]
            .filter((tag): tag is string => Boolean(tag))
            .map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-lime-100 px-2 py-0.5 text-xs font-bold text-lime-900"
              >
                {tag}
              </span>
            ))}
        </div>
      ) : null}

      {!compact &&
      (business.serviceOptions.length || business.priceFrom || business.priceHourly) ? (
        <div className="flex flex-wrap gap-1.5">
          {business.verifiedProvider ? (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
              ✅ Verified provider
            </span>
          ) : null}
          {[business.priceFrom, business.priceHourly]
            .filter((tag): tag is string => Boolean(tag))
            .map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800"
              >
                {tag}
              </span>
            ))}
          {business.serviceOptions.slice(0, 4).map((option) => (
            <span
              key={option}
              className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-800"
            >
              {option}
            </span>
          ))}
        </div>
      ) : null}

      {!compact &&
      (business.certifications.length || business.yearsExperience !== null) ? (
        <p className="text-xs font-semibold text-slate-500">
          {[
            business.yearsExperience !== null
              ? `${business.yearsExperience} yrs experience`
              : null,
            business.certifications.slice(0, 3).join(" · ") || null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}

      {business.specialties.length && !compact ? (
        <div className="flex flex-wrap gap-1.5">
          {business.featuredSpecialty ? (
            <Link
              href={specialtyTagHref(
                business.featuredSpecialty,
                business.subcategorySlug,
              )}
              className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 hover:bg-amber-200"
            >
              ⭐ {business.featuredSpecialty}
            </Link>
          ) : null}
          {business.specialties
            .filter((item) => item !== business.featuredSpecialty)
            .slice(0, 4)
            .map((item) => (
              <Link
                key={item}
                href={specialtyTagHref(item, business.subcategorySlug)}
                className="rounded-full bg-cyan-50 px-2 py-0.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
              >
                {item}
              </Link>
            ))}
        </div>
      ) : null}

      {business.description ? (
        <p
          className={`${
            compact ? "line-clamp-1" : "line-clamp-2"
          } text-sm text-slate-600`}
        >
          {business.description}
        </p>
      ) : null}

      <StaffEditLink
        href={`/admin/business/${business.slug}`}
        className="absolute right-3 top-3"
        label="✏️ Edit"
      />

      <div className="mt-auto flex gap-2">
        <Link
          href={`/business/${business.slug}`}
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-semibold hover:bg-slate-50"
        >
          View profile
        </Link>
        {business.whatsappNumber ? (
          <WhatsAppButton
            slug={business.slug}
            href={whatsappLink(
              business.whatsappNumber,
              `Hi ${business.name}, I found you on Godesi.`,
            )}
            label="WhatsApp"
            className="flex-1"
          />
        ) : null}
      </div>
    </Card>
  );
}
