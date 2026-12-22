"use client";

import { useId, useState } from "react";
import Link from "next/link";
import {
  RADIO_STATIONS,
  openLiveMedia,
  radioEmbedUrl,
  type RadioStation,
} from "@/lib/liveMedia";

function playStation(station: RadioStation) {
  openLiveMedia({
    kind: station.streamUrl ? "stream" : "radio",
    id: station.id,
    name: station.name,
    src: radioEmbedUrl(station),
  });
}

/** Compact live radio picker for the left navigation rail and sidebars. */
export function LeftRailRadioPicker() {
  const selectId = useId();
  const [selectedId, setSelectedId] = useState(RADIO_STATIONS[0]?.id ?? "");
  const current =
    RADIO_STATIONS.find((s) => s.id === selectedId) ?? RADIO_STATIONS[0];

  if (!current) return null;

  return (
    <section
      aria-label="GoDesi Live Radio"
      className="rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50 to-white p-3 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase tracking-wide text-emerald-900">
          🎧 Live Radio
        </h2>
        <Link
          href="/live-radio"
          className="text-[11px] font-semibold text-emerald-700 hover:underline"
        >
          All →
        </Link>
      </div>
      <p className="mt-1 text-[11px] text-slate-600">
        Pick a station &amp; listen while you browse.
      </p>
      <label htmlFor={selectId} className="sr-only">
        Choose a GoDesi radio station
      </label>
      <select
        id={selectId}
        value={current.id}
        onChange={(e) => setSelectedId(e.target.value)}
        className="mt-2 w-full rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
      >
        {RADIO_STATIONS.slice(0, 12).map((station) => (
          <option key={station.id} value={station.id}>
            {station.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => playStation(current)}
        className="mt-2 w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
      >
        ▶ Play {current.name}
      </button>
      <div className="mt-2.5 flex items-center justify-between border-t border-emerald-100 pt-2 text-[11px] font-semibold">
        <Link href="/news" className="text-indigo-700 hover:underline">
          📰 Latest news
        </Link>
        <Link href="/live-tv" className="text-slate-600 hover:underline">
          📺 Live TV
        </Link>
      </div>
    </section>
  );
}

/** Multi-station Desi radio card for filling empty directory page columns. */
export function DesiRadioPickerCard({ limit = 7 }: { limit?: number }) {
  const stations = RADIO_STATIONS.slice(0, limit);

  return (
    <section className="flex flex-col rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-black text-emerald-900">
          🎧 GoDesi Live Radio
        </h2>
        <Link
          href="/live-radio"
          className="text-xs font-semibold text-emerald-700 hover:underline"
        >
          All stations →
        </Link>
      </div>
      <p className="text-xs text-slate-600">
        Bollywood, Hindi &amp; Punjabi stations — keeps playing as you browse.
      </p>
      <ul className="mt-2 space-y-1">
        {stations.map((station) => (
          <li
            key={station.id}
            className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1"
          >
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-slate-900">
                {station.name}
              </span>
              <span className="block truncate text-[10px] text-slate-500">
                {station.place}
              </span>
            </span>
            <button
              type="button"
              onClick={() => playStation(station)}
              className="shrink-0 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
            >
              ▶ Play
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
