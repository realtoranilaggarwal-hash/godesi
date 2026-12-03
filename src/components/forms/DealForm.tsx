"use client";

import { useEffect, useState } from "react";
import { useFormState } from "react-dom";
import { ImageDropzone } from "@/components/ImageDropzone";
import { addDealAction } from "@/app/actions/deals";
import { emptyState } from "@/lib/actions";
import { Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { FormSuccess } from "@/components/forms/FormSuccess";

export function DealForm() {
  const [state, formAction] = useFormState(addDealAction, emptyState);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (state.success) setImageUrl("");
  }, [state]);

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>

      <Field
        label="Offer headline"
        required
        hint="e.g. 15% off catering for GoDesi members"
      >
        <input name="title" required maxLength={90} className={inputClass} />
      </Field>
      <Field
        label="Details and terms"
        hint="Who it's for, minimum order, how to claim"
      >
        <textarea
          name="details"
          rows={3}
          maxLength={600}
          placeholder="Mention GoDesi when you book. Orders over $200, NJ only."
          className={inputClass}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Promo code" hint="Optional">
          <input
            name="code"
            maxLength={24}
            placeholder="GODESI15"
            className={`${inputClass} uppercase`}
          />
        </Field>
        <Field label="Last day" hint="Optional — blank runs until you pause it">
          <input name="expiresAt" type="date" className={inputClass} />
        </Field>
        <Field label="Link to claim it" hint="Optional, e.g. your booking page">
          <input
            name="linkUrl"
            type="url"
            placeholder="https://"
            className={inputClass}
          />
        </Field>
      </div>
      <Field label="Photo" hint="Optional — e.g. the free gift or product">
        <input type="hidden" name="imageUrl" value={imageUrl} />
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="mb-2 max-h-32 rounded-lg" />
        ) : null}
        <ImageDropzone purpose="logo" compact onUploaded={setImageUrl} onBusyChange={setUploading} />
      </Field>
      <SubmitButton pendingLabel="Posting..." disabled={uploading}>
        {uploading ? "Uploading photo..." : "Post deal"}
      </SubmitButton>
    </form>
  );
}
