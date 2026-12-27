"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function PriceIncreaseNotice({
  bumpAtIso,
  fromPrice,
  toPrice,
  bumpDollars,
  initialPastCutoff = false,
  timeZone = "America/New_York",
}: {
  bumpAtIso: string;
  fromPrice: number;
  toPrice: number;
  bumpDollars: number;
  initialPastCutoff?: boolean;
  timeZone?: string;
}) {
  const router = useRouter();
  const bumpAtMs = Date.parse(bumpAtIso);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const refreshedRef = useRef(initialPastCutoff);

  useEffect(() => {
    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      if (current >= bumpAtMs && !refreshedRef.current) {
        refreshedRef.current = true;
        router.refresh();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [bumpAtMs, router]);

  const cutoffLabel = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  }).format(new Date(bumpAtMs));

  const pastCutoff = nowMs === null ? initialPastCutoff : nowMs >= bumpAtMs;
  const remainingMs = nowMs === null ? 0 : Math.max(0, bumpAtMs - nowMs);

  if (pastCutoff) {
    return (
      <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-950">
        <p className="font-bold">
          Price Update: Balcony &amp; Plaza Hall seats are now ${toPrice} all-inclusive.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-xl border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 px-4 py-3 text-sm text-amber-950 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-extrabold text-rose-900">
          ⏰ Price Increase Notice: +${bumpDollars} in{" "}
          <span className="inline-block rounded-md bg-rose-600 px-2 py-0.5 font-mono text-white">
            {nowMs === null ? "under 1 hr" : formatRemaining(remainingMs)}
          </span>
        </p>
        <span className="text-xs font-bold text-amber-900">
          Increases to ${toPrice} at {cutoffLabel}
        </span>
      </div>
      <p className="mt-1 text-xs font-medium text-amber-900">
        Balcony &amp; Plaza Hall seat price increases by ${bumpDollars} (from $
        {fromPrice} to ${toPrice}) at {cutoffLabel} and remains ${toPrice}{" "}
        thereafter. Lock in ${fromPrice} now!
      </p>
    </div>
  );
}
