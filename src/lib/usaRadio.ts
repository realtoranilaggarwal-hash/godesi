import { findRadio, radioEmbedUrl, type RadioStation } from "@/lib/liveMedia";

/**
 * Desi stations broadcasting from the USA. Each one is a built-in station in
 * liveMedia (same id, same player); this adds what its own page needs. Stream
 * details come from the open Radio Browser directory, the write-ups are ours.
 */
type UsaStationInfo = {
  id: string;
  city: string | null;
  state: string;
  languages: string[];
  website: string | null;
  about: string;
};

const USA_STATIONS: UsaStationInfo[] = [
  {
    id: "radio-mirchi-bay-area",
    city: "San Francisco Bay Area",
    state: "California",
    languages: ["Hindi", "Bollywood"],
    website: "https://mirchi.in/radio/SFO_HIN_PST",
    about:
      "The Bay Area edition of Radio Mirchi, playing Bollywood hits and Hindi music for desi listeners across Northern California and beyond.",
  },
  {
    id: "radio-zindagi",
    city: null,
    state: "California",
    languages: ["Hindi", "Bollywood"],
    website: null,
    about:
      "California desi radio with Bollywood music, Hindi programming and community shows for South Asian families in the USA.",
  },
  {
    id: "sangeet-radio-houston",
    city: "Houston",
    state: "Texas",
    languages: ["Hindi", "Bollywood"],
    website: "https://sangeetradio.com/",
    about:
      "Houston's Hindi music station, with Bollywood songs and local desi programming for the South Asian community in Texas.",
  },
  {
    id: "radio-nyra",
    city: "Raleigh–Durham",
    state: "North Carolina",
    languages: ["Hindi", "Bollywood"],
    website: "https://www.radionyra.com/",
    about:
      "Raleigh–Durham's round-the-clock Hindi station, with Bollywood music and community programming for desi families in North Carolina.",
  },
  {
    id: "krpi-sher-e-punjab",
    city: "Ferndale",
    state: "Washington",
    languages: ["Punjabi"],
    website: "http://www.krpiradio.com/",
    about:
      "KRPI 1550 AM carries Punjabi talk, news and music for the Punjabi community in Washington State and the Vancouver area.",
  },
  {
    id: "american-tamil-radio",
    city: null,
    state: "Nationwide",
    languages: ["Tamil"],
    website: null,
    about:
      "Tamil music and programmes for Tamil families across the USA, streaming online to every state.",
  },
];

export type UsaStation = UsaStationInfo & {
  station: RadioStation;
  /** Direct audio stream, played in Godesi's mini player. */
  src: string;
};

export function usaStations(): UsaStation[] {
  return USA_STATIONS.flatMap((info) => {
    const station = findRadio(info.id);
    return station ? [{ ...info, station, src: radioEmbedUrl(station) }] : [];
  });
}

export function findUsaStation(id: string) {
  return usaStations().find((entry) => entry.id === id) ?? null;
}

export function usaStationPath(id: string) {
  return `/live-radio/station/${id}`;
}

export function usaPlace(entry: Pick<UsaStationInfo, "city" | "state">) {
  return [entry.city, entry.state].filter(Boolean).join(", ");
}

/** The copy-paste snippet a station puts on its own site. */
export function widgetSnippet(base: string, entry: UsaStation) {
  const page = `${base}${usaStationPath(entry.id)}`;
  return [
    `<iframe src="${page}/embed" width="320" height="250" style="border:0;max-width:100%" title="${entry.station.name} live on GoDesi.com" loading="lazy"></iframe>`,
    `<p style="font:12px sans-serif;margin:4px 0"><a href="${page}?src=widget">Listen to ${entry.station.name} live on GoDesi.com</a></p>`,
  ].join("\n");
}
