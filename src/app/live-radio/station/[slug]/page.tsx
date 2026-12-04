import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, LinkButton } from "@/components/ui";
import { LiveRadioRow } from "@/components/LiveRadioRow";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/format";
import { liveFavoriteKeys } from "@/lib/liveFavorites";
import {
  findUsaStation,
  usaPlace,
  usaStationPath,
  usaStations,
  widgetSnippet,
} from "@/lib/usaRadio";

type Props = { params: { slug: string } };

export function generateMetadata({ params }: Props): Metadata {
  const entry = findUsaStation(params.slug);
  if (!entry) return {};
  const where = usaPlace(entry);
  return {
    title: `${entry.station.name} live — ${entry.languages[0]} radio, ${where} | Godesi`,
    description: `Listen to ${entry.station.name} live online, free. ${entry.about}`,
    alternates: { canonical: usaStationPath(entry.id) },
  };
}

export default async function UsaStationPage({ params }: Props) {
  const entry = findUsaStation(params.slug);
  if (!entry) notFound();
  const user = await getCurrentUser();
  const favorites = await liveFavoriteKeys(user?.id ?? null);

  const base = siteUrl();
  const page = `${base}${usaStationPath(entry.id)}`;
  const where = usaPlace(entry);
  const others = usaStations().filter((other) => other.id !== entry.id);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RadioStation",
    name: entry.station.name,
    description: entry.about,
    url: page,
    ...(entry.website ? { sameAs: [entry.website] } : {}),
    areaServed: entry.state === "Nationwide" ? "United States" : `${where}, United States`,
    knowsLanguage: entry.languages.filter((language) => language !== "Bollywood"),
  };

  return (
    <div className="space-y-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <nav className="text-xs text-slate-500">
        <Link href="/live-radio" className="hover:underline">
          Live radio
        </Link>{" "}
        ›{" "}
        <Link href="/live-radio/usa" className="hover:underline">
          USA
        </Link>{" "}
        › {entry.station.name}
      </nav>

      <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50">
        <h1 className="text-2xl font-black sm:text-3xl">
          📻 {entry.station.name} live
        </h1>
        <p className="mt-1 text-sm font-semibold text-emerald-800">
          {entry.languages.join(" · ")} radio · {where}
        </p>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">{entry.about}</p>
        <ul className="mt-3 max-w-xl">
          <LiveRadioRow
            id={entry.id}
            name={entry.station.name}
            place={where}
            src={entry.src}
            stream
            websiteUrl={entry.website}
            saved={favorites.has(entry.id)}
            signedIn={Boolean(user)}
          />
        </ul>
        <p className="mt-2 max-w-3xl text-xs text-slate-600">
          Press play and keep browsing: the station follows you around Godesi
          in the mini player. Nothing to download, no app to install.
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-black">
          Put {entry.station.name} on your website
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-700">
          Free player for your station&apos;s site or blog. Visitors press play
          right on your page, and a QR code lets them keep listening on their
          phone. Copy this code into your page:
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
          <textarea
            readOnly
            rows={6}
            value={widgetSnippet(base, entry)}
            aria-label="Widget code"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2 font-mono text-xs"
          />
          <iframe
            src={`${usaStationPath(entry.id)}/embed`}
            width={320}
            height={250}
            title={`${entry.station.name} widget preview`}
            className="max-w-full border-0"
            loading="lazy"
          />
        </div>
      </Card>

      {others.length ? (
        <section className="space-y-2">
          <h2 className="text-lg font-black">More USA desi stations</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {others.map((other) => (
              <li key={other.id}>
                <Link
                  href={usaStationPath(other.id)}
                  className="block rounded-xl border border-slate-200 p-2 text-sm hover:border-emerald-400"
                >
                  <span className="font-bold">{other.station.name}</span>
                  <span className="block text-xs text-slate-500">
                    {other.languages.join(" · ")} · {usaPlace(other)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <LinkButton href="/live-radio/usa">All USA stations</LinkButton>
        </section>
      ) : null}

      <p className="text-xs text-slate-500">
        Audio comes straight from {entry.station.name}&apos;s own public stream.
        Godesi does not host, record or re-stream any audio.
      </p>
    </div>
  );
}
