import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getCategoryTree } from "@/lib/directory";
import { BusinessProfileForm } from "@/components/forms/BusinessProfileForm";
import { isAgentCard } from "@/lib/agents";
import { Card, LinkButton } from "@/components/ui";
import { businessCanShowFeed } from "@/lib/businessFeed";
import {
  albumPhotoLimit,
  effectivePlan,
  extraCategoryLimit,
  servicePickLimit,
  playlistVideoLimit,
  videoLimit,
} from "@/lib/plans";
import { requestCountry } from "@/lib/currency";
import { OfferDemandBox } from "@/components/OfferDemandBox";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit your Godesi business card",
  description:
    "Update your Godesi digital business card: category, city, WhatsApp, photos, video, packages, starting price and every social profile you have.",
  robots: { index: false },
};

export default async function ProfileEditorPage({
  searchParams,
}: {
  searchParams: { category?: string; subcategory?: string; type?: string };
}) {
  const user = await getCurrentUser();
  if (!user) {
    const query = new URLSearchParams(
      Object.entries(searchParams).filter((entry): entry is [string, string] =>
        Boolean(entry[1]),
      ),
    ).toString();
    redirect(
      `/login?next=${encodeURIComponent(`/dashboard/profile${query ? `?${query}` : ""}`)}`,
    );
  }

  const [business, categories] = await Promise.all([
    db.business.findUnique({
      where: { ownerId: user.id },
      include: { vehicle: true },
    }),
    getCategoryTree(),
  ]);

  return (
    <div className="min-w-0 max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            {business ? "Edit your digital card" : "Create your digital card"}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Keep your business details, photos, RSS feed and social links up to
            date.
          </p>
        </div>
        {business ? (
          <Link
            href={`/business/${business.slug}`}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            View live card ↗
          </Link>
        ) : null}
      </div>
        <OfferDemandBox
          category={business?.categorySlug ?? searchParams.category ?? null}
          title={
            business?.categorySlug || searchParams.category
              ? "🙋 Members looking for help in your trade"
              : undefined
          }
        />
        {isAgentCard(business?.subcategorySlug ?? null) ||
        searchParams.subcategory === "real-estate-property-dealers" ? (
          <Card className="border-indigo-200 bg-indigo-50">
            <h2 className="text-base font-bold text-indigo-900">
              Real estate agent profile
            </h2>
            <p className="mt-1 text-sm text-indigo-900">
              Service areas, licence, specialties, awards, closed sales and
              detailed client ratings live on their own page.
            </p>
            {business ? (
              <LinkButton href="/dashboard/agent" className="mt-3">
                Add my agent credentials
              </LinkButton>
            ) : (
              <p className="mt-3 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-indigo-900">
                Fill in and save the card below first — the agent page opens as
                soon as it exists.
              </p>
            )}
          </Card>
        ) : null}

        <BusinessProfileForm
            business={business}
            vehicle={
              business?.vehicle
                ? {
                    vehicleType: business.vehicle.vehicleType,
                    make: business.vehicle.make,
                    model: business.vehicle.model,
                    year: String(business.vehicle.year),
                    mileage:
                      business.vehicle.mileage === null
                        ? ""
                        : String(business.vehicle.mileage),
                    mileageUnit: business.vehicle.mileageUnit,
                    fuelType: business.vehicle.fuelType ?? "",
                    transmission: business.vehicle.transmission ?? "",
                    ownership: business.vehicle.ownership ?? "",
                    condition: business.vehicle.condition ?? "",
                    price:
                      business.vehicle.price === null
                        ? ""
                        : String(business.vehicle.price),
                    currency: business.vehicle.currency,
                    negotiable: business.vehicle.negotiable,
                    features: business.vehicle.features,
                    documents: business.vehicle.documents,
                  }
                : undefined
            }
            categories={categories}
            defaultCategory={searchParams.category}
            defaultSubcategory={searchParams.subcategory}
            defaultProfileType={
              searchParams.type === "professional" ? "PROFESSIONAL" : "BUSINESS"
            }
            defaultCountry={requestCountry()}
            canFeatureSpecialty={effectivePlan(user) !== "FREE"}
            isPremium={effectivePlan(user) === "PREMIUM"}
            canAddFeed={
              effectivePlan(user) !== "FREE" ||
              Boolean(business && businessCanShowFeed(business))
            }
            extraCategoryLimit={extraCategoryLimit(user)}
            videoLimit={videoLimit(user)}
            servicePickLimit={servicePickLimit(user)}
            albumPhotoLimit={albumPhotoLimit(user)}
            playlistVideoLimit={playlistVideoLimit(user)}
            foundingMember={user.foundingNumber !== null}
          />

        {business ? (
          <Card className="border-amber-200 bg-amber-50">
            <h2 className="text-base font-bold text-amber-900">
              🤝 Do you want to sponsor any event?
            </h2>
            <p className="mt-1 text-sm text-amber-900">
              See upcoming events near you and ask organisers to partner. Once
              they approve, your photo and offer show on their event page.
            </p>
            <LinkButton href="/dashboard/sponsor" className="mt-3">
              Sponsor local events
            </LinkButton>
          </Card>
        ) : null}
    </div>
  );
}
