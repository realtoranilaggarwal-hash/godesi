"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import type { Business } from "@prisma/client";
import { saveBusinessProfileAction } from "@/app/actions/business";
import { emptyState } from "@/lib/actions";
import { Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import {
  CategorySelect,
  type CategoryOption,
} from "@/components/forms/CategorySelect";
import { ImageField } from "@/components/forms/ImageField";
import { PhotoAlbumField } from "@/components/forms/PhotoAlbumField";
import { PlaylistField } from "@/components/forms/PlaylistField";
import { WriteHelper } from "@/components/WriteHelper";
import {
  BUSINESS_SOCIALS,
  isMusicSubcategory,
  MUSIC_SOCIAL_KEYS,
} from "@/lib/businessSocials";
import { SpecialtyPicker } from "@/components/forms/SpecialtyPicker";
import { specialtySet } from "@/lib/specialties";
import {
  VehicleFields,
  type VehicleDefaults,
} from "@/components/forms/VehicleFields";
import { useState, useTransition } from "react";
import { COUNTRIES } from "@/lib/countries";
import { FormError } from "@/components/forms/FormError";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";
import { MEDIA_UPGRADE_HREF, MEDIA_UPGRADE_PRICE_USD } from "@/lib/plans";
import { RSS_GUIDE_PATH } from "@/lib/rssGuide";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { DIAL_CODE_HINT, dialCodeForCountry } from "@/lib/dialCodes";

const UPGRADE_LINK_CLASS = "font-semibold text-indigo-700 underline";

const EMPTY_VEHICLE: VehicleDefaults = {
  vehicleType: "",
  make: "",
  model: "",
  year: "",
  mileage: "",
  mileageUnit: "mi",
  fuelType: "",
  transmission: "",
  ownership: "",
  condition: "",
  price: "",
  currency: "USD",
  negotiable: false,
  features: [],
  documents: [],
};

/** Individual sellers in Buy & Sell only need these — the rest is business clutter. */
const TRUSTINDEX_AFFILIATE =
  "https://www.trustindex.io/ti-redirect.php?a=anilaggarw&c=my_campaign";

const PERSONAL_SOCIALS = ["websiteUrl", "instagramUrl", "facebookUrl"];
/** Agent-only profile links — pointless questions for DJs, caterers, etc. */
const REAL_ESTATE_SOCIALS = ["zillowUrl", "realtorUrl", "homesUrl"];

export function BusinessProfileForm({
  business,
  vehicle,
  categories,
  defaultCategory,
  defaultSubcategory,
  defaultProfileType = "BUSINESS",
  defaultCountry = "",
  canFeatureSpecialty = false,
  extraCategoryLimit = 0,
  foundingMember = false,
  staffEdit = false,
  videoLimit = 1,
  albumPhotoLimit = 6,
  playlistVideoLimit = null,
  servicePickLimit,
  canAddFeed = false,
  isPremium = false,
}: {
  business: Business | null;
  /** Saved Cars & Bikes details, when the card already has them. */
  vehicle?: VehicleDefaults;
  categories: CategoryOption[];
  /** Paid plans may highlight one specialisation as a badge. */
  canFeatureSpecialty?: boolean;
  /** Pre-selected when arriving from a category page or the guided posting flow. */
  defaultCategory?: string;
  defaultSubcategory?: string;
  defaultProfileType?: string;
  /** Guessed from the visitor's country so the field starts filled in. */
  defaultCountry?: string;
  /** Extra categories the member's plan (or founding seat) allows. */
  extraCategoryLimit?: number;
  foundingMember?: boolean;
  /** Staff editing somebody else's card: posts the id and skips plan limits. */
  staffEdit?: boolean;
  /** Showcase videos the plan allows; extras beyond it are kept but not shown. */
  videoLimit?: number;
  /** Album thumbnails the plan shows before the "see all photos" link. */
  albumPhotoLimit?: number;
  /** Free plan: the newest videos shown from the playlist; null shows it all. */
  playlistVideoLimit?: number | null;
  /** Ticks allowed per service picker; staff edits leave it unset. */
  servicePickLimit?: number;
  /** Featured cards (and staff) can show their site's latest posts from RSS. */
  canAddFeed?: boolean;
  /** Premium plan (or staff) unlocks the live Pinterest photo grid. */
  isPremium?: boolean;
}) {
  const [state, formAction] = useFormState(
    saveBusinessProfileAction,
    emptyState,
  );
  const [isPending, startTransition] = useTransition();
  const [subcategory, setSubcategory] = useState(
    business?.subcategorySlug ?? defaultSubcategory ?? "",
  );
  const [category, setCategory] = useState(
    business?.categorySlug ?? defaultCategory ?? "",
  );
  const [profileType, setProfileType] = useState(
    business?.profileType ?? defaultProfileType,
  );
  const [promptCopied, setPromptCopied] = useState(false);
  /** A private seller does not need 16 social buttons on a used-car ad. */
  const personalSeller =
    category === "buy-sell" && profileType === "PROFESSIONAL";
  const isPaidOrStaff = Boolean(staffEdit || canFeatureSpecialty || canAddFeed);
  const canUsePinterestGrid = Boolean(staffEdit || isPremium);
  const socials = personalSeller
    ? BUSINESS_SOCIALS.filter((social) => PERSONAL_SOCIALS.includes(social.key))
    : BUSINESS_SOCIALS.filter(
        (social) =>
          (social.key !== "pinterestUrl" || !canUsePinterestGrid) &&
          (category === "real-estate" ||
            !REAL_ESTATE_SOCIALS.includes(social.key)) &&
          (isMusicSubcategory(subcategory) ||
            !MUSIC_SOCIAL_KEYS.includes(social.key)),
      );
  /** Generic Starting price field — inline in the pricing row when the trade
   *  suppresses its own priceFrom question, standalone otherwise. */
  const startingPriceField = (
    <Field
      label="Starting price"
      hint="Shown as “From …” on marketplace cards. Leave blank to hide."
    >
      <div className="flex gap-2">
        <input
          name="startingPrice"
          type="number"
          min={0}
          defaultValue={business?.startingPrice ?? ""}
          className={inputClass}
        />
        <select
          name="priceCurrency"
          defaultValue={business?.priceCurrency ?? "USD"}
          aria-label="Price currency"
          className={inputClass}
        >
          <option value="USD">USD</option>
          <option value="INR">INR</option>
        </select>
      </div>
    </Field>
  );
  const inlineStartPrice = Boolean(
    specialtySet(subcategory)?.pricing?.some(
      (price) =>
        price.key === "priceFrom" && /^starting price/i.test(price.label),
    ),
  );
  /** Saved certifications split back into checkbox values and free-text extras. */
  const offered = specialtySet(subcategory)?.certifications?.options ?? [];
  const saved = business?.certifications ?? [];
  const knownCertifications = saved.filter((item) => offered.includes(item));
  const otherCertifications = saved
    .filter((item) => !offered.includes(item))
    .join(", ");

  /**
   * A starter card we put up from a public listing: staff tidy it up before the
   * owner claims it, so we cannot ask for the trade or a WhatsApp number they
   * have not given us — least of all the number we are keeping hidden.
   */
  const starterCard = staffEdit && business !== null && !business.ownerId;

  /**
   * Numbers we read off a public listing are national, so the picker starts on
   * the card's own country — otherwise a save either blocks on an empty picker
   * or writes the area code as if it were a dial code.
   */
  const homeCode = dialCodeForCountry(business?.country ?? defaultCountry);

  return (
    <form
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => {
          formAction(formData);
        });
      }}
      className="space-y-4"
    >
      <FormError>{state.error}</FormError>
      {staffEdit ? null : (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          📇 <strong>This is your business card</strong> — a page for your
          business or the service you offer. Use your business name, logo and
          work photos here. Your own photo and bio go on your{" "}
          <a href="/dashboard/me" className="font-semibold underline">
            personal profile
          </a>
          , which is separate.
        </p>
      )}
      {staffEdit && business ? (
        <>
          <input type="hidden" name="businessId" value={business.id} />
          <p className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-900">
            Staff edit — you are changing “{business.name}” on behalf of its
            owner.
          </p>
        </>
      ) : null}

      {/* Card-style editor mirroring the public digital card & QR view */}
      <section
        className={`overflow-hidden rounded-2xl bg-white shadow-sm ${
          isPaidOrStaff ? "ring-2 ring-amber-400/80" : "ring-1 ring-slate-200"
        }`}
      >
        <div
          className={`h-2 ${
            isPaidOrStaff
              ? "bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500"
              : "bg-gradient-to-r from-orange-500 via-rose-600 to-fuchsia-600"
          }`}
        />
        <div className="space-y-6 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
                1. Your digital card &amp; QR layout
              </h2>
              <p className="text-xs text-slate-500">
                Arranged just like your saved GoDesi card and QR page.
              </p>
            </div>
            {business ? (
              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                🪪 godesi.com/business/{business.slug}
              </span>
            ) : null}
          </div>

          {/* Wide cover banner across the top — extra image gated on Free */}
          {isPaidOrStaff || business?.coverUrl ? (
            <ImageField
              name="coverUrl"
              label="Cover photo (optional)"
              purpose="banner"
              defaultValue={business?.coverUrl ?? ""}
              previewClassName="h-32 w-full max-w-2xl rounded-xl object-cover"
              hint={
                <>
                  Shows as a wide strip across the top of your page — best at{" "}
                  <strong>1600 × 500 px</strong> (any wide photo works, it is
                  cropped to fit). No photo? Open{" "}
                  <a
                    href="https://chatgpt.com"
                    target="_blank"
                    rel="noopener"
                    className="font-semibold underline"
                  >
                    ChatGPT
                  </a>{" "}
                  and type: &quot;Create a wide 1600x500 banner photo of
                  &lt;your work — e.g. a DJ booth with lights at an Indian
                  wedding&gt;&quot; — download the image it makes and drag it
                  here.
                </>
              }
            />
          ) : (
            <Link
              href={MEDIA_UPGRADE_HREF}
              className="group relative block rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 transition hover:border-indigo-400 hover:bg-indigo-50/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 opacity-55">
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    🖼️ Cover banner photo (1600 × 500 px)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Free cards include 1 image (your logo). Upgrade to add a
                    wide cover banner and more photos.
                  </p>
                </div>
                <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white opacity-100 shadow-sm group-hover:bg-indigo-700">
                  🔒 Upgrade to add images →
                </span>
              </div>
            </Link>
          )}

          {/* Header row: identity + location on left, square logo on right */}
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="This card is for">
          <select
            name="profileType"
            value={profileType}
            onChange={(event) => setProfileType(event.target.value)}
            className={inputClass}
          >
            <option value="BUSINESS">A business / shop</option>
            <option value="PROFESSIONAL">An individual professional</option>
          </select>
        </Field>
        <Field label="Business or professional name" required>
          <input
            name="name"
            required
            defaultValue={business?.name ?? ""}
            className={inputClass}
          />
        </Field>
        {business ? (
          <Field
            label="Page address"
            hint="Letters, numbers and dashes. Old links and printed QR codes keep working."
          >
            <div className="flex items-center gap-1">
              <span className="shrink-0 text-sm text-slate-500">
                godesi.com/business/
              </span>
              <input
                name="slug"
                defaultValue={business.slug}
                pattern="[A-Za-z0-9 \-]{3,60}"
                title="3–60 letters, numbers or dashes"
                className={inputClass}
              />
            </div>
          </Field>
        ) : null}
        <CategorySelect
          required={!starterCard}
          categories={categories}
          defaultCategory={business?.categorySlug ?? defaultCategory}
          defaultSubcategory={business?.subcategorySlug ?? defaultSubcategory}
          onSubcategoryChange={setSubcategory}
          onCategoryChange={setCategory}
          extraLimit={extraCategoryLimit}
          defaultExtras={business?.extraCategorySlugs ?? []}
          foundingMember={foundingMember}
        />
        <Field
          label="Street address"
          hint="Optional — your shop or office, e.g. 1234 Oak Tree Rd. Leave blank if you work from home."
        >
          <input
            name="address"
            defaultValue={business?.address ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="City"
          hint="Work online or serve many areas? Type “Online”, “Anywhere” or your main base."
          required
        >
          <input
            name="city"
            required
            defaultValue={business?.city ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="State">
          <input
            name="state"
            defaultValue={business?.state ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Country" required>
          <input
            name="country"
            list="godesi-countries"
            required
            defaultValue={business?.country ?? defaultCountry}
            placeholder="Start typing…"
            className={inputClass}
          />
              <datalist id="godesi-countries">
                {COUNTRIES.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </Field>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
              <ImageField
                name="logoUrl"
                label="Logo (1 free image)"
                purpose="logo"
                square
                defaultValue={business?.logoUrl ?? ""}
                hint={
                  <>
                    Square business logo or shop photo. No logo? Ask{" "}
                    <a
                      href="https://chatgpt.com"
                      target="_blank"
                      rel="noopener"
                      className="font-semibold underline"
                    >
                      ChatGPT
                    </a>{" "}
                    for a flat square logo on white.
                  </>
                }
              />
            </div>
          </div>

      <SpecialtyPicker
        key={subcategory}
        subcategorySlug={subcategory}
        leadingPricingField={inlineStartPrice ? startingPriceField : undefined}
        defaults={{
          specialties: business?.specialties ?? [],
          featuredSpecialty: business?.featuredSpecialty ?? null,
          certifications: knownCertifications,
          certificationsOther: otherCertifications,
          licenseNumber: business?.licenseNumber ?? "",
          feeStructure: business?.feeStructure ?? "",
          carriers: business?.carriers ?? "",
          yearsExperience:
            business?.yearsExperience === null ||
            business?.yearsExperience === undefined
              ? ""
              : String(business.yearsExperience),
          serviceOptions: business?.serviceOptions ?? [],
          priceFrom: business?.priceFrom ?? "",
          priceHourly: business?.priceHourly ?? "",
          priceExtra: business?.priceExtra ?? "",
          availability: business?.availability ?? "",
          licenseDocUrl: business?.licenseDocUrl ?? "",
        }}
        canFeature={canFeatureSpecialty}
        cardSaved={Boolean(business)}
        pickLimit={staffEdit ? undefined : servicePickLimit}
      />

      <VehicleFields
        key={`vehicle-${subcategory}`}
        subcategorySlug={subcategory}
        defaults={vehicle ?? EMPTY_VEHICLE}
      />

      {inlineStartPrice ? null : startingPriceField}

        <Field label="About your business">
          <textarea
            name="description"
            rows={4}
            defaultValue={business?.description ?? ""}
            className={inputClass}
          />
          <WriteHelper
            kind="business"
            target="description"
            fields={{
              name: "Business name",
              city: "City",
              state: "State",
              category: "Category",
              subcategory: "Service",
            }}
          />
        </Field>

        {/* Contact lines left + live QR code right — mirrors DigitalCardFace */}
        <div className="grid gap-5 border-t border-slate-100 pt-5 lg:grid-cols-[minmax(0,1fr)_220px]">
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wide text-slate-500">
              Contact details on your card
            </h3>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
              <Field
                label="💬 WhatsApp number (always shown)"
                hint={
                  starterCard
                    ? "Only what the owner tells you to show."
                    : DIAL_CODE_HINT
                }
                required={!starterCard}
              >
                <PhoneInput
                  name="whatsappNumber"
                  required={!starterCard}
                  defaultValue={business?.whatsappNumber ?? ""}
                  fallbackCode={homeCode}
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <Field
                  label="📞 Phone number"
                  hint={
                    isPaidOrStaff ? (
                      DIAL_CODE_HINT
                    ) : (
                      <>
                        Shown on card with Pro/Featured ·{" "}
                        <Link
                          href={MEDIA_UPGRADE_HREF}
                          className={UPGRADE_LINK_CLASS}
                        >
                          Upgrade →
                        </Link>
                      </>
                    )
                  }
                >
                  <PhoneInput
                    name="phone"
                    defaultValue={business?.phone ?? ""}
                    fallbackCode={homeCode}
                  />
                </Field>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <Field
                  label="✉️ Public email"
                  hint={
                    isPaidOrStaff ? undefined : (
                      <>
                        Shown on card with Pro/Featured ·{" "}
                        <Link
                          href={MEDIA_UPGRADE_HREF}
                          className={UPGRADE_LINK_CLASS}
                        >
                          Upgrade →
                        </Link>
                      </>
                    )
                  }
                >
                  <input
                    name="publicEmail"
                    type="email"
                    defaultValue={business?.publicEmail ?? ""}
                    placeholder="hello@yourbusiness.com"
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Show my phone and email">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    name="showContact"
                    defaultChecked={business ? !business.hideContact : true}
                    className="h-4 w-4"
                  />
                  Show on my card (Pro &amp; Featured)
                </label>
              </Field>
              <Field label="Custom quotes">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    name="customQuote"
                    defaultChecked={business?.customQuote ?? false}
                    className="h-4 w-4"
                  />
                  Invite enquiries for a custom quote
                </label>
              </Field>
            </div>
          </div>

          {/* Live QR preview */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
            <p className="text-[11px] font-black uppercase tracking-wide text-slate-500">
              Your QR card
            </p>
            {business ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/qr/${business.slug}?card=1`}
                  alt={`QR code for ${business.name}`}
                  width={128}
                  height={128}
                  className="mt-2 rounded-xl border border-slate-200 bg-white p-1"
                />
                <a
                  href={`/api/qr/${business.slug}?card=1&download=1`}
                  className="mt-2 inline-block rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  ⬇️ Download QR
                </a>
                <Link
                  href={`/card/${business.slug}/poster`}
                  className="mt-1 text-[11px] font-semibold text-slate-600 hover:text-indigo-700 hover:underline"
                >
                  🖨️ Print shop poster
                </Link>
              </>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Save your card to generate your scannable QR code.
              </p>
            )}
          </div>
        </div>

        {/* How to use your QR + order or DIY visiting cards */}
        <details className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-3.5 text-xs text-slate-700">
          <summary className="cursor-pointer font-bold text-indigo-950">
            💡 Where to use your QR code &amp; get visiting cards (order or DIY
            with ChatGPT)
          </summary>
          <div className="mt-3 space-y-3">
            <p className="leading-relaxed">
              <strong>Best places to put your QR:</strong> visiting cards,
              checkout counter stand, shop window poster, takeaway bags &amp;
              boxes, flyers, car decal, WhatsApp status, and email signature.
              Every scan opens your GoDesi card and WhatsApp button.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/marketing-shop"
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 font-bold text-white shadow-sm hover:bg-indigo-700"
              >
                🪪 Order 1,000 QR visiting cards ($50 · design + shipping) →
              </Link>
              <a
                href={WEBSITE_OFFER.ownerPhoneTel}
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-300 bg-white px-3 py-1.5 font-bold text-indigo-800 hover:bg-indigo-50"
              >
                🎨 Ask GoDesi to design ({WEBSITE_OFFER.ownerPhoneDisplay})
              </a>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900">
                  🤖 Design your own visiting card free in ChatGPT
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const cardName =
                      business?.name?.trim() || "<Your Business Name>";
                    const cardPlace =
                      [business?.city, business?.state]
                        .filter(Boolean)
                        .join(", ") || "<Your City>";
                    const cardLink = business
                      ? `godesi.com/business/${business.slug}`
                      : "godesi.com/business/<your-card>";
                    const prompt = `Design a clean, print-ready double-sided visiting card (3.5 x 2 inches, 300 DPI) for "${cardName}" in ${cardPlace}. Front: business name, category, logo, WhatsApp number, and a neat callout "Scan to view our digital card & offers" with space on the right for my GoDesi QR code (${cardLink}). Back: short tagline and services list. Modern, crisp layout with high contrast.`;
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(prompt).catch(() => {});
                      setPromptCopied(true);
                      setTimeout(() => setPromptCopied(false), 2500);
                    }
                  }}
                  className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                >
                  {promptCopied ? "✓ Prompt copied!" : "Copy ChatGPT prompt"}
                </button>
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-600">
                Download your QR above, click{" "}
                <strong>Copy ChatGPT prompt</strong>, open{" "}
                <a
                  href="https://chatgpt.com"
                  target="_blank"
                  rel="noopener"
                  className="font-semibold text-indigo-700 underline"
                >
                  chatgpt.com
                </a>
                , attach your logo + QR image, and paste the prompt to generate
                your own visiting card.
              </p>
            </div>
          </div>
        </details>

        {/* Scissors-style customer coupon — mirrors public business card */}
        {isPaidOrStaff || business?.referralOffer ? (
          <div className="relative mt-2 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 p-4">
            <div className="absolute -top-3 left-4 flex items-center gap-1.5 bg-amber-50 px-2">
              <span aria-hidden>✂️</span>
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-700">
                Clip this coupon
              </span>
            </div>
            <Field
              label="Offer for customers who mention GoDesi"
              hint="Shows as a clip-out coupon on your digital card and printable shop poster."
            >
              <input
                name="referralOffer"
                defaultValue={business?.referralOffer ?? ""}
                maxLength={160}
                placeholder="e.g. 10% off first visit — code GODESI10"
                className={`${inputClass} bg-white font-semibold`}
              />
            </Field>
          </div>
        ) : (
          <Link
            href={MEDIA_UPGRADE_HREF}
            className="group relative mt-2 block rounded-2xl border-2 border-dashed border-amber-400/80 bg-amber-50/70 p-4 transition hover:border-amber-500 hover:bg-amber-50"
          >
            <div className="absolute -top-3 left-4 flex items-center gap-1.5 bg-amber-50 px-2">
              <span aria-hidden>✂️</span>
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-700">
                Clip this coupon
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 opacity-55">
                <p className="text-sm font-bold text-slate-800">
                  🎁 Offer for customers who mention GoDesi
                </p>
                <input
                  type="text"
                  readOnly
                  tabIndex={-1}
                  value=""
                  placeholder="e.g. 10% off first visit — code GODESI10"
                  className={`${inputClass} pointer-events-none mt-1.5 bg-white`}
                />
              </div>
              <span className="shrink-0 rounded-full bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm group-hover:bg-amber-700">
                🔒 Upgrade to add coupon →
              </span>
            </div>
          </Link>
        )}
        </div>

        <div
          className={`flex items-center justify-between px-5 py-2.5 ${
            isPaidOrStaff
              ? "bg-gradient-to-r from-amber-500 to-yellow-600"
              : "bg-slate-900"
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-widest text-white/90">
            {isPaidOrStaff ? "GoDesi featured card" : "GoDesi digital card"}
          </span>
          {business ? (
            <Link
              href={`/business/${business.slug}`}
              target="_blank"
              rel="noopener"
              className="text-[11px] font-semibold text-white hover:underline"
            >
              Preview live card ↗
            </Link>
          ) : null}
        </div>
      </section>

      {/* Section 2: Media, Videos & Website RSS Feed */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
            2. Photos, videos &amp; website RSS feed
          </h2>
          <p className="text-xs text-slate-500">
            Showcase extra photos, videos and automatic blog posts from your
            website.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Extra photos (Google Photos album) — gated beyond 1 free image */}
          {isPaidOrStaff || business?.albumUrl ? (
            <PhotoAlbumField
              allowSchemeless
              defaultValue={business?.albumUrl ?? ""}
              hint={
                Number.isFinite(albumPhotoLimit) ? (
                  <>
                    Paste a public Google Photos album link and Godesi shows{" "}
                    {albumPhotoLimit} photos from it.{" "}
                    {staffEdit ? null : (
                      <Link
                        href={MEDIA_UPGRADE_HREF}
                        className={UPGRADE_LINK_CLASS}
                      >
                        Upgrade to Featured (${MEDIA_UPGRADE_PRICE_USD}/yr) to
                        show every photo →
                      </Link>
                    )}
                  </>
                ) : (
                  "Paste a public Google Photos album link and Godesi shows every photo in it, with a link that opens the whole album."
                )
              }
            />
          ) : (
            <Link
              href={MEDIA_UPGRADE_HREF}
              className="group block rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 transition hover:border-indigo-400 hover:bg-indigo-50/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700 opacity-60">
                  📸 Photo gallery (more images)
                </span>
                <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white group-hover:bg-indigo-700">
                  🔒 Upgrade →
                </span>
              </div>
              <input
                type="text"
                inputMode="url"
                readOnly
                tabIndex={-1}
                placeholder="https://photos.app.goo.gl/..."
                className={`${inputClass} pointer-events-none mt-2 opacity-50`}
              />
              <p className="mt-1 text-xs text-slate-500">
                Free cards include 1 image. Click to upgrade and add more
                photos.
              </p>
            </Link>
          )}

          {/* Pinterest photo grid — Premium only */}
          {canUsePinterestGrid ? (
            <Field
              label="📌 Pinterest photo grid (Premium)"
              hint="Paste a public Pinterest profile or board link (e.g. https://www.pinterest.com/yourbrand/) — GoDesi pulls your pins into a live photo grid automatically."
            >
              <input
                name="pinterestUrl"
                type="text"
                inputMode="url"
                defaultValue={business?.pinterestUrl ?? ""}
                placeholder="https://www.pinterest.com/yourbrand/"
                className={inputClass}
              />
            </Field>
          ) : (
            <Link
              href="/pricing"
              className="group block rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 transition hover:border-indigo-400 hover:bg-indigo-50/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700 opacity-60">
                  📌 Pinterest photo grid
                </span>
                <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white group-hover:bg-indigo-700">
                  🔒 Premium →
                </span>
              </div>
              <input
                type="text"
                inputMode="url"
                readOnly
                tabIndex={-1}
                placeholder="https://www.pinterest.com/yourbrand/"
                className={`${inputClass} pointer-events-none mt-2 opacity-50`}
              />
              <p className="mt-1 text-xs text-slate-500">
                Premium businesses can pull a public Pinterest profile or board
                into a live photo grid.
              </p>
            </Link>
          )}

          {/* Website RSS feed — faded click-to-upgrade on Free */}
          {canAddFeed ? (
            <Field
              label="📰 Your website's RSS feed"
              hint={
                <>
                  Paste your blog or news feed, e.g.
                  https://yoursite.com/feed.xml — the 5 latest posts show on
                  your GoDesi page and update by themselves.{" "}
                  <Link href={RSS_GUIDE_PATH} className={UPGRADE_LINK_CLASS}>
                    How RSS feeds work →
                  </Link>
                </>
              }
            >
              <input
                name="rssFeedUrl"
                type="text"
                inputMode="url"
                defaultValue={business?.rssFeedUrl ?? ""}
                placeholder="https://yoursite.com/feed.xml"
                className={inputClass}
              />
            </Field>
          ) : (
            <Link
              href={MEDIA_UPGRADE_HREF}
              className="group block rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 transition hover:border-indigo-400 hover:bg-indigo-50/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700 opacity-60">
                  📰 Your website&apos;s RSS feed
                </span>
                <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white group-hover:bg-indigo-700">
                  🔒 Upgrade →
                </span>
              </div>
              <input
                type="text"
                inputMode="url"
                readOnly
                tabIndex={-1}
                placeholder="https://yoursite.com/feed.xml"
                className={`${inputClass} pointer-events-none mt-2 opacity-50`}
              />
              <p className="mt-1 text-xs text-slate-500">
                Auto-show your 5 latest website posts on your card. Click to
                upgrade (${MEDIA_UPGRADE_PRICE_USD}/yr). No website? Call Anil
                at {WEBSITE_OFFER.ownerPhoneDisplay}.
              </p>
            </Link>
          )}

          {/* Video links — 1 free video, extra videos & playlist faded click-to-upgrade */}
          <div className="space-y-2">
            <Field
              label={
                videoLimit > 1
                  ? `🎬 Video links (up to ${videoLimit}, one per line)`
                  : "🎬 Video link (1 free YouTube or Vimeo)"
              }
              hint={
                videoLimit > 1
                  ? `Paste up to ${videoLimit} YouTube or Vimeo links, one per line.`
                  : "Paste 1 link like https://youtu.be/abc123 — it plays on your page."
              }
            >
              <textarea
                name="videoUrls"
                rows={videoLimit > 1 ? 4 : 2}
                defaultValue={(business?.videoUrls?.length
                  ? business.videoUrls
                  : business?.videoUrl
                    ? [business.videoUrl]
                    : []
                ).join("\n")}
                placeholder="https://www.youtube.com/watch?v=..."
                className={inputClass}
              />
            </Field>
            {videoLimit <= 1 && !staffEdit ? (
              <Link
                href={MEDIA_UPGRADE_HREF}
                className="flex items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600 transition hover:border-indigo-400 hover:bg-indigo-50/40"
              >
                <span className="opacity-70">+ Add more showcase videos</span>
                <span className="font-bold text-indigo-700">
                  🔒 Upgrade →
                </span>
              </Link>
            ) : null}
          </div>

          {/* YouTube playlist — faded click-to-upgrade on Free */}
          {isPaidOrStaff || business?.playlistUrl ? (
            <PlaylistField
              allowSchemeless
              defaultValue={business?.playlistUrl ?? ""}
              hint={
                playlistVideoLimit !== null ? (
                  <>
                    Paste a public YouTube playlist or channel link.{" "}
                    {staffEdit ? null : (
                      <Link
                        href={MEDIA_UPGRADE_HREF}
                        className={UPGRADE_LINK_CLASS}
                      >
                        Upgrade to Featured (${MEDIA_UPGRADE_PRICE_USD}/yr) to
                        show the whole playlist →
                      </Link>
                    )}
                  </>
                ) : undefined
              }
            />
          ) : (
            <Link
              href={MEDIA_UPGRADE_HREF}
              className="group block rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 transition hover:border-indigo-400 hover:bg-indigo-50/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700 opacity-60">
                  ▶️ YouTube playlist or channel
                </span>
                <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white group-hover:bg-indigo-700">
                  🔒 Upgrade →
                </span>
              </div>
              <input
                type="text"
                inputMode="url"
                readOnly
                tabIndex={-1}
                placeholder="https://youtube.com/@yourchannel"
                className={`${inputClass} pointer-events-none mt-2 opacity-50`}
              />
              <p className="mt-1 text-xs text-slate-500">
                Show multiple videos from your channel automatically. Click to
                upgrade.
              </p>
            </Link>
          )}
        </div>
      </section>

      <details
        className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
        open
      >
        <summary className="cursor-pointer text-sm font-bold text-slate-900">
          Social &amp; profile links
        </summary>
        <p className="mt-1 text-xs text-slate-500">
          {personalSeller
            ? "Optional — add a profile so buyers can see who they are dealing with."
            : "Add every profile you have — each one appears as a button on your public card. Leave the rest blank."}
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {socials.map((social) => (
            <Field
              key={social.key}
              label={`${social.icon} ${social.label}`}
              hint={
                social.key === "websiteUrl" ? (
                  <>
                    No website?{" "}
                    <a
                      href="/website"
                      target="_blank"
                      rel="noopener"
                      className="font-semibold text-indigo-700 underline"
                    >
                      AI builds you one — preview free →
                    </a>
                  </>
                ) : undefined
              }
            >
              <input
                name={social.key}
                type="text"
                inputMode="url"
                defaultValue={business?.[social.key] ?? ""}
                placeholder={social.placeholder}
                className={inputClass}
              />
            </Field>
          ))}
        </div>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          <strong>Want more Google reviews?</strong> Paste your Google
          &quot;write a review&quot; link above and a ✍️ Review us on Google
          button shows on your card. Add a public reviews page too and visitors
          get a ⭐ Read our reviews button. Tools like Trustindex give you both,
          plus a QR code and a reviews widget for your website.{" "}
          <a
            href={TRUSTINDEX_AFFILIATE}
            target="_blank"
            rel="noopener sponsored"
            className="font-bold underline"
          >
            Try Trustindex →
          </a>{" "}
          <span className="text-amber-700">(affiliate link)</span>
        </p>
        <p className="mt-3 rounded-xl bg-indigo-50 p-3 text-xs text-indigo-900">
          <strong>No website yet?</strong> Our team builds you a custom website
          from ${WEBSITE_OFFER.customPriceUsd}, then ${WEBSITE_OFFER.monthlyUsd}
          /month with hosting included.{" "}
          <a href="/website" target="_blank" className="font-bold underline">
            See what you get and send your details →
          </a>
        </p>
      </details>

      <details className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
        <summary className="cursor-pointer text-sm font-bold text-slate-900">
          🔎 How you appear on Google (optional)
        </summary>
        <p className="mt-1 text-xs text-slate-500">
          Google writes the title and snippet for your page automatically — fill
          these only if you want your own words in search results and in the
          preview when your page is shared on WhatsApp or Facebook.
        </p>
        <div className="mt-3 grid gap-3">
          <Field
            label="Search title"
            hint="Up to ~60 characters — e.g. “DJ East Brunswick | Indian Wedding DJ & Sound”"
          >
            <input
              name="seoTitle"
              defaultValue={business?.seoTitle ?? ""}
              maxLength={80}
              placeholder="Your name — your trade in your city"
              className={inputClass}
            />
          </Field>
          <Field
            label="Search description"
            hint="One or two lines, up to ~160 characters — what you do, where, and why book you."
          >
            <textarea
              name="seoDescription"
              rows={2}
              defaultValue={business?.seoDescription ?? ""}
              maxLength={200}
              className={inputClass}
            />
          </Field>
        </div>
      </details>

      <FormError>{state.error}</FormError>
      <SubmitButton disabled={isPending}>
        {isPending
          ? "Saving..."
          : business
            ? "Save changes"
            : "Create my card"}
      </SubmitButton>
    </form>
  );
}
