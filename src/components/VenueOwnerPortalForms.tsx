"use client";

import { useFormState } from "react-dom";
import {
  ownerDeleteVenueHallAction,
  ownerSaveVenueHallAction,
  ownerUpdateVenueMediaAction,
  ownerUpdateVenueProfileAction,
} from "@/app/actions/venuePortal";
import { emptyState } from "@/lib/actions";
import {
  US_STATES,
  VENUE_CATEGORIES,
  VENUE_CATERING_OPTIONS,
  VENUE_EVENT_TYPES,
  VENUE_FACILITIES,
} from "@/lib/venueMarketplace";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";
import { SubmitButton } from "@/components/SubmitButton";
import { Field, inputClass } from "@/components/ui";

type VenueProfileProps = {
  venue: {
    id: string;
    name: string;
    legalName: string | null;
    description: string | null;
    address: string | null;
    city: string;
    state: string | null;
    zipCode: string | null;
    country: string | null;
    contactPerson: string | null;
    bookingEmail: string | null;
    bookingPhone: string | null;
    website: string | null;
    mapsUrl: string | null;
    businessHours: string | null;
    yearsInOperation: number | null;
    indoorOutdoor: string | null;
    totalSqFt: number | null;
    maxCapacity: number | null;
    seatedCapacity: number | null;
    theaterCapacity: number | null;
    standingCapacity: number | null;
    categories: string[];
    eventTypes: string[];
    facilities: string[];
    cateringOptions: string[];
    bookable: boolean;
    status: string;
  };
};

export function OwnerProfileForm({ venue }: VenueProfileProps) {
  const [state, formAction] = useFormState(
    ownerUpdateVenueProfileAction,
    emptyState,
  );

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="venueId" value={venue.id} />
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Venue Name" required>
          <input
            name="name"
            required
            defaultValue={venue.name}
            className={inputClass}
          />
        </Field>
        <Field label="Legal Name">
          <input
            name="legalName"
            defaultValue={venue.legalName ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Street Address">
          <input
            name="address"
            defaultValue={venue.address ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="City" required>
          <input
            name="city"
            required
            defaultValue={venue.city}
            className={inputClass}
          />
        </Field>
        <Field label="State">
          <select
            name="state"
            defaultValue={venue.state ?? ""}
            className={inputClass}
          >
            <option value="">Select US state…</option>
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </Field>
        <Field label="ZIP Code">
          <input
            name="zipCode"
            defaultValue={venue.zipCode ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Contact Person">
          <input
            name="contactPerson"
            defaultValue={venue.contactPerson ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Inquiry / Booking Email">
          <input
            name="bookingEmail"
            type="email"
            defaultValue={venue.bookingEmail ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Contact Phone">
          <input
            name="bookingPhone"
            defaultValue={venue.bookingPhone ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Website URL">
          <input
            name="website"
            type="url"
            defaultValue={venue.website ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Google Maps URL">
          <input
            name="mapsUrl"
            type="url"
            defaultValue={venue.mapsUrl ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Business Hours">
          <input
            name="businessHours"
            defaultValue={venue.businessHours ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Years in Operation">
          <input
            name="yearsInOperation"
            type="number"
            min={0}
            defaultValue={venue.yearsInOperation ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Indoor / Outdoor">
          <select
            name="indoorOutdoor"
            defaultValue={venue.indoorOutdoor ?? "INDOOR"}
            className={inputClass}
          >
            <option value="INDOOR">Indoor</option>
            <option value="OUTDOOR">Outdoor</option>
            <option value="BOTH">Indoor &amp; Outdoor</option>
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-5">
        <Field label="Max Guests">
          <input
            name="maxCapacity"
            type="number"
            min={0}
            defaultValue={venue.maxCapacity ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Seated">
          <input
            name="seatedCapacity"
            type="number"
            min={0}
            defaultValue={venue.seatedCapacity ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Theater">
          <input
            name="theaterCapacity"
            type="number"
            min={0}
            defaultValue={venue.theaterCapacity ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Standing">
          <input
            name="standingCapacity"
            type="number"
            min={0}
            defaultValue={venue.standingCapacity ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Total Sq Ft">
          <input
            name="totalSqFt"
            type="number"
            min={0}
            defaultValue={venue.totalSqFt ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="About Your Venue">
        <textarea
          name="description"
          rows={4}
          defaultValue={venue.description ?? ""}
          className={inputClass}
        />
      </Field>

      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            Categories
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {VENUE_CATEGORIES.map((c) => (
              <label
                key={c.slug}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              >
                <input
                  type="checkbox"
                  name="categories"
                  value={c.slug}
                  defaultChecked={venue.categories.includes(c.slug)}
                />
                <span>
                  {c.emoji} {c.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            Event Types
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {VENUE_EVENT_TYPES.map((ev) => (
              <label
                key={ev}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              >
                <input
                  type="checkbox"
                  name="eventTypes"
                  value={ev}
                  defaultChecked={venue.eventTypes.includes(ev)}
                />
                <span>{ev}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            Facilities
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {VENUE_FACILITIES.map((fac) => (
              <label
                key={fac}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              >
                <input
                  type="checkbox"
                  name="facilities"
                  value={fac}
                  defaultChecked={venue.facilities.includes(fac)}
                />
                <span>{fac}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            Catering Options
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {VENUE_CATERING_OPTIONS.map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              >
                <input
                  type="checkbox"
                  name="cateringOptions"
                  value={opt}
                  defaultChecked={venue.cateringOptions.includes(opt)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        <input
          type="checkbox"
          name="bookable"
          defaultChecked={venue.bookable}
        />
        Accept direct quote &amp; availability inquiries on GoDesi
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingLabel="Saving…">Save Profile Changes</SubmitButton>
        {venue.status === "DRAFT" ? (
          <button
            type="submit"
            name="submitForReview"
            value="1"
            className="rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-4 py-2 text-xs font-black text-slate-950 shadow-sm hover:brightness-105"
          >
            Submit Draft for Approval →
          </button>
        ) : null}
      </div>
    </form>
  );
}

type HallRecord = {
  id: string;
  name: string;
  description: string | null;
  photos: string[];
  minCapacity: number | null;
  maxCapacity: number | null;
  seatedCapacity: number | null;
  standingCapacity: number | null;
  sqFt: number | null;
  facilities: string[];
  foodArrangements: string | null;
  pricingNotes: string | null;
  minGuests: number | null;
  availabilityNotes: string | null;
  sortOrder: number;
  active: boolean;
};

export function OwnerHallEditorForm({
  venueId,
  hall,
}: {
  venueId: string;
  hall?: HallRecord;
}) {
  const [state, formAction] = useFormState(
    ownerSaveVenueHallAction,
    emptyState,
  );

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black text-slate-900">
          {hall ? `Edit Hall: ${hall.name}` : "+ Add New Hall / Event Space"}
        </h3>
        {hall ? (
          <form action={ownerDeleteVenueHallAction}>
            <input type="hidden" name="venueId" value={venueId} />
            <input type="hidden" name="hallId" value={hall.id} />
            <button
              type="submit"
              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
            >
              Delete Hall
            </button>
          </form>
        ) : null}
      </div>

      <form action={formAction} className="space-y-3">
        <input type="hidden" name="venueId" value={venueId} />
        {hall ? <input type="hidden" name="hallId" value={hall.id} /> : null}
        <FormError>{state.error}</FormError>
        <FormSuccess>{state.success}</FormSuccess>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Hall Name" required>
            <input
              name="name"
              required
              defaultValue={hall?.name ?? ""}
              placeholder="e.g. Sapphire Ballroom"
              className={inputClass}
            />
          </Field>
          <Field label="Display Order">
            <input
              name="sortOrder"
              type="number"
              min={0}
              defaultValue={hall?.sortOrder ?? 0}
              className={inputClass}
            />
          </Field>
          <Field label="Status">
            <select
              name="active"
              defaultValue={hall?.active === false ? "off" : "on"}
              className={inputClass}
            >
              <option value="on">Active (Visible)</option>
              <option value="off">Hidden</option>
            </select>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-5">
          <Field label="Min Guests">
            <input
              name="minCapacity"
              type="number"
              min={0}
              defaultValue={hall?.minCapacity ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Max Guests">
            <input
              name="maxCapacity"
              type="number"
              min={0}
              defaultValue={hall?.maxCapacity ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Seated">
            <input
              name="seatedCapacity"
              type="number"
              min={0}
              defaultValue={hall?.seatedCapacity ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Standing">
            <input
              name="standingCapacity"
              type="number"
              min={0}
              defaultValue={hall?.standingCapacity ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Sq Ft">
            <input
              name="sqFt"
              type="number"
              min={0}
              defaultValue={hall?.sqFt ?? ""}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Description">
          <textarea
            name="description"
            rows={2}
            defaultValue={hall?.description ?? ""}
            className={inputClass}
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Food & Catering Notes">
            <input
              name="foodArrangements"
              defaultValue={hall?.foodArrangements ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Pricing Notes">
            <input
              name="pricingNotes"
              defaultValue={hall?.pricingNotes ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Availability Notes">
            <input
              name="availabilityNotes"
              defaultValue={hall?.availabilityNotes ?? ""}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Hall Photo URLs (one https:// URL per line)">
          <textarea
            name="photos"
            rows={2}
            defaultValue={(hall?.photos ?? []).join("\n")}
            className={inputClass}
          />
        </Field>

        <div>
          <p className="mb-1 text-[11px] font-bold uppercase text-slate-600">
            Hall Facilities
          </p>
          <div className="grid gap-1.5 sm:grid-cols-4">
            {VENUE_FACILITIES.map((fac) => (
              <label
                key={fac}
                className="flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"
              >
                <input
                  type="checkbox"
                  name="facilities"
                  value={fac}
                  defaultChecked={hall?.facilities.includes(fac)}
                />
                <span>{fac}</span>
              </label>
            ))}
          </div>
        </div>

        <SubmitButton pendingLabel="Saving…">
          {hall ? "Save Hall Changes" : "Add Hall"}
        </SubmitButton>
      </form>
    </div>
  );
}

export function OwnerMediaForm({
  venue,
}: {
  venue: {
    id: string;
    coverPhotoUrl: string | null;
    logoUrl: string | null;
    virtualTourUrl: string | null;
    videoUrls: string[];
    floorPlanUrls: string[];
    brochureUrls: string[];
    mediaAuthorized: boolean;
    photos: { url: string }[];
  };
}) {
  const [state, formAction] = useFormState(
    ownerUpdateVenueMediaAction,
    emptyState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="venueId" value={venue.id} />
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Cover Photo URL">
          <input
            name="coverPhotoUrl"
            type="url"
            defaultValue={venue.coverPhotoUrl ?? ""}
            placeholder="https://..."
            className={inputClass}
          />
        </Field>
        <Field label="Venue Logo URL">
          <input
            name="logoUrl"
            type="url"
            defaultValue={venue.logoUrl ?? ""}
            placeholder="https://..."
            className={inputClass}
          />
        </Field>
        <Field label="360° Virtual Tour URL">
          <input
            name="virtualTourUrl"
            type="url"
            defaultValue={venue.virtualTourUrl ?? ""}
            placeholder="https://..."
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Gallery Photo URLs (one https:// URL per line)">
        <textarea
          name="galleryUrls"
          rows={5}
          defaultValue={venue.photos.map((p) => p.url).join("\n")}
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Video URLs (one per line)">
          <textarea
            name="videoUrls"
            rows={3}
            defaultValue={venue.videoUrls.join("\n")}
            className={inputClass}
          />
        </Field>
        <Field label="Floor Plan URLs (PDF/image, one per line)">
          <textarea
            name="floorPlanUrls"
            rows={3}
            defaultValue={venue.floorPlanUrls.join("\n")}
            className={inputClass}
          />
        </Field>
        <Field label="Brochure URLs (PDF, one per line)">
          <textarea
            name="brochureUrls"
            rows={3}
            defaultValue={venue.brochureUrls.join("\n")}
            className={inputClass}
          />
        </Field>
      </div>

      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
        <input
          type="checkbox"
          name="mediaAuthorized"
          defaultChecked={venue.mediaAuthorized}
          className="mt-0.5"
        />
        <span>
          <strong>Media Authorization:</strong> I confirm I own or am authorized
          to publish all photos, videos, floor plans, and brochures listed above
          on GoDesi.com.
        </span>
      </label>

      <SubmitButton pendingLabel="Saving…">Save Media &amp; Floor Plans</SubmitButton>
    </form>
  );
}
