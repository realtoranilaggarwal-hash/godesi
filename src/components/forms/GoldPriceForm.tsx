"use client";

import { useFormState } from "react-dom";
import { setGoldPriceAction } from "@/app/actions/deals";
import { emptyState } from "@/lib/actions";
import { Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";

/** Jewelers type today's 1 oz gold bar price; it shows as a gold bar on their deals. */
export function GoldPriceForm({
  businessId,
  current,
}: {
  /** Admins updating someone else's card; owners leave it out. */
  businessId?: string;
  current?: string;
}) {
  const [state, formAction] = useFormState(setGoldPriceAction, emptyState);

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>
      {businessId ? <input type="hidden" name="businessId" value={businessId} /> : null}
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Today's price for a 1 oz gold bar (USD)" hint="Type it every morning, e.g. 4920.19">
          <input
            name="price"
            required
            inputMode="decimal"
            placeholder={current ?? "4920.19"}
            className={`${inputClass} max-w-[12rem]`}
          />
        </Field>
        <SubmitButton pendingLabel="Saving...">Update gold price</SubmitButton>
      </div>
      <label className="flex items-center gap-2 text-xs text-slate-600">
        <input type="checkbox" name="off" value="1" /> Stop showing the gold price
      </label>
    </form>
  );
}
