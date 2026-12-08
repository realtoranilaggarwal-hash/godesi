"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useFormState } from "react-dom";
import { saveListingAction } from "@/app/actions/listings";
import { emptyState } from "@/lib/actions";
import { Field, inputClass } from "@/components/ui";
import { CurrencySelect } from "@/components/forms/CurrencySelect";
import { SubmitButton } from "@/components/SubmitButton";
import { WriteHelper } from "@/components/WriteHelper";
import { ImageDropzone } from "@/components/ImageDropzone";
import { PhotoAlbumField } from "@/components/forms/PhotoAlbumField";
import { PropertyFields } from "@/components/forms/PropertyFields";
import {
  FairHousingNotice,
  RoomSharingNotice,
} from "@/components/FairHousingNotice";
import {
  FURNISHING_LABELS,
  GENDER_LABELS,
  KIND_LABELS,
  isDigitalCategory,
} from "@/lib/listings";
import type { Listing, ListingKind, PropertyGroup } from "@prisma/client";
import { FormError } from "@/components/forms/FormError";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { CategoryPicker } from "@/components/forms/CategoryPicker";
import {
  EMPTY_VEHICLE,
  VehicleFields,
  type VehicleDefaults,
} from "@/components/forms/VehicleFields";
import { DomainPartners } from "@/components/DomainPartners";
import { DOMAIN_CATEGORY } from "@/lib/domainPartners";
import { DIAL_CODE_HINT } from "@/lib/dialCodes";

/** Grouped so nobody picks "for sale" expecting to sell a necklace. */
const KIND_GROUPS: { label: string; kinds: ListingKind[] }[] = [
  { label: "Homes & rooms", kinds: ["PROPERTY_SALE", "PROPERTY_RENT", "ROOM_OFFERED", "ROOM_WANTED"] },
  { label: "Buy & sell", kinds: ["MARKETPLACE"] },
];

export function ListingForm({
  defaultKind,
  imageLimit,
  defaultWhatsapp,
  defaultCurrency,
  categories,
  defaultGroup,
  defaultCountry,
  paidImageLimit,
  listing,
  sellOnly = false,
  defaultCategory,
  vehicle,
}: {
  defaultKind: ListingKind;
  imageLimit: number;
  /** Uploads a paid plan would give, used only in the upgrade nudge. */
  paidImageLimit: number;
  defaultWhatsapp: string;
  defaultCurrency: string;
  categories: { slug: string; name: string }[];
  /** Preselected property branch when arriving from the real-estate flow. */
  defaultGroup?: PropertyGroup;
  defaultCountry?: string;
  /** The saved listing, when its poster is editing it. */
  listing?: Listing & { images: { url: string }[] };
  /** Opened from Buy & sell: only item categories, no homes or rooms. */
  sellOnly?: boolean;
  /** Category the seller was browsing when they tapped "Sell". */
  defaultCategory?: string;
  /** Saved Cars & Bikes details, when editing a vehicle listing. */
  vehicle?: VehicleDefaults;
}) {
  const [state, formAction] = useFormState(saveListingAction, emptyState);
  const [kind, setKind] = useState<ListingKind>(defaultKind);
  const [delivery, setDelivery] = useState(
    listing?.deliveryOption ??
      (isDigitalCategory(defaultCategory) ? "online" : "pickup"),
  );
  // "Online" we filled in for a digital category, not one the seller chose.
  const [autoOnline, setAutoOnline] = useState(
    !listing?.deliveryOption && isDigitalCategory(defaultCategory),
  );
  const [categorySlug, setCategorySlug] = useState(
    listing?.categorySlug ?? defaultCategory ?? "",
  );
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => setKind(defaultKind), [defaultKind]);

  function chooseKind(next: ListingKind) {
    setKind(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("kind", next);
    // Picked from the all-listings dropdown: keep the dropdown on screen.
    params.set("all", "1");
    router.replace(`${pathname}?${params}`, { scroll: false });
  }
  const [images, setImages] = useState<string[]>(
    listing?.images.map((image) => image.url) ?? [],
  );

  const isRoom = kind === "ROOM_OFFERED" || kind === "ROOM_WANTED";
  const isProperty = kind === "PROPERTY_SALE" || kind === "PROPERTY_RENT";
  const isItem = kind === "MARKETPLACE";
  const monthly = isRoom || kind === "PROPERTY_RENT";

  return (
    <form action={formAction} className="space-y-4">
      <FormError>{state.error}</FormError>
      {listing ? <input type="hidden" name="listingId" value={listing.id} /> : null}

      {sellOnly ? (
        <input type="hidden" name="kind" value="MARKETPLACE" />
      ) : (
        <Field label="What are you listing?">
          <select
            name="kind"
            value={kind}
            onChange={(event) => chooseKind(event.target.value as ListingKind)}
            className={inputClass}
          >
            {KIND_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.kinds.map((option) => (
                  <option key={option} value={option}>
                    {KIND_LABELS[option]}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
      )}

      {isItem ? (
        <fieldset className="text-sm">
          <legend className="mb-1 font-medium text-slate-700">
            Category
            <span className="ml-1 text-rose-600" title="Required">
              *
            </span>
          </legend>
          <CategoryPicker
            categories={categories}
            defaultValue={listing?.categorySlug ?? defaultCategory}
            onPick={(slug) => {
              setCategorySlug(slug);
              if (isDigitalCategory(slug)) {
                setDelivery("online");
                setAutoOnline(true);
              } else if (autoOnline) {
                setDelivery("pickup");
                setAutoOnline(false);
              }
            }}
          />
          <span className="mt-1 block text-xs text-slate-500">
            Buyers browse by category, so pick the closest one.
          </span>
        </fieldset>
      ) : null}

      {isItem && categorySlug === DOMAIN_CATEGORY ? <DomainPartners /> : null}

      {isItem ? (
        <VehicleFields
          subcategorySlug={categorySlug}
          defaults={vehicle ?? EMPTY_VEHICLE}
          hidePrice
        />
      ) : null}

      <Field
        label="Title"
        hint={
          isItem
            ? "e.g. 22ct gold jhumka earrings, worn once"
            : "e.g. 2 BHK in Kothrud, close to metro"
        }
      >
        <input
          name="title"
          required
          minLength={6}
          defaultValue={listing?.title}
          className={inputClass}
        />
      </Field>
      <Field
        label="Description"
        hint={
          isItem
            ? "Condition, size, age, what's included, why you are selling"
            : "Amenities, house rules, what's included"
        }
      >
        <textarea
          name="description"
          rows={5}
          required
          defaultValue={listing?.description}
          className={inputClass}
        />
        <WriteHelper
          kind="listing"
          target="description"
          fields={{
            kind: "Listing type",
            title: "Title",
            city: "City",
            area: "Area",
            price: "Price",
          }}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="City"
          hint={isItem ? "Selling something digital? Type Online." : undefined}
        >
          <input
            name="city"
            required
            defaultValue={listing?.city}
            className={inputClass}
          />
        </Field>
        <Field label={isItem ? "Area (optional)" : "Area / locality"}>
          <input
            name="area"
            defaultValue={listing?.area ?? undefined}
            className={inputClass}
          />
        </Field>
        {isProperty ? (
          <>
            <Field label="State / province">
              <input
                name="state"
                maxLength={80}
                defaultValue={listing?.state ?? undefined}
                className={inputClass}
              />
            </Field>
            <Field label="Country">
              <input
                name="country"
                maxLength={80}
                defaultValue={listing?.country ?? defaultCountry}
                className={inputClass}
              />
            </Field>
          </>
        ) : null}
        <Field
          label={monthly ? "Rent per month" : "Price"}
          hint="Leave 0 for price on request"
        >
          <input
            name="price"
            type="number"
            min={0}
            defaultValue={listing?.price ?? 0}
            className={inputClass}
          />
        </Field>
        <CurrencySelect defaultValue={listing?.currency ?? defaultCurrency} />
        {isItem ? (
          <Field
            label="How does the buyer get it?"
            hint="Shown on the listing so buyers know before they message you"
            required
          >
            <select
              name="deliveryOption"
              value={delivery}
              onChange={(event) => {
                setDelivery(event.target.value);
                setAutoOnline(false);
              }}
              className={inputClass}
            >
              <option value="pickup">📍 Pick up at my location</option>
              <option value="ship">📦 I can ship it to them</option>
              <option value="either">🤝 Pick up or ship — buyer&apos;s choice</option>
              <option value="online">💻 Sent online (domain, file, code, ticket)</option>
            </select>
          </Field>
        ) : null}
        <Field
          label="Video link (YouTube or Vimeo)"
          hint={`Optional ${isItem ? "clip of the item" : "walkthrough"} — paste a link like https://youtu.be/abc123.`}
        >
          <input
            name="videoUrl"
            defaultValue={listing?.videoUrl ?? undefined}
            placeholder="https://www.youtube.com/watch?v=..."
            className={inputClass}
          />
        </Field>
        <Field
          label="WhatsApp number"
          hint={`Buyers message you directly here. ${DIAL_CODE_HINT}`}
          required
        >
          <PhoneInput
            name="whatsapp"
            required
            defaultValue={listing?.whatsapp ?? defaultWhatsapp}
          />
        </Field>

        {isProperty ? (
          <Field label="Bedrooms (BHK)">
            <input
              name="bedrooms"
              type="number"
              min={0}
              max={20}
              defaultValue={listing?.bedrooms ?? undefined}
              className={inputClass}
            />
          </Field>
        ) : null}

        {isRoom || isProperty ? (
          <Field label="Furnishing">
            <select
              name="furnishing"
              defaultValue={listing?.furnishing ?? ""}
              className={inputClass}
            >
              <option value="">Not specified</option>
              {Object.entries(FURNISHING_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        {isRoom ? (
          <Field label="Preferred flatmate">
            <select
              name="genderPref"
              defaultValue={listing?.genderPref ?? "ANY"}
              className={inputClass}
            >
              {Object.entries(GENDER_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
      </div>

      <Field
        label={imageLimit === 1 ? "Photo" : "Photos"}
        hint={
          imageLimit === 1
            ? "One photo free — make it the best one. For a full gallery, paste a Google Photos album below."
            : `Drag & drop up to ${imageLimit} photos — they are resized automatically.`
        }
      >
        <div className="space-y-3">
          {images.length ? (
            <div className="flex flex-wrap gap-2">
              {images.map((url) => (
                <div key={url} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt=""
                    className="h-20 w-28 rounded-xl border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((item) => item !== url))}
                    className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white"
                    aria-label="Remove photo"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          {images.length < imageLimit ? (
            <ImageDropzone
              purpose="listing"
              multiple={imageLimit > 1}
              onUploaded={(url) => setImages((current) => [...current, url].slice(0, imageLimit))}
            />
          ) : (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              {imageLimit === 1
                ? "That is your free photo. "
                : `That is all ${imageLimit} uploads on your plan. `}
              <strong>Want to show more?</strong> Put them in a free Google
              Photos album and paste the link below — as many photos as you like,
              shown right on your listing.{" "}
              <a href="/upgrade" target="_blank" className="font-bold underline">
                Or upgrade for {paidImageLimit} uploads
              </a>
              .
            </p>
          )}
          {images.map((url) => (
            <input key={url} type="hidden" name="images" value={url} />
          ))}
        </div>
      </Field>

      {isProperty ? (
        <PropertyFields
          forRent={kind === "PROPERTY_RENT"}
          defaultGroup={defaultGroup}
          values={listing}
        />
      ) : null}

      <PhotoAlbumField
        defaultValue={listing?.albumUrl ?? ""}
        hint={
          isProperty
            ? "Every room, for free — put the photos in a Google Photos album, paste the link, and Godesi shows a gallery that opens the whole album. Nothing to upload and no limit."
            : undefined
        }
      />

      {isProperty || isRoom ? <FairHousingNotice /> : null}
      {isRoom ? <RoomSharingNotice /> : null}

      <p className="rounded-xl bg-indigo-50 p-3 text-xs text-indigo-900">
        <strong>Selling or renting regularly?</strong> Our team builds you a
        custom website from ${WEBSITE_OFFER.customPriceUsd}, then $
        {WEBSITE_OFFER.monthlyUsd}/month with hosting included.{" "}
        <a href="/website" target="_blank" className="font-bold underline">
          See what you get →
        </a>
      </p>

      {listing ? (
        <SubmitButton pendingLabel="Saving...">Save changes</SubmitButton>
      ) : (
        <SubmitButton pendingLabel="Publishing...">Publish listing</SubmitButton>
      )}
    </form>
  );
}
