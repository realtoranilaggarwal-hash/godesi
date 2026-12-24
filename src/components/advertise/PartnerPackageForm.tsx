"use client";

import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { startPartnerPackageCheckout } from "@/app/actions/partnerPackage";
import { emptyState } from "@/lib/actions";
import {
  PARTNER_FIVE_YEAR_EXTRA_YEARS,
  PARTNER_FIVE_YEAR_TOTAL_YEARS,
  PARTNER_FIVE_YEAR_UPGRADE_USD,
  PARTNER_GODESI_YEARLY_USD,
  PARTNER_LED_SCREEN_ADDON_USD,
  PARTNER_LED_SCREEN_IMAGE,
  partnerNyeMarketingPortionUsd,
} from "@/lib/partnerPackage";
import {
  computeClientPromoPriceUsd,
  PROMO_EXPIRED_EVENT,
  PROMO_STEP_MS,
  PROMO_WINDOW_HOURS,
  resolveEffectiveFirstSeenMs,
} from "@/components/advertise/OneTimePromoBanner";
import { Button, Field, inputClass } from "@/components/ui";
import { FormError } from "@/components/forms/FormError";

export type PartnerTierOption = {
  tier: string;
  label: string;
  priceUsd: number;
  discountedPriceUsd?: number;
};

function PayButton({
  price,
  originalPrice,
  upgrade5Years,
  addLedScreen,
}: {
  price: number;
  originalPrice?: number;
  upgrade5Years: boolean;
  addLedScreen: boolean;
}) {
  const { pending } = useFormStatus();
  const extras = [
    upgrade5Years ? `${PARTNER_FIVE_YEAR_TOTAL_YEARS}-Year Lock` : null,
    addLedScreen ? "LED Screen" : null,
  ].filter(Boolean);
  const suffix = extras.length ? ` (${extras.join(" + ")})` : "";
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
          ${price.toLocaleString("en-US")} &amp; get started{suffix}
        </>
      ) : (
        `💳 Pay $${price.toLocaleString("en-US")} & get started${suffix}`
      )}
    </Button>
  );
}

export function PartnerPackageForm({
  tiers,
  defaultTier,
  defaultCode,
  promoCode,
  validPromoCodes,
  promoFirstSeenAtMs,
  serverNowMs,
  showFiveYearUpgrade = false,
  showLedScreenAddon = false,
  defaultLedScreen = false,
}: {
  tiers: PartnerTierOption[];
  defaultTier?: string;
  defaultCode?: string;
  promoCode?: string;
  validPromoCodes?: readonly string[];
  promoFirstSeenAtMs?: number;
  serverNowMs?: number;
  showFiveYearUpgrade?: boolean;
  showLedScreenAddon?: boolean;
  defaultLedScreen?: boolean;
}) {
  const [state, formAction] = useFormState(startPartnerPackageCheckout, emptyState);
  const [tier, setTier] = useState(
    tiers.some((option) => option.tier === defaultTier) ? defaultTier! : tiers[0].tier,
  );
  const [code, setCode] = useState(defaultCode ?? "");
  const [promoExpired, setPromoExpired] = useState(false);
  const [elapsedHours, setElapsedHours] = useState(() =>
    promoFirstSeenAtMs && serverNowMs
      ? Math.floor(Math.max(0, serverNowMs - promoFirstSeenAtMs) / PROMO_STEP_MS)
      : 0,
  );
  const [upgrade5Years, setUpgrade5Years] = useState(false);
  const [addLedScreen, setAddLedScreen] = useState(defaultLedScreen);

  useEffect(() => {
    setCode(promoCode && !promoExpired ? (defaultCode ?? "") : "");
  }, [defaultCode, promoCode, promoExpired]);

  useEffect(() => {
    if (!promoCode || !promoFirstSeenAtMs || !serverNowMs) return;
    const effectiveStart = resolveEffectiveFirstSeenMs(promoFirstSeenAtMs, serverNowMs);

    const markExpired = () => {
      setPromoExpired(true);
      setCode("");
    };

    const tick = () => {
      const hrs = Math.floor(Math.max(0, Date.now() - effectiveStart) / PROMO_STEP_MS);
      setElapsedHours(hrs);
      if (hrs >= PROMO_WINDOW_HOURS) {
        markExpired();
        return true;
      }
      return false;
    };

    if (tick()) return;

    const onExpired = () => markExpired();
    window.addEventListener(PROMO_EXPIRED_EVENT, onExpired);
    const intervalId = window.setInterval(() => {
      if (tick()) window.clearInterval(intervalId);
    }, 1000);
    return () => {
      window.removeEventListener(PROMO_EXPIRED_EVENT, onExpired);
      window.clearInterval(intervalId);
    };
  }, [promoCode, promoFirstSeenAtMs, serverNowMs]);

  const liveDiscountedFor = (option: PartnerTierOption) => {
    if (option.discountedPriceUsd === undefined) return option.priceUsd;
    return computeClientPromoPriceUsd(option.discountedPriceUsd, option.priceUsd, elapsedHours);
  };

  const acceptedCodes = (
    validPromoCodes && validPromoCodes.length > 0
      ? validPromoCodes
      : promoCode
        ? [promoCode]
        : []
  ).map((c) => c.trim().toUpperCase());

  const supportsPromo = Boolean(
    !promoExpired &&
      acceptedCodes.length > 0 &&
      tiers.some((option) => liveDiscountedFor(option) < option.priceUsd),
  );
  const normalizedInputCode = code.trim().toUpperCase();
  const promoApplied = Boolean(supportsPromo && acceptedCodes.includes(normalizedInputCode));
  const priceFor = (option: PartnerTierOption) => {
    if (!promoApplied) return option.priceUsd;
    const live = liveDiscountedFor(option);
    return live < option.priceUsd ? live : option.priceUsd;
  };
  const selected = tiers.find((option) => option.tier === tier) ?? tiers[0];
  const selectedPrice = priceFor(selected);
  const selectedSavings = selected.priceUsd - selectedPrice;
  const upgradeUsd = showFiveYearUpgrade && upgrade5Years ? PARTNER_FIVE_YEAR_UPGRADE_USD : 0;
  const ledScreenUsd = showLedScreenAddon && addLedScreen ? PARTNER_LED_SCREEN_ADDON_USD : 0;
  const totalPrice = selectedPrice + upgradeUsd + ledScreenUsd;
  const originalTotalPrice =
    promoApplied && selectedSavings > 0
      ? selected.priceUsd + upgradeUsd + ledScreenUsd
      : undefined;
  const nyeMarketingPortion = partnerNyeMarketingPortionUsd(selectedPrice);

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
              promoApplied && selectedSavings > 0
                ? `Code ${normalizedInputCode} applied — you save $${selectedSavings.toLocaleString("en-US")}!`
                : promoApplied
                  ? "This tier has reached regular price — regular price applies here."
                  : code.trim()
                    ? "Code not recognized — regular price applies."
                    : `Optional — enter ${promoCode} (discount drops 1%/hr over 24 hrs).`
            }
          >
            <input
              name={selectedSavings > 0 ? "code" : undefined}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={promoCode}
              autoCapitalize="characters"
              className={inputClass}
            />
          </Field>
        ) : null}
      </div>

      {showFiveYearUpgrade ? (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-emerald-300 bg-emerald-50/70 p-3.5 text-sm">
          <input
            type="checkbox"
            name="upgrade5Years"
            checked={upgrade5Years}
            onChange={(e) => setUpgrade5Years(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-emerald-700"
          />
          <span className="min-w-0 space-y-1">
            <span className="block font-black text-emerald-950">
              Upgrade to {PARTNER_FIVE_YEAR_TOTAL_YEARS} Years of GoDesi.com (+$
              {PARTNER_FIVE_YEAR_UPGRADE_USD.toLocaleString("en-US")} — lock in $
              {PARTNER_GODESI_YEARLY_USD}/year for Years 2–
              {PARTNER_FIVE_YEAR_TOTAL_YEARS})
            </span>
            <span className="block text-xs text-slate-700">
              Your Year 1 price (${selectedPrice.toLocaleString("en-US")}) is{" "}
              <strong>${PARTNER_GODESI_YEARLY_USD} for GoDesi.com</strong> +{" "}
              <strong>
                ${nyeMarketingPortion.toLocaleString("en-US")} for discounted
                NewYearEvesParty.com marketing
              </strong>
              . Check this box to add {PARTNER_FIVE_YEAR_EXTRA_YEARS} more years
              of GoDesi.com at the same low ${PARTNER_GODESI_YEARLY_USD}/year
              rate (+${PARTNER_FIVE_YEAR_UPGRADE_USD.toLocaleString("en-US")}) —{" "}
              <strong>
                $
                {(
                  selectedPrice + PARTNER_FIVE_YEAR_UPGRADE_USD
                ).toLocaleString("en-US")}{" "}
                total for {PARTNER_FIVE_YEAR_TOTAL_YEARS} full years
              </strong>
              .
            </span>
          </span>
        </label>
      ) : null}

      {showLedScreenAddon ? (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-amber-400 bg-amber-50/80 p-3.5 text-sm">
          <input
            type="checkbox"
            name="addLedScreen"
            checked={addLedScreen}
            onChange={(e) => setAddLedScreen(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-amber-700"
          />
          <span className="min-w-0 flex-1 space-y-1">
            <span className="block font-black text-amber-950">
              📺 Add Giant Ballroom LED Screen Display (+$
              {PARTNER_LED_SCREEN_ADDON_USD.toLocaleString("en-US")})
            </span>
            <span className="block text-xs text-slate-700">
              Showcase your business logo &amp; promo slide on the main ballroom
              LED screen in front of 800+ guests (available with both the $500
              Starter and $2,000 Premium packages). Total with LED Screen:{" "}
              <strong>
                $
                {(
                  selectedPrice +
                  upgradeUsd +
                  PARTNER_LED_SCREEN_ADDON_USD
                ).toLocaleString("en-US")}
              </strong>
              .
            </span>
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PARTNER_LED_SCREEN_IMAGE}
            alt="Giant ballroom LED screen display"
            className="hidden h-16 w-24 shrink-0 rounded-lg border border-amber-300 object-cover sm:block"
          />
        </label>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <PayButton
          price={totalPrice}
          originalPrice={originalTotalPrice}
          upgrade5Years={showFiveYearUpgrade && upgrade5Years}
          addLedScreen={showLedScreenAddon && addLedScreen}
        />
        <span className="text-xs text-slate-500">
          Secure card checkout by Stripe. No GoDesi account needed.
        </span>
      </div>
    </form>
  );
}
