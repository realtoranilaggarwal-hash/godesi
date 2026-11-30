"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import { createCouponListingAction } from "@/app/actions/couponMarket";
import { emptyState } from "@/lib/actions";
import { COUPON_CATEGORIES, COUPON_FEE_PERCENT, COUPON_HOLD_DAYS } from "@/lib/couponShared";
import { Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";

type Kind = "VOUCHER" | "RESALE" | "GIVEAWAY";

export function CouponListingForm({ businessName }: { businessName: string | null }) {
  const [state, formAction] = useFormState(createCouponListingAction, emptyState);
  const [kind, setKind] = useState<Kind>(businessName ? "VOUCHER" : "RESALE");
  const kinds: { id: Kind; title: string; body: string; disabled?: boolean }[] = [
    {
      id: "VOUCHER",
      title: "🏪 My business's voucher",
      body: businessName
        ? `Sell prepaid vouchers for ${businessName}, e.g. $50 of service for $40. Each buyer gets their own code.`
        : "Make your free business profile first to sell your own vouchers.",
      disabled: !businessName,
    },
    { id: "RESALE", title: "🔁 A coupon or gift card I have", body: "From any store. Sell one you won't use." },
    { id: "GIVEAWAY", title: "🎁 Give a code away free", body: "Share a promo code anyone can use." },
  ];

  return (
    <form action={formAction} className="space-y-4">
      <FormError>{state.error}</FormError>
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-2 sm:grid-cols-3">
        {kinds.map((k) => (
          <button
            key={k.id}
            type="button"
            disabled={k.disabled}
            onClick={() => setKind(k.id)}
            className={`rounded-xl border p-3 text-left text-sm disabled:opacity-50 ${kind === k.id ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600" : "border-slate-300 bg-white hover:bg-slate-50"}`}
          >
            <b className="block">{k.title}</b>
            <span className="text-xs text-slate-600">{k.body}</span>
          </button>
        ))}
      </div>

      <Field label="Headline" required hint={kind === "VOUCHER" ? "e.g. $50 dinner voucher for $40" : "e.g. $25 off $100 at Patel Brothers"}>
        <input name="title" required maxLength={90} className={inputClass} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        {kind !== "VOUCHER" ? (
          <Field label="Store or brand" required hint="Where the coupon is used">
            <input name="brand" required maxLength={60} placeholder="Best Buy" className={inputClass} />
          </Field>
        ) : null}
        <Field label="Category" required>
          <select name="category" required defaultValue="" className={inputClass}>
            <option value="" disabled>Pick one</option>
            {COUPON_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.icon} {c.label}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Details and conditions" hint="Minimum spend, locations, one per customer, blackout dates…">
        <textarea name="details" rows={3} maxLength={800} className={inputClass} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Worth ($)" hint="Its face value, optional">
          <input name="faceValue" inputMode="decimal" placeholder="50" className={inputClass} />
        </Field>
        {kind !== "GIVEAWAY" ? (
          <Field label="Your price ($)" required hint={`GoDesi keeps ${COUPON_FEE_PERCENT}%`}>
            <input name="price" required inputMode="decimal" placeholder="40" className={inputClass} />
          </Field>
        ) : null}
        {kind !== "RESALE" ? (
          <Field label="How many" hint="Stops selling at this number">
            <input name="quantity" type="number" min={1} max={500} defaultValue={kind === "VOUCHER" ? 20 : 100} className={inputClass} />
          </Field>
        ) : null}
      </div>
      {kind !== "VOUCHER" ? (
        <Field label="Coupon code or gift-card number" required hint={kind === "RESALE" ? "Hidden until someone pays, then shown only to the buyer" : "Shown to members who tap Get code"}>
          <input name="code" required maxLength={60} className={inputClass} />
        </Field>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Last day" hint="Optional">
          <input name="expiresAt" type="date" className={inputClass} />
        </Field>
        <Field label="Website link" hint={kind === "VOUCHER" ? "Blank uses your business website" : "Where to use it"}>
          <input name="linkUrl" type="url" placeholder="https://" className={inputClass} />
        </Field>
        <Field label="Picture link" hint="Optional, e.g. a photo of the coupon">
          <input name="imageUrl" type="url" placeholder="https://" className={inputClass} />
        </Field>
      </div>
      {kind === "RESALE" ? (
        <label className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <input type="checkbox" name="ownsIt" required className="mt-1" />
          <span>
            I own this coupon, it hasn&apos;t been used, and its terms let me pass it on. If the
            buyer reports within {COUPON_HOLD_DAYS} days that it doesn&apos;t work and GoDesi confirms it, GoDesi refunds them and I
            don&apos;t get paid. Fake codes get my account removed.
          </span>
        </label>
      ) : null}
      <SubmitButton pendingLabel="Posting...">{kind === "GIVEAWAY" ? "Post free coupon" : "List it for sale"}</SubmitButton>
    </form>
  );
}
