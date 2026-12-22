"use client";

import { useState } from "react";
import { submitFarmaishRequestAction } from "@/app/actions/farmaish";

const QUICK_TIP_AMOUNTS_USD = [5, 10, 20, 50] as const;

export function FarmaishRequestForm({
  boardId,
  minTipUsd,
  stripeReady,
}: {
  boardId: string;
  minTipUsd: number;
  stripeReady: boolean;
}) {
  const [tipUsd, setTipUsd] = useState<string>(
    minTipUsd > 0 ? String(minTipUsd) : "",
  );

  const numericTip = Math.max(0, Math.round(Number(tipUsd || 0) || 0));

  return (
    <form action={submitFarmaishRequestAction} className="space-y-3">
      <input type="hidden" name="boardId" value={boardId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="farmaish-song"
            className="mb-1 block text-xs font-bold text-slate-700"
          >
            Song name *
          </label>
          <input
            id="farmaish-song"
            name="songTitle"
            required
            maxLength={120}
            placeholder="e.g. Kesariya, Lag Jaa Gale, Chaiyya Chaiyya"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="farmaish-artist"
            className="mb-1 block text-xs font-bold text-slate-700"
          >
            Movie / original singer (optional)
          </label>
          <input
            id="farmaish-artist"
            name="artist"
            maxLength={80}
            placeholder="e.g. Arijit Singh / Kishore Kumar"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="farmaish-name"
            className="mb-1 block text-xs font-bold text-slate-700"
          >
            Your name *
          </label>
          <input
            id="farmaish-name"
            name="requesterName"
            required
            maxLength={60}
            placeholder="e.g. Priya & Raj (Table 5)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="farmaish-dedication"
            className="mb-1 block text-xs font-bold text-slate-700"
          >
            Dedication / shout-out (optional)
          </label>
          <input
            id="farmaish-dedication"
            name="dedication"
            maxLength={200}
            placeholder="e.g. Happy Anniversary Mom & Dad!"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {stripeReady ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="farmaish-tip"
              className="text-xs font-bold text-amber-950"
            >
              💛 Priority tip / donation (higher tip jumps to top of queue)
            </label>
            {minTipUsd > 0 ? (
              <span className="text-[11px] font-semibold text-amber-800">
                Minimum ${minTipUsd}
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-amber-800">
                Optional — free requests welcome
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {minTipUsd === 0 ? (
              <button
                type="button"
                onClick={() => setTipUsd("")}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  numericTip === 0
                    ? "bg-slate-900 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                Free
              </button>
            ) : null}
            {QUICK_TIP_AMOUNTS_USD.filter((amt) => amt >= minTipUsd).map(
              (amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTipUsd(String(amt))}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    numericTip === amt
                      ? "bg-amber-600 text-white shadow-sm"
                      : "border border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                  }`}
                >
                  ${amt}
                </button>
              ),
            )}
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-slate-600">$</span>
              <input
                id="farmaish-tip"
                name="tipUsd"
                type="number"
                min={minTipUsd}
                max={500}
                step={1}
                value={tipUsd}
                onChange={(e) => setTipUsd(e.target.value)}
                placeholder={minTipUsd > 0 ? String(minTipUsd) : "Custom"}
                className="w-24 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      ) : (
        <input type="hidden" name="tipUsd" value="0" />
      )}

      <button
        type="submit"
        className="w-full rounded-xl bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-amber-500 px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:opacity-95"
      >
        {numericTip > 0
          ? `🎤 Request Song & Tip $${numericTip} via Stripe →`
          : "🎤 Add Song to Farmaish Queue"}
      </button>
    </form>
  );
}
