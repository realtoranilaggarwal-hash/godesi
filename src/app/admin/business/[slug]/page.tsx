import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { getCategoryTree } from "@/lib/directory";
import { BusinessProfileForm } from "@/components/forms/BusinessProfileForm";
import { Card } from "@/components/ui";
import { AssignOwnerForm } from "@/components/admin/AssignOwnerForm";
import { DeleteBusinessForm } from "@/components/admin/DeleteBusinessForm";
import {
  MAX_VIDEO_LIMIT,
  albumPhotoLimit,
  playlistVideoLimit,
} from "@/lib/plans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Staff edit — business card",
  robots: { index: false },
};

/** Lets admins and moderators edit any card straight from its public page. */
export default async function StaffBusinessEditPage({
  params,
}: {
  params: { slug: string };
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(
      `/login?next=${encodeURIComponent(`/admin/business/${params.slug}`)}`,
    );
  }
  if (!isStaff(user)) notFound();

  const [business, categories] = await Promise.all([
    db.business.findUnique({
      where: { slug: params.slug },
      include: {
        vehicle: true,
        owner: {
          select: {
            email: true,
            plan: true,
            planExpiresAt: true,
            foundingNumber: true,
          },
        },
      },
    }),
    getCategoryTree(),
  ]);
  if (!business) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Staff edit — {business.name}</h1>
        <Link
          href={`/business/${business.slug}`}
          className="text-sm font-semibold text-indigo-600 hover:underline"
        >
          View card →
        </Link>
      </div>
      <p className="text-sm text-slate-600">
        Owner: {business.owner?.email ?? "unclaimed"} · Plan:{" "}
        {business.owner?.plan ?? "—"} · Status: {business.status}
      </p>

      {user.role === "ADMIN" ? (
        <Card>
          <h2 className="text-lg font-bold">Hand this listing to its owner</h2>
          <p className="mb-3 mt-1 text-sm text-slate-600">
            For owners who can&apos;t claim it themselves. The listing moves
            into their account; if they have none, one is created and they get
            an email to set their own password.
          </p>
          <AssignOwnerForm
            businessId={business.id}
            ownerEmail={business.owner?.email ?? null}
          />
        </Card>
      ) : null}

      <Card>
        <BusinessProfileForm
          business={business}
          vehicle={
            business.vehicle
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
          defaultCountry={business.country ?? ""}
          canFeatureSpecialty
          isPremium
          canAddFeed
          extraCategoryLimit={20}
          foundingMember
          staffEdit
          videoLimit={MAX_VIDEO_LIMIT}
          albumPhotoLimit={albumPhotoLimit(business.owner)}
          playlistVideoLimit={playlistVideoLimit(business.owner)}
        />
      </Card>

      {user.role === "ADMIN" ? (
        <Card className="border-rose-200 bg-rose-50/40">
          <h2 className="text-lg font-bold text-rose-900">Danger zone</h2>
          <p className="mb-3 mt-1 text-sm text-rose-800">
            Permanently remove this listing from GoDesi, including its public
            page, reviews, deals, and media.
          </p>
          <DeleteBusinessForm
            businessId={business.id}
            businessName={business.name}
            notifyEmails={Array.from(
              new Set(
                [business.owner?.email, business.publicEmail]
                  .map((e) => e?.trim())
                  .filter((e): e is string => Boolean(e)),
              ),
            )}
          />
        </Card>
      ) : null}
    </div>
  );
}
