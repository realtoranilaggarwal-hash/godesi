"use client";

import { useFormState } from "react-dom";
import { redeemVoucherAction } from "@/app/actions/couponMarket";
import { emptyState } from "@/lib/actions";
import { inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";

export function RedeemVoucherForm() {
  const [state, formAction] = useFormState(redeemVoucherAction, emptyState);
  return (
    <form action={formAction} className="space-y-2">
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>
      <div className="flex flex-wrap gap-2">
        <input name="code" required placeholder="GD-XXXX-XXXX" className={`${inputClass} max-w-xs uppercase`} />
        <SubmitButton pendingLabel="Checking...">Mark used</SubmitButton>
      </div>
    </form>
  );
}
