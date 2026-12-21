"use client";

import { useFormState } from "react-dom";
import { submitGuestLeadAction } from "@/app/actions/contact";
import { SUPPORT_WINDOWS } from "@/lib/contact";
import { emptyState } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Field, inputClass } from "@/components/ui";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { DIAL_CODE_HINT } from "@/lib/dialCodes";

export function GuestLeadForm({
  defaultCategory,
  defaultTitle,
  defaultDescription,
  defaultCity,
  categories,
}: {
  defaultCategory?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultCity?: string;
  categories: string[];
}) {
  const [state, formAction] = useFormState(submitGuestLeadAction, emptyState);

  return (
    <form action={formAction} className="space-y-4">
      <FormError>{state.error}</FormError>

      <div aria-hidden="true" className="absolute left-[-10000px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Field
        label="What do you need?"
        hint="e.g. Indian sweets & farsan with nationwide USA shipping, or bulk catering for 100 guests"
      >
        <input
          name="title"
          required
          maxLength={160}
          defaultValue={defaultTitle ?? ""}
          placeholder="e.g. Order vegetarian Gujarati snacks & mithai shipped to Texas"
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <select
            name="category"
            required
            defaultValue={
              categories.find((c) => c === defaultCategory) ??
              defaultCategory ??
              categories[0] ??
              "Food & Catering"
            }
            className={inputClass}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </Field>
        <Field label="City, state, or shipping region" hint="e.g. Edison NJ or Nationwide USA">
          <input
            name="city"
            required
            maxLength={100}
            defaultValue={defaultCity ?? ""}
            placeholder="e.g. Edison, NJ or Nationwide USA"
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Details & requirements">
        <textarea
          name="description"
          rows={4}
          required
          maxLength={2000}
          defaultValue={defaultDescription ?? ""}
          placeholder="Share dietary needs (100% vegetarian, Jain, Gujarati, Punjabi), quantity, event date, delivery app or shipping preference, or tasting request."
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name">
          <input name="contactName" required maxLength={80} className={inputClass} />
        </Field>
        <Field label="Email" hint="Matching businesses or GoDesi concierge reply here">
          <input name="contactEmail" type="email" required className={inputClass} />
        </Field>
        <Field label="Phone or WhatsApp" hint={`Optional. ${DIAL_CODE_HINT}`}>
          <PhoneInput name="contactPhone" />
        </Field>
        <Field
          label="Preferred callback or reply window (ET)"
          hint="Mon–Sun, 9:00 AM – 8:00 PM ET"
        >
          <select name="preferredTime" defaultValue={SUPPORT_WINDOWS[4]} className={inputClass}>
            {SUPPORT_WINDOWS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <FormSuccess>{state.success}</FormSuccess>
      <SubmitButton pendingLabel="Submitting request...">
        Submit buyer request (no account needed)
      </SubmitButton>
    </form>
  );
}
