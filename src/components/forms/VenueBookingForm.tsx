"use client";

import { useFormState } from "react-dom";
import { submitVenueBookingAction } from "@/app/actions/venueBookings";
import { emptyState } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Field, inputClass } from "@/components/ui";
import { FormError } from "@/components/forms/FormError";

const EVENT_TYPES = [
  "Wedding / Reception",
  "Sangeet / Mehendi / Engagement",
  "Birthday / Anniversary",
  "Concert / Cultural Show",
  "Puja / Religious Gathering",
  "Corporate / Conference",
  "Community / Fundraiser",
  "Other",
];

export function VenueBookingForm({
  venueId,
  venueName,
  halls,
  defaultHall,
  bookingPhone,
}: {
  venueId: string;
  venueName: string;
  halls: string[];
  defaultHall?: string;
  bookingPhone?: string | null;
}) {
  const [state, formAction] = useFormState(
    submitVenueBookingAction,
    emptyState,
  );

  if (state.success) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <p className="font-bold">✓ {state.success}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="venueId" value={venueId} />
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />
      <FormError>{state.error}</FormError>

      <div className="grid gap-3 sm:grid-cols-2">
        {halls.length ? (
          <Field label="Which hall?">
            <select
              name="hall"
              defaultValue={defaultHall ?? ""}
              className={inputClass}
            >
              <option value="">Any available hall / whole venue</option>
              {halls.map((hall) => (
                <option key={hall} value={hall}>
                  {hall}
                </option>
              ))}
            </select>
          </Field>
        ) : defaultHall ? (
          <input type="hidden" name="hall" value={defaultHall} />
        ) : null}

        <Field label="Preferred date" required>
          <input name="eventDate" type="date" required className={inputClass} />
        </Field>

        <Field label="Event type">
          <select name="eventType" defaultValue="" className={inputClass}>
            <option value="">Choose event type…</option>
            {EVENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Estimated guests">
          <input
            name="guestCount"
            type="number"
            min={1}
            max={50000}
            placeholder="e.g. 250"
            className={inputClass}
          />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Your name" required>
          <input
            name="name"
            required
            maxLength={120}
            placeholder="Full name"
            className={inputClass}
          />
        </Field>
        <Field label="Email" required>
          <input
            name="email"
            type="email"
            required
            maxLength={160}
            placeholder="you@example.com"
            className={inputClass}
          />
        </Field>
        <Field label="Phone / WhatsApp" required>
          <input
            name="phone"
            type="tel"
            required
            maxLength={40}
            placeholder="(732) 555-0123"
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Notes (catering, timing, setup)">
        <textarea
          name="notes"
          rows={3}
          maxLength={1500}
          placeholder={`Tell ${venueName} about your event timing, catering or decor needs…`}
          className={inputClass}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingLabel="Sending inquiry...">
          Request to book {defaultHall ? defaultHall : "this venue"}
        </SubmitButton>
        {bookingPhone ? (
          <a
            href={`tel:${bookingPhone.replace(/[^\d+]/g, "")}`}
            className="text-xs font-semibold text-violet-700 hover:underline"
          >
            Or call {bookingPhone}
          </a>
        ) : null}
      </div>
    </form>
  );
}
