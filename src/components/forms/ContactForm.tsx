"use client";

import { useFormState } from "react-dom";
import { sendContactMessageAction } from "@/app/actions/contact";
import { CONTACT_TOPICS, SUPPORT_WINDOWS } from "@/lib/contact";
import { emptyState } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Field, inputClass } from "@/components/ui";
import { FormError } from "@/components/forms/FormError";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { DIAL_CODE_HINT } from "@/lib/dialCodes";
import { FormSuccess } from "@/components/forms/FormSuccess";

export function ContactForm({ defaultTopic }: { defaultTopic?: string }) {
  const [state, formAction] = useFormState(
    sendContactMessageAction,
    emptyState,
  );

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>

      <div aria-hidden="true" className="absolute left-[-10000px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Your name">
          <input name="name" required maxLength={80} className={inputClass} />
        </Field>
        <Field label="Email" hint="We reply here">
          <input name="email" type="email" required className={inputClass} />
        </Field>
        <Field label="Phone or WhatsApp" hint={`Optional. ${DIAL_CODE_HINT}`}>
          <PhoneInput name="phone" />
        </Field>
        <Field label="What is this about?">
          <select
            name="topic"
            required
            defaultValue={
              CONTACT_TOPICS.find((topic) => topic === defaultTopic) ??
              CONTACT_TOPICS[0]
            }
            className={inputClass}
          >
            {CONTACT_TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Preferred reply or callback window (ET)"
          hint="Support hours: Mon–Sun, 9:00 AM – 8:00 PM ET"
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

      <Field label="Your message">
        <textarea
          name="message"
          required
          rows={6}
          maxLength={2000}
          placeholder="Tell us what you need — e.g. looking for Indian sweet shops that ship nationwide, bulk event catering, or help with a listing."
          className={inputClass}
        />
      </Field>

      <FormSuccess>{state.success}</FormSuccess>
      <SubmitButton pendingLabel="Sending...">Send message</SubmitButton>
    </form>
  );
}
