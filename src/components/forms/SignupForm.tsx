"use client";

import { useFormState } from "react-dom";
import { signupAction } from "@/app/actions/auth";
import { emptyState } from "@/lib/actions";
import { Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { CaptchaField } from "@/components/forms/CaptchaField";
import { RECAPTCHA_SITE_KEY } from "@/lib/recaptcha";
import { FormError } from "@/components/forms/FormError";

export function SignupForm({
  defaultRole = "BUSINESS",
  next,
  handle,
  defaultCode,
}: {
  defaultRole?: string;
  next?: string;
  /** Prefills "Referred by" from a godesi.com/ref/<name> link. */
  defaultCode?: string;
  /** A name claimed on the homepage; saved as the member's godesi.com/<name>. */
  handle?: string;
}) {
  const [state, formAction] = useFormState(signupAction, emptyState);

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {handle ? (
        <input type="hidden" name="username" value={handle} />
      ) : null}

      {/* Bots fill every field they find; people never see this one. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <Field label="I am a">
        <select name="role" defaultValue={defaultRole} className={inputClass}>
          <option value="BUSINESS">
            Business owner — shop, restaurant or company
          </option>
          <option value="PROFESSIONAL">
            Professional / freelancer — I work for clients, no shop
          </option>
          <option value="CLIENT">Client — I want to post requirements</option>
        </select>
      </Field>
      <Field label="Name">
        <input name="name" required className={inputClass} />
      </Field>
      <Field label="Email">
        <input name="email" type="email" required className={inputClass} />
      </Field>
      <Field label="Password" hint="At least 8 characters">
        <input name="password" type="password" required minLength={8} className={inputClass} />
      </Field>

      <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
        <div>
          <p className="text-sm font-bold text-indigo-950">
            ✨ Tell the GoDesi community about you (optional)
          </p>
          <p className="text-xs text-indigo-800">
            Shown right on your profile so it stands out from day one — we also
            add fun facts about your city &amp; birthplace automatically.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Current city &amp; state" hint="e.g. Edison, NJ">
            <input
              name="location"
              maxLength={120}
              placeholder="Edison, NJ"
              className={inputClass}
            />
          </Field>
          <Field label="Where were you born?" hint="City or state — e.g. Punjab, Gujarat, Mumbai">
            <input
              name="bornIn"
              maxLength={120}
              placeholder="e.g. Gujarat, India"
              className={inputClass}
            />
          </Field>
        </div>
        <Field
          label="What are you looking for on GoDesi?"
          hint="Clients, business partners, community friends, job leads, events…"
        >
          <input
            name="lookingFor"
            maxLength={500}
            placeholder="e.g. Connecting with NJ Desi business owners & families"
            className={inputClass}
          />
        </Field>
        <Field
          label="What do you want members to know about you?"
          hint="A short intro for your profile page"
        >
          <textarea
            name="bio"
            rows={2}
            maxLength={500}
            placeholder="e.g. Real estate broker, foodie, love hosting community events"
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        label="Referred by or promo code (optional)"
        hint="A friend's GoDesi username, or a code from a GoDesi video for bonus GoDesi Coins"
      >
        <input
          name="refCode"
          defaultValue={defaultCode}
          maxLength={40}
          autoCapitalize="characters"
          placeholder="e.g. priya-sharma or a video code"
          className={inputClass}
        />
      </Field>
      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
        <input
          type="checkbox"
          name="morningEmail"
          defaultChecked
          className="mt-0.5 h-4 w-4 accent-amber-600"
        />
        <span>
          <span className="font-bold text-amber-900">
            ☀️ Email me my daily horoscope &amp; panchang
          </span>
          <span className="block text-amber-800">
            Free, every morning — today&apos;s rashi, tithi, Rahu Kaal, the deal
            of the day and events. Stop it any time.
          </span>
        </span>
      </label>
      <CaptchaField siteKey={RECAPTCHA_SITE_KEY} />
      <SubmitButton
        pendingLabel="Creating account..."
        className="w-full bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 py-3.5 text-lg font-black tracking-wide text-white shadow-lg shadow-rose-200 transition hover:from-amber-400 hover:via-rose-400 hover:to-indigo-500 hover:shadow-xl hover:shadow-rose-300"
      >
        🎉 Create free account
      </SubmitButton>
    </form>
  );
}
