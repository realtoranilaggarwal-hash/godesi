"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { startPartnerPackageCheckout } from "@/app/actions/partnerPackage";
import { emptyState } from "@/lib/actions";
import { Button, Field, inputClass } from "@/components/ui";
import { FormError } from "@/components/forms/FormError";

export type PartnerTierOption = {
  tier: string;
  label: string;
  priceUsd: number;
  discountedPriceUsd?: number;
};

function PayButton({ price, originalPrice }: { price: number; originalPrice?: number }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full py-3 text-base sm:w-auto">
      {pending ? (
        "Opening secure checkout…"
      ) : originalPrice && originalPrice > price ? (
        <>
          💳 Pay{" "}
          <span className="mx-1 font-semibold opacity-75 line-through">
            ${originalPrice.toLocaleString("en-US")}
          </span>
          ${price.toLocaleString("en-US")} &amp; get started
        </>
      ) : (
        `💳 Pay $${price.toLocaleString("en-US")} & get started`
      )}
    </Button>
  );
}

export function PartnerPackageForm({
  tiers,
  defaultTier,
  defaultCode,
  promoCode,
}: {
  tiers: PartnerTierOption[];
  defaultTier?: string;
  defaultCode?: string;
  promoCode?: string;
}) {
  const [state, formAction] = useFormState(startPartnerPackageCheckout, emptyState);
  const [tier, setTier] = useState(
    tiers.some((option) => option.tier === defaultTier) ? defaultTier! : tiers[0].tier,
  );
  const [code, setCode] = useState(defaultCode ?? "");
  const supportsPromo = Boolean(promoCode && tiers.some((option) => option.discountedPriceUsd !== undefined));
  const promoApplied = Boolean(
    supportsPromo && code.trim().toUpperCase() === promoCode!.toUpperCase(),
  );
  const priceFor = (option: PartnerTierOption) =>
    promoApplied &&
    option.discountedPriceUsd !== undefined &&
    option.discountedPriceUsd < option.priceUsd
      ? option.discountedPriceUsd
      : option.priceUsd;
  const selected = tiers.find((option) => option.tier === tier) ?? tiers[0];
  const selectedPrice = priceFor(selected);
  const selectedSavings = selected.priceUsd - selectedPrice;

  return (
    <form action={formAction} className="space-y-3">
      <FormError>{state.error}</FormError>
      {tiers.length === 1 ? (
        <input type="hidden" name="tier" value={selected.tier} />
      ) : (
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-bold text-slate-800">Choose your package</legend>
          {tiers.map((option) => {
            const activePrice = priceFor(option);
            const hasDiscount = activePrice < option.priceUsd;
            return (
              <label
                key={option.tier}
                className={`flex min-w-0 cursor-pointer items-start gap-2 rounded-xl border-2 p-3 text-sm ${
                  option.tier === tier ? "border-amber-500 bg-amber-50" : "border-slate-200 bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="tier"
                  value={option.tier}
                  checked={option.tier === tier}
                  onChange={() => setTier(option.tier)}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <span className="min-w-0 break-words">
                  <span className="block font-black text-slate-900">
                    {hasDiscount ? (
                      <>
                        <span className="mr-1.5 font-semibold text-slate-400 line-through">
                          ${option.priceUsd.toLocaleString("en-US")}
                        </span>
                        <span className="text-emerald-700">
                          ${activePrice.toLocaleString("en-US")}
                        </span>
                      </>
                    ) : (
                      `$${activePrice.toLocaleString("en-US")}`
                    )}
                  </span>
                  {option.label}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Business name" required>
          <input name="business" required className={inputClass} />
        </Field>
        <Field label="Your name" required>
          <input name="name" required className={inputClass} />
        </Field>
        <Field label="Email" required>
          <input name="email" type="email" required className={inputClass} />
        </Field>
        <Field label="Phone" required>
          <input name="phone" type="tel" required className={inputClass} />
        </Field>
        <Field label="Current website or Facebook/Google page" hint="Optional — helps us build your new site.">
          <input name="website" inputMode="url" className={inputClass} />
        </Field>
        {supportsPromo ? (
          <Field
            label="Promo code"
            hint={
              promoApplied
                ? `Code ${promoCode} applied — you save $${selectedSavings.toLocaleString("en-US")}!`
                : code.trim()
                  ? "Code not recognized — regular price applies."
                  : `Optional — enter ${promoCode} for the New Year's Eve partner discount.`
            }
          >
            <input
              name="code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder={promoCode}
              autoCapitalize="characters"
              className={`${inputClass} uppercase`}
            />
          </Field>
        ) : null}
      </div>
      <PayButton
        price={selectedPrice}
        originalPrice={selectedPrice < selected.priceUsd ? selected.priceUsd : undefined}
      />
      <p className="text-xs text-slate-500">Secure card payment by Stripe. No GoDesi account needed.</p>
    </form>
  );
}
