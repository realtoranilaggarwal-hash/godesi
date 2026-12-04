import type { Metadata } from "next";
import Link from "next/link";
import { Card, LinkButton } from "@/components/ui";
import { LiveRadioRow } from "@/components/LiveRadioRow";
import { getCurrentUser } from "@/lib/auth";
import { liveFavoriteKeys } from "@/lib/liveFavorites";
import { usaPlace, usaStationPath, usaStations } from "@/lib/usaRadio";

export const metadata: Metadata = {
  title: "USA desi radio live — Hindi, Punjabi, Tamil and Bollywood stations | Godesi",
  description:
    "Listen live to desi radio stations broadcasting in the USA — Bollywood, Hindi, Punjabi and Tamil from California, Texas, North Carolina, Washington and more. Free, nothing to download, and it keeps playing while you browse Godesi.",
  alternates: { canonical: "/live-radio/usa" },
};

export default async function UsaRadioPage() {
  const user = await getCurrentUser();
  const favorites = await liveFavoriteKeys(user?.id ?? null);
  const stations = usaStations();
  const byState = new Map<string, typeof stations>();
  for (const entry of stations) {
    byState.set(entry.state, [...(byState.get(entry.state) ?? []), entry]);
  }
  const states = Array.from(byState.keys()).sort((a, b) =>
    a === "Nationwide" ? 1 : b === "Nationwide" ? -1 : a.localeCompare(b),
  );

  return (
    <div className="space-y-4">
      <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50">
        <h1 className="text-2xl font-black sm:text-3xl">
          🇺🇸 USA desi radio, live
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">
          Desi stations broadcasting from the USA, in one place: Bollywood and
          Hindi from California, Texas and North Carolina, Punjabi from Washington and
          Tamil streaming nationwide. Press play and the station keeps going in
          Godesi&apos;s mini player while you look at events, businesses and
          deals — nothing to download, no app to install.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <LinkButton href="/live/submit">➕ Add your station</LinkButton>
          <Link
            href="/live-radio"
            className="text-sm font-bold text-emerald-800 underline"
          >
            All desi radio stations →
          </Link>
        </div>
      </Card>

      {states.map((state) => (
        <section key={state} className="space-y-2">
          <h2 className="text-lg font-black">
            {state === "Nationwide" ? "Streaming nationwide" : `${state} desi radio`}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {(byState.get(state) ?? []).map((entry) => (
              <li key={entry.id} className="space-y-1">
                <ul>
                  <LiveRadioRow
                    id={entry.id}
                    name={entry.station.name}
                    place={`${usaPlace(entry)} · ${entry.languages.join(", ")}`}
                    src={entry.src}
                    stream
                    saved={favorites.has(entry.id)}
                    signedIn={Boolean(user)}
                  />
                </ul>
                <Link
                  href={usaStationPath(entry.id)}
                  className="pl-2 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  About {entry.station.name} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Card className="border-amber-200 bg-gradient-to-br from-amber-50 via-white to-fuchsia-50">
        <h2 className="text-lg font-black">📻 Run a desi station in the USA?</h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-700">
          Add it to Godesi so desi families across America can find it, and put
          a free &ldquo;Promoted by GoDesi.com&rdquo; player on your own website
          — every station page has the copy-paste code.
        </p>
        <div className="mt-3">
          <LinkButton href="/live/submit">Add your station</LinkButton>
        </div>
      </Card>

      <p className="text-xs text-slate-500">
        Audio comes straight from each broadcaster&apos;s own public stream.
        Godesi does not host, record or re-stream any audio.
      </p>
    </div>
  );
}
