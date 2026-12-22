"use client";

import { useState } from "react";
import Link from "next/link";

export type FarmaishVenueOption = {
  id: string;
  slug: string | null;
  name: string;
  city: string;
  state: string | null;
};

export function FarmaishVenueFields({
  venues,
  defaultVenueId,
  defaultVenueName,
  defaultCity,
}: {
  venues: FarmaishVenueOption[];
  defaultVenueId?: string;
  defaultVenueName?: string;
  defaultCity?: string;
}) {
  const [selectedId, setSelectedId] = useState(defaultVenueId ?? "");
  const [venueName, setVenueName] = useState(defaultVenueName ?? "");
  const [city, setCity] = useState(defaultCity ?? "");

  function handleSelect(nextId: string) {
    setSelectedId(nextId);
    const hit = venues.find((v) => v.id === nextId);
    if (hit) {
      setVenueName(hit.name);
      setCity([hit.city, hit.state].filter(Boolean).join(", "));
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="venueRefId"
          className="text-xs font-bold text-slate-700"
        >
          Link to a GoDesi Venue (optional — or type a new venue below to
          auto-create its venue page)
        </label>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <Link
            href="/venues"
            target="_blank"
            className="text-indigo-700 hover:underline"
          >
            Browse venues ↗
          </Link>
          <Link
            href="/venues/new"
            target="_blank"
            className="text-indigo-700 hover:underline"
          >
            + Full venue page ↗
          </Link>
        </div>
      </div>

      <select
        id="venueRefId"
        name="venueRefId"
        value={selectedId}
        onChange={(e) => handleSelect(e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
      >
        <option value="">
          Enter a new venue below (auto-creates a GoDesi venue page)
        </option>
        {venues.map((v) => (
          <option key={v.id} value={v.id}>
            🏛️ {v.name} — {[v.city, v.state].filter(Boolean).join(", ")}
          </option>
        ))}
      </select>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="venue"
            className="mb-1 block text-xs font-bold text-slate-700"
          >
            Venue name (optional)
          </label>
          <input
            id="venue"
            name="venue"
            maxLength={100}
            value={venueName}
            onChange={(e) => {
              setVenueName(e.target.value);
              if (selectedId) setSelectedId("");
            }}
            placeholder="e.g. Royal Albert's Palace"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="city"
            className="mb-1 block text-xs font-bold text-slate-700"
          >
            City (required to auto-create a venue page)
          </label>
          <input
            id="city"
            name="city"
            maxLength={80}
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              if (selectedId) setSelectedId("");
            }}
            placeholder="e.g. Edison, NJ"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
