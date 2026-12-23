"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import { saveVenueOnboardingAction } from "@/app/actions/venuePortal";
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
import { Field, inputClass } from "@/components/ui";

type HallDraft = {
  name: string;
  description: string;
  minCapacity: string;
  maxCapacity: string;
  sqFt: string;
  foodArrangements: string;
  pricingNotes: string;
};

export type VenueDraftSeed = {
  id?: string;
  name?: string;
  legalName?: string;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  contactPerson?: string;
  bookingEmail?: string;
  bookingPhone?: string;
  website?: string;
  businessHours?: string;
  yearsInOperation?: number | null;
  indoorOutdoor?: string;
  totalSqFt?: number | null;
  maxCapacity?: number | null;
  seatedCapacity?: number | null;
  theaterCapacity?: number | null;
  standingCapacity?: number | null;
  categories?: string[];
  eventTypes?: string[];
  facilities?: string[];
  cateringOptions?: string[];
  coverPhotoUrl?: string;
  galleryUrls?: string[];
  videoUrls?: string[];
  virtualTourUrl?: string;
  floorPlanUrls?: string[];
  brochureUrls?: string[];
  mediaAuthorized?: boolean;
  halls?: HallDraft[];
};

const STEPS = [
  { id: 1, label: "1. Business & Location" },
  { id: 2, label: "2. Categories & Facilities" },
  { id: 3, label: "3. Halls & Spaces" },
  { id: 4, label: "4. Media & Submit" },
] as const;

export function VenueJoinWizard({ initial }: { initial?: VenueDraftSeed }) {
  const [state, formAction] = useFormState(
    saveVenueOnboardingAction,
    emptyState,
  );
  const [step, setStep] = useState<number>(1);
  const [intent, setIntent] = useState<"draft" | "submit">("submit");
  const [halls, setHalls] = useState<HallDraft[]>(
    initial?.halls?.length
      ? initial.halls
      : [
          {
            name: "",
            description: "",
            minCapacity: "",
            maxCapacity: "",
            sqFt: "",
            foodArrangements: "",
            pricingNotes: "",
          },
        ],
  );

  function updateHall(idx: number, key: keyof HallDraft, value: string) {
    setHalls((prev) =>
      prev.map((h, i) => (i === idx ? { ...h, [key]: value } : h)),
    );
  }

  function addHall() {
    setHalls((prev) => [
      ...prev,
      {
        name: "",
        description: "",
        minCapacity: "",
        maxCapacity: "",
        sqFt: "",
        foodArrangements: "",
        pricingNotes: "",
      },
    ]);
  }

  function removeHall(idx: number) {
    setHalls((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <form action={formAction} className="space-y-6">
      {initial?.id ? (
        <input type="hidden" name="draftVenueId" value={initial.id} />
      ) : null}
      <input type="hidden" name="intent" value={intent} />
      <input
        type="hidden"
        name="hallsJson"
        value={JSON.stringify(halls.filter((h) => h.name.trim()))}
      />

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
              step === s.id
                ? "border-violet-600 bg-violet-600 text-white shadow-sm"
                : step > s.id
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-slate-200 bg-white text-slate-600 hover:border-violet-300"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>

      {/* Step 1: Business & Location */}
      <div className={step === 1 ? "space-y-4" : "hidden"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Venue Name" required>
            <input
              name="name"
              required
              defaultValue={initial?.name ?? ""}
              placeholder="e.g. Parlor Banquet"
              className={inputClass}
            />
          </Field>
          <Field label="Legal Business Name (optional)">
            <input
              name="legalName"
              defaultValue={initial?.legalName ?? ""}
              placeholder="LLC / Inc. name if different"
              className={inputClass}
            />
          </Field>
          <Field label="Street Address">
            <input
              name="address"
              defaultValue={initial?.address ?? ""}
              placeholder="123 Main St"
              className={inputClass}
            />
          </Field>
          <Field label="City" required>
            <input
              name="city"
              required
              defaultValue={initial?.city ?? ""}
              placeholder="e.g. Edison"
              className={inputClass}
            />
          </Field>
          <Field label="State" required>
            <select
              name="state"
              defaultValue={initial?.state ?? ""}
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
              defaultValue={initial?.zipCode ?? ""}
              placeholder="08817"
              className={inputClass}
            />
          </Field>
          <Field label="Contact Person">
            <input
              name="contactPerson"
              defaultValue={initial?.contactPerson ?? ""}
              placeholder="Event Director / Manager"
              className={inputClass}
            />
          </Field>
          <Field label="Inquiry / Booking Email">
            <input
              name="bookingEmail"
              type="email"
              defaultValue={initial?.bookingEmail ?? ""}
              placeholder="events@yourvenue.com"
              className={inputClass}
            />
          </Field>
          <Field label="Contact Phone">
            <input
              name="bookingPhone"
              defaultValue={initial?.bookingPhone ?? ""}
              placeholder="(732) 555-0199"
              className={inputClass}
            />
          </Field>
          <Field label="Website URL">
            <input
              name="website"
              type="url"
              defaultValue={initial?.website ?? ""}
              placeholder="https://yourvenue.com"
              className={inputClass}
            />
          </Field>
          <Field label="Business Hours">
            <input
              name="businessHours"
              defaultValue={initial?.businessHours ?? ""}
              placeholder="Tue–Sun 10am–8pm"
              className={inputClass}
            />
          </Field>
          <Field label="Years in Operation">
            <input
              name="yearsInOperation"
              type="number"
              min={0}
              defaultValue={initial?.yearsInOperation ?? ""}
              placeholder="e.g. 12"
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="About Your Venue">
          <textarea
            name="description"
            rows={4}
            defaultValue={initial?.description ?? ""}
            placeholder="Describe your venue, ambiance, parking, catering flexibility, and what makes events special here..."
            className={inputClass}
          />
        </Field>
      </div>

      {/* Step 2: Categories, Capacities & Amenities */}
      <div className={step === 2 ? "space-y-5" : "hidden"}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Indoor / Outdoor">
            <select
              name="indoorOutdoor"
              defaultValue={initial?.indoorOutdoor ?? "INDOOR"}
              className={inputClass}
            >
              <option value="INDOOR">Indoor</option>
              <option value="OUTDOOR">Outdoor</option>
              <option value="BOTH">Indoor &amp; Outdoor</option>
            </select>
          </Field>
          <Field label="Max Guest Capacity">
            <input
              name="maxCapacity"
              type="number"
              min={1}
              defaultValue={initial?.maxCapacity ?? ""}
              placeholder="e.g. 600"
              className={inputClass}
            />
          </Field>
          <Field label="Total Area (Sq Ft)">
            <input
              name="totalSqFt"
              type="number"
              min={1}
              defaultValue={initial?.totalSqFt ?? ""}
              placeholder="e.g. 15000"
              className={inputClass}
            />
          </Field>
          <Field label="Seated Capacity">
            <input
              name="seatedCapacity"
              type="number"
              min={1}
              defaultValue={initial?.seatedCapacity ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Theater Capacity">
            <input
              name="theaterCapacity"
              type="number"
              min={1}
              defaultValue={initial?.theaterCapacity ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Standing / Reception Capacity">
            <input
              name="standingCapacity"
              type="number"
              min={1}
              defaultValue={initial?.standingCapacity ?? ""}
              className={inputClass}
            />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            Venue Categories
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {VENUE_CATEGORIES.map((c) => (
              <label
                key={c.slug}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <input
                  type="checkbox"
                  name="categories"
                  value={c.slug}
                  defaultChecked={initial?.categories?.includes(c.slug)}
                />
                <span>
                  {c.emoji} {c.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            Event Types Supported
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {VENUE_EVENT_TYPES.map((ev) => (
              <label
                key={ev}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <input
                  type="checkbox"
                  name="eventTypes"
                  value={ev}
                  defaultChecked={initial?.eventTypes?.includes(ev)}
                />
                <span>{ev}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            Facilities &amp; Amenities
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {VENUE_FACILITIES.map((fac) => (
              <label
                key={fac}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <input
                  type="checkbox"
                  name="facilities"
                  value={fac}
                  defaultChecked={initial?.facilities?.includes(fac)}
                />
                <span>{fac}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            Catering &amp; Cuisine Options
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {VENUE_CATERING_OPTIONS.map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <input
                  type="checkbox"
                  name="cateringOptions"
                  value={opt}
                  defaultChecked={initial?.cateringOptions?.includes(opt)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Step 3: Multi-Hall Setup */}
      <div className={step === 3 ? "space-y-4" : "hidden"}>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
          <strong>Multiple halls under one listing:</strong> Add each ballroom,
          banquet hall, or garden space here instead of creating duplicate
          venue listings.
        </div>

        {halls.map((h, idx) => (
          <div
            key={idx}
            className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-black text-slate-900">
                Hall / Space #{idx + 1}
              </p>
              {halls.length > 1 ? (
                <button
                  type="button"
                  onClick={() => removeHall(idx)}
                  className="text-xs font-bold text-rose-600 hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <Field label="Hall Name">
                  <input
                    value={h.name}
                    onChange={(e) => updateHall(idx, "name", e.target.value)}
                    placeholder="e.g. Grand Sapphire Ballroom"
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label="Min Guests">
                <input
                  type="number"
                  min={0}
                  value={h.minCapacity}
                  onChange={(e) =>
                    updateHall(idx, "minCapacity", e.target.value)
                  }
                  placeholder="50"
                  className={inputClass}
                />
              </Field>
              <Field label="Max Guests">
                <input
                  type="number"
                  min={0}
                  value={h.maxCapacity}
                  onChange={(e) =>
                    updateHall(idx, "maxCapacity", e.target.value)
                  }
                  placeholder="400"
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Sq Ft">
                <input
                  type="number"
                  min={0}
                  value={h.sqFt}
                  onChange={(e) => updateHall(idx, "sqFt", e.target.value)}
                  placeholder="5000"
                  className={inputClass}
                />
              </Field>
              <Field label="Catering / Food Notes">
                <input
                  value={h.foodArrangements}
                  onChange={(e) =>
                    updateHall(idx, "foodArrangements", e.target.value)
                  }
                  placeholder="In-house & outside catering"
                  className={inputClass}
                />
              </Field>
              <Field label="Pricing Notes (optional)">
                <input
                  value={h.pricingNotes}
                  onChange={(e) =>
                    updateHall(idx, "pricingNotes", e.target.value)
                  }
                  placeholder="Custom packages by guest count"
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Hall Description">
              <textarea
                rows={2}
                value={h.description}
                onChange={(e) => updateHall(idx, "description", e.target.value)}
                placeholder="Stage, dance floor, bridal suite, ceiling height, lighting..."
                className={inputClass}
              />
            </Field>
          </div>
        ))}

        <button
          type="button"
          onClick={addHall}
          className="rounded-xl border border-violet-300 bg-violet-50 px-4 py-2 text-xs font-bold text-violet-800 hover:bg-violet-100"
        >
          + Add Another Hall / Space
        </button>
      </div>

      {/* Step 4: Media, Floor Plans & Authorization */}
      <div className={step === 4 ? "space-y-4" : "hidden"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cover Photo URL (https://)">
            <input
              name="coverPhotoUrl"
              type="url"
              defaultValue={initial?.coverPhotoUrl ?? ""}
              placeholder="https://..."
              className={inputClass}
            />
          </Field>
          <Field label="360° Virtual Tour URL (optional)">
            <input
              name="virtualTourUrl"
              type="url"
              defaultValue={initial?.virtualTourUrl ?? ""}
              placeholder="https://..."
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Photo Gallery URLs (one https:// URL per line)">
          <textarea
            name="galleryUrls"
            rows={3}
            defaultValue={(initial?.galleryUrls ?? []).join("\n")}
            placeholder={"https://yourvenue.com/ballroom-1.jpg\nhttps://yourvenue.com/stage.jpg"}
            className={inputClass}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Video URLs (one per line)">
            <textarea
              name="videoUrls"
              rows={2}
              defaultValue={(initial?.videoUrls ?? []).join("\n")}
              placeholder="https://youtube.com/..."
              className={inputClass}
            />
          </Field>
          <Field label="Floor Plan URLs (PDF/image, one per line)">
            <textarea
              name="floorPlanUrls"
              rows={2}
              defaultValue={(initial?.floorPlanUrls ?? []).join("\n")}
              placeholder="https://..."
              className={inputClass}
            />
          </Field>
          <Field label="Brochure URLs (PDF, one per line)">
            <textarea
              name="brochureUrls"
              rows={2}
              defaultValue={(initial?.brochureUrls ?? []).join("\n")}
              placeholder="https://..."
              className={inputClass}
            />
          </Field>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <input
            type="checkbox"
            name="mediaAuthorized"
            defaultChecked={Boolean(initial?.mediaAuthorized)}
            className="mt-0.5"
          />
          <span>
            <strong>Media Rights Confirmation:</strong> I confirm that I own or
            am authorized to publish all venue photos, videos, floor plans, and
            brochures submitted here on GoDesi.com.
          </span>
        </label>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
          <strong>Direct Leads — Zero Booking Commission:</strong> GoDesi is a
          marketing and lead-generation platform, not a booking agent. Your
          venue handles all pricing, availability, contracts, and deposits
          directly with customers.
        </div>
      </div>

      {/* Footer Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <div className="flex gap-2">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              ← Previous
            </button>
          ) : null}
          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-700"
            >
              Next Step →
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            onClick={() => setIntent("draft")}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Save as Draft
          </button>
          <button
            type="submit"
            onClick={() => setIntent("submit")}
            className="rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-5 py-2 text-xs font-black text-slate-950 shadow-sm hover:brightness-105"
          >
            Submit Venue for Approval →
          </button>
        </div>
      </div>
    </form>
  );
}
