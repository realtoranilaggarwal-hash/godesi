"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import { deleteBusinessAction } from "@/app/actions/admin";
import { emptyState } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { Field, inputClass } from "@/components/ui";

export function DeleteBusinessForm({
  businessId,
  businessName,
  notifyEmails = [],
}: {
  businessId: string;
  businessName: string;
  notifyEmails?: string[];
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction] = useFormState(deleteBusinessAction, emptyState);

  if (!confirming) {
    return (
      <div className="space-y-2">
        <FormError>{state.error}</FormError>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
        >
          Delete business
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      <input type="hidden" name="id" value={businessId} />
      <p className="text-sm font-medium text-rose-800">
        Permanently delete &ldquo;{businessName}&rdquo; and its reviews, deals,
        and media? This cannot be undone.
      </p>
      <Field
        label="Send confirmation email to (optional)"
        hint={
          notifyEmails.length > 0
            ? `Will also notify ${notifyEmails.join(", ")} automatically.`
            : "No email is saved on this listing — enter one if you want to notify the business."
        }
      >
        <input
          name="notifyEmail"
          type="email"
          className={inputClass}
          placeholder="business@example.com"
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton variant="danger" pendingLabel="Deleting...">
          Yes, permanently delete
        </SubmitButton>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
