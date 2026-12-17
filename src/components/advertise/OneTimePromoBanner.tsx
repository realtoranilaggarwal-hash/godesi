"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export const PROMO_LOCK_STORAGE_KEY = "gd_nye100_lock_v2";
export const PROMO_EXPIRED_EVENT = "gd-nye100-expired";
export const PROMO_STEP_MS = 60_000;

const usd = (amount: number) => `$${Math.round(amount).toLocaleString("en-US")}`;

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ClockIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 text-amber-300"
    >
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  );
}

export function resolveEffectiveFirstSeenMs(
  serverFirstSeenAtMs: number,
  serverNowMs: number,
): number {
  const clientNow = Date.now();
  const skewMs = clientNow - serverNowMs;
  let effective = serverFirstSeenAtMs + skewMs;
  try {
    const saved = Number(window.localStorage.getItem(PROMO_LOCK_STORAGE_KEY) || "0");
    if (saved > 0) {
      effective = Math.min(saved, effective);
    }
    window.localStorage.setItem(PROMO_LOCK_STORAGE_KEY, String(effective));
  } catch {
    // Ignore storage errors in private browsing.
  }
  return effective;
}

export function OneTimePromoBanner({
  promoCode,
  firstSeenAtMs,
  serverNowMs,
  promoActive,
  starterBasePromoUsd,
  starterRegularUsd,
  starterRetailUsd,
  premiumBasePromoUsd,
  premiumRegularUsd,
  premiumRetailUsd,
  promoLimit,
}: {
  promoCode: string;
  firstSeenAtMs: number;
  serverNowMs: number;
  promoActive: boolean;
  starterBasePromoUsd: number;
  starterRegularUsd: number;
  starterRetailUsd: number;
  premiumBasePromoUsd: number;
  premiumRegularUsd: number;
  premiumRetailUsd: number;
  promoLimit: number;
}) {
  const router = useRouter();
  const [anchorMs, setAnchorMs] = useState<number>(() => firstSeenAtMs);
  const [nowMs, setNowMs] = useState<number>(() => serverNowMs);
  const [expired, setExpired] = useState(false);

  const maxMinutes = Math.max(
    starterRegularUsd - starterBasePromoUsd,
    premiumRegularUsd - premiumBasePromoUsd,
  );

  useEffect(() => {
    const effectiveStart = resolveEffectiveFirstSeenMs(firstSeenAtMs, serverNowMs);
    setAnchorMs(effectiveStart);

    const check = () => {
      const current = Date.now();
      setNowMs(current);
      const elapsedMin = Math.floor(Math.max(0, current - effectiveStart) / PROMO_STEP_MS);
      if (elapsedMin >= maxMinutes) {
        setExpired(true);
        window.dispatchEvent(new Event(PROMO_EXPIRED_EVENT));
        if (promoActive) router.refresh();
        return true;
      }
      return false;
    };

    if (check()) return;

    const timer = window.setInterval(() => {
      if (check()) window.clearInterval(timer);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [firstSeenAtMs, serverNowMs, maxMinutes, promoActive, router]);

  if (expired) return null;

  const elapsedMs = Math.max(0, nowMs - anchorMs);
  const elapsedMin = Math.floor(elapsedMs / PROMO_STEP_MS);
  const nextRiseInMs = PROMO_STEP_MS - (elapsedMs % PROMO_STEP_MS);

  const liveStarterUsd = Math.min(starterRegularUsd, starterBasePromoUsd + elapsedMin);
  const livePremiumUsd = Math.min(premiumRegularUsd, premiumBasePromoUsd + elapsedMin);
  const starterDiscountLeft = Math.max(0, starterRegularUsd - liveStarterUsd);
  const premiumDiscountLeft = Math.max(0, premiumRegularUsd - livePremiumUsd);
  const starterFullPriceMs = Math.max(
    0,
    (starterRegularUsd - starterBasePromoUsd) * PROMO_STEP_MS - elapsedMs,
  );

  return (
    <div className="break-inside-avoid rounded-2xl border-2 border-red-500 bg-gradient-to-r from-amber-100 via-yellow-50 to-red-50 px-4 py-3.5 text-sm text-slate-900 shadow-sm print:rounded-xl print:px-3 print:py-2 print:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-md bg-red-700 px-2 py-0.5 text-xs font-black uppercase tracking-wide text-white">
              One-Time Lifetime Deal
            </span>
            <span
              role="timer"
              aria-live="off"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1 font-mono text-sm font-black text-amber-300 shadow-sm ring-1 ring-amber-400/50 print:hidden"
            >
              <ClockIcon />
              <span>Next +$1 in {formatTimer(nextRiseInMs)}</span>
              {starterFullPriceMs > 0 ? (
                <span className="border-l border-slate-700 pl-2 text-xs text-white">
                  {formatTimer(starterFullPriceMs)} to {usd(starterRegularUsd)}
                </span>
              ) : null}
            </span>
          </div>
          <p className="font-bold">
            Code{" "}
            <strong className="rounded bg-white px-1.5 py-0.5 font-mono text-red-700 ring-1 ring-amber-300">
              {promoCode}
            </strong>{" "}
            —{" "}
            {starterDiscountLeft > 0 ? (
              <>
                Starter{" "}
                <strong className="text-red-700">{usd(liveStarterUsd)}</strong>{" "}
                <span className="text-xs font-semibold text-slate-600">
                  (reg. {usd(starterRegularUsd)}, rises $1/min to {usd(starterRegularUsd)})
                </span>
              </>
            ) : (
              <span className="text-slate-700">Starter at regular {usd(starterRegularUsd)}</span>
            )}{" "}
            ·{" "}
            {premiumDiscountLeft > 0 ? (
              <>
                Premium{" "}
                <strong className="text-red-700">{usd(livePremiumUsd)}</strong>{" "}
                <span className="text-xs font-semibold text-slate-600">
                  (reg. {usd(premiumRegularUsd)}, rises $1/min)
                </span>
              </>
            ) : (
              <span className="text-slate-700">Premium at regular {usd(premiumRegularUsd)}</span>
            )}
            .
          </p>
          <p className="text-xs font-semibold text-slate-800">
            <strong>Lifetime Deal Worth:</strong> {usd(starterRetailUsd)}+ value on Starter and{" "}
            {usd(premiumRetailUsd)}+ value on Premium.
          </p>
          <p className="text-xs text-red-900">
            <strong>Locked to your IP address &amp; computer:</strong> price goes up{" "}
            <strong>$1 every minute</strong> until it reaches full price ({usd(starterRegularUsd)}{" "}
            Starter / {usd(premiumRegularUsd)} Premium). Once it reaches full price or you claim it,
            this deal will not show up again on this computer or IP. Limited to the first{" "}
            {promoLimit} partners.
          </p>
        </div>

        <div className="shrink-0 print:hidden">
          {promoActive ? (
            <span className="inline-block rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-black text-white">
              ✓ Code {promoCode} active
            </span>
          ) : (
            <Link
              href={`/advertise/proposal?code=${promoCode}#pay`}
              className="inline-block rounded-xl bg-red-700 px-4 py-2 text-xs font-black text-white hover:bg-red-800"
            >
              Claim {promoCode} now →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
