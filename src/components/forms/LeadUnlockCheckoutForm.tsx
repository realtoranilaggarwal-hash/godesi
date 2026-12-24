"use client";

import { useFormState } from "react-dom";
import { startLeadUnlockCheckoutAction } from "@/app/actions/leadUnlock";
import { emptyState } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Field, inputClass } from "@/components/ui";
import { FormError } from "@/components/forms/FormError";

export function LeadUnlockCheckoutForm({
  token,
  priceUsd,
}: {
  token: string;
  priceUsd: number;
}) {
  const [state, formAction] = useFormState(
    startLeadUnlockCheckoutAction,
    emptyState,
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <FormError>{state.error}</FormError>

      <Field label="Your name">
        <input
          name="buyerName"
          required
          maxLength={100}
          placeholder="Owner or manager name"
          className={inputClass}
        />
      </Field>
      <Field label="Email (we'll also email the full lead here)">
        <input
          name="buyerEmail"
          type="email"
          required
          maxLength={160}
          placeholder="you@yourbusiness.com"
          className={inputClass}
        />
      </Field>

      <SubmitButton className="w-full" pendingLabel="Opening Stripe Checkout…">
        Unlock Full Lead Now — ${priceUsd}
      </SubmitButton>
      <p className="text-center text-[11px] text-slate-500">
        One-time payment via Stripe. Instant reveal of customer name, phone &amp; email.
      </p>
    </form>
  );
}
