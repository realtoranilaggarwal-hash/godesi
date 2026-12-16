"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export const PROMO_LOCK_STORAGE_KEY = "gd_nye100_lock_v1";
export const PROMO_EXPIRED_EVENT = "gd-nye100-expired";

function formatClock(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function OneTimePromoBanner({
  promoCode,
  expiresAtMs,
  promoActive,
  starterPriceUsd,
  starterRegularUsd,
  starterRetailUsd,
  premiumPriceUsd,
  premiumRegularUsd,
  premiumRetailUsd,
  promoLimit,
}: {
  promoCode: string;
  expiresAtMs: number;
  promoActive: boolean;
  starterPriceUsd: number;
  starterRegularUsd: number;
  starterRetailUsd: number;
  premiumPriceUsd: number;
  premiumRegularUsd: number;
  premiumRetailUsd: number;
  promoLimit: number;
}) {
  const router = useRouter();
  const [effectiveExpiry, setEffectiveExpiry] = useState(expiresAtMs);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000)),
  );
  const [vanished, setVanished] = useState(false);

  useEffect(() => {
    let targetExpiry = expiresAtMs;
    try {
      const saved = Number(window.localStorage.getItem(PROMO_LOCK_STORAGE_KEY) || "0");
      if (saved > 0) {
        targetExpiry = Math.min(saved, expiresAtMs);
      }
      window.localStorage.setItem(PROMO_LOCK_STORAGE_KEY, String(targetExpiry));
    } catch {
      // Ignore storage errors in restricted/private browsers; IP lock still enforces server-side.
    }
    setEffectiveExpiry(targetExpiry);

    const expireNow = () => {
      setSecondsLeft(0);
      setVanished(true);
      window.dispatchEvent(new CustomEvent(PROMO_EXPIRED_EVENT));
      if (promoActive) router.refresh();
    };

    const tick = () => {
      const remaining = Math.ceil((targetExpiry - Date.now()) / 1000);
      if (remaining <= 0) {
        expireNow();
        return false;
      }
      setSecondsLeft(remaining);
      return true;
    };

    if (!tick()) return;
    const id = window.setInterval(() => {
      if (!tick()) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
  }, [expiresAtMs, promoActive, router]);

  if (vanished || effectiveExpiry <= 0) return null;

  const starterSavings = starterRegularUsd - starterPriceUsd;
  const premiumSavings = premiumRegularUsd - premiumPriceUsd;

  return (
    <div className="break-inside-avoid rounded-2xl border-2 border-red-500 bg-gradient-to-r from-amber-100 via-yellow-50 to-rose-100 px-4 py-3.5 text-sm text-slate-900 shadow-sm print:rounded-xl print:px-3 print:py-2 print:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-md bg-red-700 px-2 py-0.5 text-xs font-black uppercase tracking-wide text-white">
              One-Time Lifetime Deal
            </span>
            <span className="inline-flex items-center rounded-md bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-black text-amber-300 print:hidden">
              ⏱️ Vanishes in {formatClock(secondsLeft)}
            </span>
            <span className="text-xs font-extrabold text-red-800">
              Worth ${starterRetailUsd.toLocaleString("en-US")} (Starter) / $
              {premiumRetailUsd.toLocaleString("en-US")} (Premium)
            </span>
          </div>
          <p className="font-bold">
            New Year&apos;s Eve special — code{" "}
            <strong className="rounded bg-white px-1.5 py-0.5 font-mono text-red-700 ring-1 ring-amber-300">
              {promoCode}
            </strong>{" "}
            saves ${starterSavings.toLocaleString("en-US")} on Starter ($
            {starterPriceUsd.toLocaleString("en-US")}) and $
            {premiumSavings.toLocaleString("en-US")} on Premium ($
            {premiumPriceUsd.toLocaleString("en-US")}). Limited to the first{" "}
            {promoLimit} partners.
          </p>
          <p className="text-xs font-semibold text-red-900">
            Locked to your IP address and shown one time only — this offer
            vanishes in 1 minute. If you don&apos;t claim it now, this deal will
            not show up again on this computer or IP.
          </p>
        </div>
        {promoActive ? (
          <span className="shrink-0 rounded-full bg-emerald-700 px-3 py-1 text-xs font-black text-white">
            ✓ Code {promoCode} applied
          </span>
        ) : (
          <Link
            href={`/advertise/proposal?code=${promoCode}#pay`}
            className="shrink-0 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-black text-white hover:bg-red-800 print:hidden"
          >
            Claim {promoCode} now →
          </Link>
        )}
      </div>
    </div>
  );
}
