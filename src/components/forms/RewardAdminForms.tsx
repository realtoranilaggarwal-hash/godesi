"use client";

import { useFormState } from "react-dom";
import {
  adjustUserPointsAction,
  createPromoCodeAction,
  setRewardPointsAction,
} from "@/app/actions/adminRewards";
import { emptyState } from "@/lib/actions";
import { REASON_LABELS } from "@/lib/rewards";
import { Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";

/** Admin editor for the published point values. */
export function RewardPointsForm({ values }: { values: Record<string, number> }) {
  const [state, formAction] = useFormState(setRewardPointsAction, emptyState);

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>

      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(values).map(([reason, points]) => (
          <Field key={reason} label={REASON_LABELS[reason as keyof typeof REASON_LABELS]}>
            <input
              name={reason}
              type="number"
              min={0}
              defaultValue={points}
              className={inputClass}
            />
          </Field>
        ))}
      </div>

      <SubmitButton pendingLabel="Saving…">Save coin values</SubmitButton>
    </form>
  );
}

/** Manual credit or debit for a single member. */
export function PointsAdjustForm() {
  const [state, formAction] = useFormState(adjustUserPointsAction, emptyState);

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Member email">
          <input name="email" type="email" required className={inputClass} />
        </Field>
        <Field label="GoDesi Coins" hint="Negative to deduct">
          <input name="points" type="number" required className={inputClass} />
        </Field>
        <Field label="Reason">
          <input name="note" required className={inputClass} />
        </Field>
      </div>

      <SubmitButton pendingLabel="Applying…">Adjust coins</SubmitButton>
    </form>
  );
}

/** Admin: a new promo code, e.g. one read out in a GoDesi video. */
export function PromoCodeForm() {
  const [state, formAction] = useFormState(createPromoCodeAction, emptyState);

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Code">
          <input
            name="code"
            required
            placeholder="VIDEO200"
            className={`${inputClass} uppercase`}
          />
        </Field>
        <Field label="GoDesi Coins">
          <input
            name="points"
            type="number"
            min={1}
            defaultValue={200}
            required
            className={inputClass}
          />
        </Field>
        <Field label="Use limit" hint="Empty for no limit">
          <input name="maxUses" type="number" min={1} className={inputClass} />
        </Field>
        <Field label="Expires" hint="Empty for never">
          <input name="expiresAt" type="date" className={inputClass} />
        </Field>
        <Field label="Note">
          <input name="note" placeholder="Instagram reel, Dec" className={inputClass} />
        </Field>
      </div>

      <SubmitButton pendingLabel="Creating…">Create code</SubmitButton>
    </form>
  );
}
