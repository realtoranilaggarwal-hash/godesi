import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ListingKind } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PLANS, listingImageLimit } from "@/lib/plans";
import { ListingForm } from "@/components/forms/ListingForm";
import { Card } from "@/components/ui";
import { PostAnything } from "@/components/PostAnything";
import { requestCurrency } from "@/lib/currency";
import { marketplaceCategories } from "@/lib/listingsQueries";
import { isPropertyGroup } from "@/lib/property";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Post a property, room or item — free listing",
  description:
    "List a home for sale or rent, a room to share or something to sell. Free, with photos, video and WhatsApp contact. Fair housing rules apply.",
  alternates: { canonical: "/listings/new" },
};

const KINDS: ListingKind[] = [
  "PROPERTY_SALE",
  "PROPERTY_RENT",
  "ROOM_OFFERED",
  "ROOM_WANTED",
  "MARKETPLACE",
];

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: {
    kind?: string;
    group?: string;
    category?: string;
    all?: string;
  };
}) {
  const user = await getCurrentUser();
  if (!user) {
    const query = new URLSearchParams(
      Object.entries(searchParams).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ).toString();
    const next = `/listings/new${query ? `?${query}` : ""}`;
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  const [business, categories] = await Promise.all([
    db.business.findUnique({
      where: { ownerId: user.id },
      select: { whatsappNumber: true, phone: true },
    }),
    marketplaceCategories(),
  ]);

  const kind = KINDS.includes(searchParams.kind as ListingKind)
    ? (searchParams.kind as ListingKind)
    : "PROPERTY_SALE";
  // Arriving from Buy & sell ("Sell something"): only the item form.
  const sellOnly = searchParams.kind === "MARKETPLACE" && !searchParams.all;
  const defaultCategory = categories.some(
    (category) => category.slug === searchParams.category,
  )
    ? searchParams.category
    : undefined;
  const group =
    searchParams.group && isPropertyGroup(searchParams.group)
      ? searchParams.group
      : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {sellOnly ? (
        <div>
          <h1 className="text-2xl font-bold">Sell something 🛍️</h1>
          <p className="text-sm text-slate-600">
            Pick a category, add a photo and a price. Free, and buyers message
            you on WhatsApp.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Selling a car or bike? Pick Cars &amp; Bikes for the full vehicle
            form. Selling or renting a home?{" "}
            <Link
              href="/listings/new?kind=PROPERTY_SALE"
              className="font-semibold text-indigo-600 hover:underline"
            >
              Use the home form →
            </Link>
          </p>
        </div>
      ) : (
        <>
          <div>
            <h1 className="text-2xl font-bold">Post a listing</h1>
            <p className="text-sm text-slate-600">
              A home to sell or rent, a room to share, or anything you want to
              sell — jewellery, clothes, furniture, electronics. A minute, and
              free.
            </p>
          </div>
          <PostAnything title="Everything you can post on GoDesi" />
        </>
      )}
      <Card>
        <ListingForm
          key={group ?? ""}
          defaultKind={kind}
          imageLimit={listingImageLimit(user)}
          paidImageLimit={PLANS.PRO.mediaLimit}
          defaultWhatsapp={business?.whatsappNumber ?? business?.phone ?? ""}
          defaultCurrency={requestCurrency()}
          categories={categories}
          defaultGroup={group}
          sellOnly={sellOnly}
          defaultCategory={defaultCategory}
          defaultCountry={
            requestCurrency() === "INR" ? "India" : "United States"
          }
        />
      </Card>
    </div>
  );
}
