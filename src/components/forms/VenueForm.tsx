"use client";

import { useFormState } from "react-dom";
import { createVenueAction } from "@/app/actions/venues";
import { emptyState } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Field, inputClass } from "@/components/ui";
import { FormError } from "@/components/forms/FormError";

export function VenueForm({
  defaultName,
  defaultCity,
  defaultCountry,
}: {
  defaultName?: string;
  defaultCity?: string;
  defaultCountry?: string;
}) {
  const [state, formAction] = useFormState(createVenueAction, emptyState);

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>

      <Field label="Venue name" required>
        <input
          name="name"
          required
          minLength={3}
          maxLength={120}
          defaultValue={defaultName}
          placeholder="e.g. Royal Albert Palace"
          className={inputClass}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="City" required>
          <input
            name="city"
            required
            minLength={2}
            maxLength={80}
            defaultValue={defaultCity}
            placeholder="Fords"
            className={inputClass}
          />
        </Field>
        <Field label="State">
          <input
            name="state"
            maxLength={60}
            placeholder="NJ"
            className={inputClass}
          />
        </Field>
        <Field label="Country">
          <input
            name="country"
            maxLength={60}
            defaultValue={defaultCountry}
            className={inputClass}
          />
        </Field>
      </div>
      <Field label="Street address">
        <input
          name="address"
          maxLength={300}
          placeholder="1050 King Georges Post Rd"
          className={inputClass}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Venue website">
          <input
            name="website"
            type="url"
            placeholder="https://"
            className={inputClass}
          />
        </Field>
        <Field label="Google Maps link">
          <input
            name="mapsUrl"
            type="url"
            placeholder="https://maps.app.goo.gl/…"
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        label="Halls / rooms"
        hint="Optional — one hall per line. Each hall gets its own page and shows up as an option when posting events or booking."
      >
        <textarea
          name="halls"
          rows={4}
          placeholder={"Grand Ballroom\nCrystal Hall\nMaharaja Room"}
          className={inputClass}
        />
      </Field>

      <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/50 p-3">
        <label className="flex items-start gap-2 text-sm font-semibold text-slate-900">
          <input
            type="checkbox"
            name="bookable"
            value="1"
            defaultChecked
            className="mt-0.5 h-4 w-4"
          />
          <span>
            Allow people to request bookings for this venue &amp; its halls
          </span>
        </label>
        <p className="text-xs text-slate-600">
          Visitors can submit event date, guest count and contact info to book a
          hall. Venue owners can claim this page to receive inquiries directly.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Booking email (optional)">
            <input
              name="bookingEmail"
              type="email"
              maxLength={160}
              placeholder="bookings@venue.com"
              className={inputClass}
            />
          </Field>
          <Field label="Booking phone / WhatsApp (optional)">
            <input
              name="bookingPhone"
              type="tel"
              maxLength={40}
              placeholder="(732) 555-0123"
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      <SubmitButton pendingLabel="Saving...">Create venue page</SubmitButton>
    </form>
  );
}
