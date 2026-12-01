"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import { claimHandleAction } from "@/app/actions/profile";
import { emptyState } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";

/** The one-click take (or change) for a member who is already signed in. */
export function ClaimHandleForm({
  handle,
  currentHandle,
}: {
  handle: string;
  currentHandle?: string | null;
}) {
  const [state, formAction] = useFormState(claimHandleAction, emptyState);
  const changing = Boolean(currentHandle && currentHandle !== handle);

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>
      <input type="hidden" name="username" value={handle} />
      {state.success ? (
        <Link
          href={`/${handle}`}
          className="inline-block font-semibold text-indigo-600 hover:underline"
        >
          Open godesi.com/{handle} →
        </Link>
      ) : (
        <SubmitButton pendingLabel={changing ? "Updating…" : "Claiming…"}>
          {changing
            ? `Change to godesi.com/${handle}`
            : `Take godesi.com/${handle}`}
        </SubmitButton>
      )}
    </form>
  );
}
