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
import { useState } from "react";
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
}) {
  const [state, formAction] = useFormState(
    saveBusinessProfileAction,
    emptyState,
  );
  const [subcategory, setSubcategory] = useState(
    business?.subcategorySlug ?? defaultSubcategory ?? "",
  );
  const [category, setCategory] = useState(
    business?.categorySlug ?? defaultCategory ?? "",
  );
  const [profileType, setProfileType] = useState(
    business?.profileType ?? defaultProfileType,
  );
  /** A private seller does not need 16 social buttons on a used-car ad. */
  const personalSeller =
    category === "buy-sell" && profileType === "PROFESSIONAL";
  const socials = personalSeller
    ? BUSINESS_SOCIALS.filter((social) => PERSONAL_SOCIALS.includes(social.key))
    : BUSINESS_SOCIALS.filter(
        (social) =>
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
    <form action={formAction} className="space-y-4">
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

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
            1. Basics &amp; location
          </h2>
          <p className="text-xs text-slate-500">
            Your name, category, address and what you do.
          </p>
        </div>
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
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
            2. Contact, branding &amp; media
          </h2>
          <p className="text-xs text-slate-500">
            WhatsApp, email, logo, cover banner, photos, videos and your
            website&apos;s RSS feed.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="WhatsApp number"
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
        <Field label="Phone" hint={DIAL_CODE_HINT}>
          <PhoneInput
            name="phone"
            defaultValue={business?.phone ?? ""}
            fallbackCode={homeCode}
          />
        </Field>
        <Field label="Public email">
          <input
            name="publicEmail"
            type="email"
            defaultValue={business?.publicEmail ?? ""}
            className={inputClass}
          />
        </Field>
        <PhotoAlbumField
          defaultValue={business?.albumUrl ?? ""}
          hint={
            Number.isFinite(albumPhotoLimit) ? (
              <>
                Your card holds one uploaded picture. Paste a public Google
                Photos album link and Godesi shows {albumPhotoLimit} photos from
                it, with a link that opens the whole album. No upload limit, no
                storage cost.{" "}
                {staffEdit ? null : (
                  <Link
                    href={MEDIA_UPGRADE_HREF}
                    className={UPGRADE_LINK_CLASS}
                  >
                    Upgrade to Featured (${MEDIA_UPGRADE_PRICE_USD} a year) to
                    show every photo →
                  </Link>
                )}
              </>
            ) : (
              "Your card holds one uploaded picture. Paste a public Google Photos album link and Godesi shows every photo in it, with a link that opens the whole album. No upload limit, no storage cost."
            )
          }
        />
        <ImageField
          name="logoUrl"
          label="Logo"
          purpose="logo"
          square
          defaultValue={business?.logoUrl ?? ""}
          hint={
            <>
              Your business logo or a photo of your shop or work, not a personal
              photo. Square logos look best. No logo? Open{" "}
              <a
                href="https://chatgpt.com"
                target="_blank"
                rel="noopener"
                className="font-semibold underline"
              >
                ChatGPT
              </a>{" "}
              and type: &quot;Create a clean, simple square logo for my &lt;your
              trade&gt; business named &lt;your business name&gt;, flat design,
              on a white background&quot; — download the image it makes and
              upload it here.
            </>
          }
        />
        <ImageField
          name="coverUrl"
          label="Cover photo (optional)"
          purpose="banner"
          defaultValue={business?.coverUrl ?? ""}
          previewClassName="h-32 w-full max-w-lg rounded-xl object-cover"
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
              and type: &quot;Create a wide 1600x500 banner photo of &lt;your
              work — e.g. a DJ booth with lights at an Indian wedding&gt;&quot;
              — download the image it makes and drag it here.
            </>
          }
        />
        <PlaylistField
          defaultValue={business?.playlistUrl ?? ""}
          hint={
            playlistVideoLimit !== null ? (
              <>
                Paste a public YouTube playlist or channel link. The Free plan
                shows its {playlistVideoLimit} newest videos on your page.{" "}
                {staffEdit ? null : (
                  <Link
                    href={MEDIA_UPGRADE_HREF}
                    className={UPGRADE_LINK_CLASS}
                  >
                    Upgrade to Featured (${MEDIA_UPGRADE_PRICE_USD} a year) to
                    show the whole playlist →
                  </Link>
                )}
              </>
            ) : undefined
          }
        />
        <Field
          label={
            canAddFeed
              ? "📰 Your website's RSS feed"
              : "📰 Your website's RSS feed (Featured)"
          }
          hint={
            <>
              Paste your blog or news feed, e.g. https://yoursite.com/feed.xml —
              {canAddFeed
                ? " the 5 latest posts show on your GoDesi page with links back to your site, and update by themselves. "
                : " save it now and your 5 latest posts will appear automatically on your card once you "}
              {!canAddFeed ? (
                <>
                  <Link href={MEDIA_UPGRADE_HREF} className={UPGRADE_LINK_CLASS}>
                    upgrade to Featured (${MEDIA_UPGRADE_PRICE_USD}/yr)
                  </Link>
                  .{" "}
                </>
              ) : null}
              <Link href={RSS_GUIDE_PATH} className={UPGRADE_LINK_CLASS}>
                How RSS feeds work →
              </Link>{" "}
              No website yet? GoDesi builds one with an RSS feed for $
              {WEBSITE_OFFER.customPriceUsd} — call Anil at{" "}
              <a
                href={WEBSITE_OFFER.ownerPhoneTel}
                className={UPGRADE_LINK_CLASS}
              >
                {WEBSITE_OFFER.ownerPhoneDisplay}
              </a>
              .
            </>
          }
        >
          <input
            name="rssFeedUrl"
            type="url"
            defaultValue={business?.rssFeedUrl ?? ""}
            placeholder="https://yoursite.com/feed.xml"
            className={inputClass}
          />
        </Field>
        <Field
          label={
            videoLimit > 1
              ? `Video links (up to ${videoLimit}, one per line)`
              : "Video link (YouTube or Vimeo)"
          }
          hint={
            videoLimit > 1
              ? `Paste up to ${videoLimit} YouTube or Vimeo links, one per line — they play on your page as a showreel.`
              : "Paste a link like https://youtu.be/abc123 — it plays on your page. Upgrade to show several videos."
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
        <Field label="Show my phone and email">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              name="showContact"
              defaultChecked={business ? !business.hideContact : true}
              className="h-4 w-4"
            />
            Show them on my card (Pro and Featured only — free cards keep
            WhatsApp)
          </label>
        </Field>
        <Field
          label="🎁 Offer for customers who mention GoDesi"
          hint="Shows on your digital card and the printable shop poster, e.g. “10% off — code GODESI10”"
        >
          <input
            name="referralOffer"
            defaultValue={business?.referralOffer ?? ""}
            maxLength={160}
            placeholder="e.g. 10% off first visit — code GODESI10"
            className={inputClass}
          />
        </Field>

        <Field label="Custom quotes">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              name="customQuote"
              defaultChecked={business?.customQuote ?? false}
              className="h-4 w-4"
            />
            I price every job individually — invite enquiries for a quote
          </label>
        </Field>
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
                type="url"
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

      <SubmitButton>
        {business ? "Save changes" : "Create my card"}
      </SubmitButton>
    </form>
  );
}
