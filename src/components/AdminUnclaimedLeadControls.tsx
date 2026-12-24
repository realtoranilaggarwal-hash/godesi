"use client";

import { useFormState } from "react-dom";
import {
  adminBulkActivateUnclaimedAction,
  adminSendLeadTeaserEmailAction,
} from "@/app/actions/leadUnlock";
import { emptyState } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";

export function BulkActivateUnclaimedButton({
  pendingBusinesses,
  pendingVenues,
}: {
  pendingBusinesses: number;
  pendingVenues: number;
}) {
  const [state, formAction] = useFormState(
    adminBulkActivateUnclaimedAction,
    emptyState,
  );

  return (
    <form action={formAction} className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingLabel="Activating…">
          Activate All Unclaimed Listings ({pendingBusinesses} businesses ·{" "}
          {pendingVenues} venues)
        </SubmitButton>
      </div>
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>
    </form>
  );
}

export function SendTeaserEmailForm({
  kind,
  id,
  defaultEmail,
}: {
  kind: "venue" | "business";
  id: string;
  defaultEmail?: string | null;
}) {
  const [state, formAction] = useFormState(
    adminSendLeadTeaserEmailAction,
    emptyState,
  );

  return (
    <form action={formAction} className="space-y-1.5">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          name="toEmail"
          type="email"
          required
          defaultValue={defaultEmail ?? ""}
          placeholder="business@email.com"
          className="w-48 rounded-lg border border-slate-300 px-2 py-1 text-xs"
        />
        <SubmitButton
          className="!px-2.5 !py-1 !text-xs"
          pendingLabel="Sending…"
        >
          Email Teaser
        </SubmitButton>
      </div>
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>
    </form>
  );
}
