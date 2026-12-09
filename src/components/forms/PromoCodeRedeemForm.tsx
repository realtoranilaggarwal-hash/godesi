"use client";

import { useFormState } from "react-dom";
import { redeemPromoCodeAction } from "@/app/actions/rewards";
import { emptyState } from "@/lib/actions";
import { inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";

/** Members who joined without a code can still enter one later. */
export function PromoCodeRedeemForm() {
  const [state, formAction] = useFormState(redeemPromoCodeAction, emptyState);
  return (
    <form action={formAction} className="space-y-2">
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>
      <div className="flex flex-wrap gap-2">
        <input
          name="code"
          required
          maxLength={40}
          placeholder="Video code"
          className={`${inputClass} max-w-xs uppercase`}
        />
        <SubmitButton pendingLabel="Checking…">Get my coins</SubmitButton>
      </div>
    </form>
  );
}
