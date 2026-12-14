import Link from "next/link";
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

const KINDS: ListingKind[] = [
  "PROPERTY_SALE",
  "PROPERTY_RENT",
  "ROOM_OFFERED",
  "ROOM_WANTED",
  "MARKETPLACE",
];

export type NewListingSearchParams = {
  kind?: string;
  group?: string;
  category?: string;
  all?: string;
};

export async function NewListingView({
  searchParams,
  showSidebar = true,
}: {
  searchParams: NewListingSearchParams;
  showSidebar?: boolean;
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

  const formColumn = (
    <div className="min-w-0 flex-1 space-y-4">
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
              href={
                showSidebar
                  ? "/listings/new?kind=PROPERTY_SALE"
                  : "/dashboard/post/property-sale"
              }
              className="font-semibold text-indigo-600 hover:underline"
            >
              Use the home form →
            </Link>
          </p>
        </div>
      ) : (
        <div>
          <h1 className="text-2xl font-bold">Post a listing</h1>
          <p className="text-sm text-slate-600">
            A home to sell or rent, a room to share, or anything you want to
            sell — jewellery, clothes, furniture, electronics. A minute, and
            free.
          </p>
        </div>
      )}
      <Card>
        <ListingForm
          key={`${kind}-${group ?? ""}`}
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

  if (!showSidebar) {
    return <div className="mx-auto max-w-3xl">{formColumn}</div>;
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 lg:flex-row lg:items-start">
      <aside
        aria-label="Everything you can post on GoDesi"
        className="w-full shrink-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:w-64 lg:overflow-y-auto"
      >
        <PostAnything
          title="Everything you can post on GoDesi"
          hasCard={Boolean(business)}
          layout="sidebar"
          keepLeftNav
          activeHref={`/listings/new?kind=${kind}`}
        />
      </aside>
      {formColumn}
    </div>
  );
}
