"use client";

import { openLiveMedia } from "@/lib/liveMedia";

/** World news stations, for listeners who want headlines between the music. */
const NEWS_STATIONS = [
  {
    id: "news-bbc-world-service",
    name: "BBC World Service",
    place: "London, UK",
    src: "https://stream.live.vc.bbcmedia.co.uk/bbc_world_service",
  },
  {
    id: "news-npr",
    name: "NPR News",
    place: "Washington, USA",
    src: "https://npr-ice.streamguys1.com/live.mp3",
  },
  {
    id: "news-cnn-international",
    name: "CNN International",
    place: "Atlanta, USA",
    src: "https://tunein.cdnstream1.com/3519_96.aac",
  },
  {
    id: "news-fox-news-radio",
    name: "Fox News Radio",
    place: "New York, USA",
    src: "https://live.amperwave.net/direct/foxnewsradio-foxnewsradioaac-imc",
  },
  {
    id: "news-bloomberg",
    name: "Bloomberg Radio",
    place: "Business news · USA",
    src: "https://playerservices.streamtheworld.com/api/livestream-redirect/WBBRDCAAC.aac",
  },
  {
    id: "news-cbc-radio-one",
    name: "CBC Radio One",
    place: "Toronto, Canada",
    src: "https://26733.live.streamtheworld.com/CBLAFM_CBC_SC",
  },
  {
    id: "news-radio-pakistan",
    name: "Radio Pakistan",
    place: "Islamabad, Pakistan",
    src: "https://whmsonic.radio.gov.pk:7003/stream",
  },
];

export function NewsRadioCard() {
  return (
    <section className="flex flex-col rounded-2xl border border-sky-200 bg-sky-50 p-3">
      <h2 className="text-sm font-black text-sky-900">📰 News radio</h2>
      <p className="text-xs text-slate-600">Headlines live, between the music.</p>
      <ul className="mt-2 space-y-1">
        {NEWS_STATIONS.map((station) => (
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
              onClick={() =>
                openLiveMedia({
                  kind: "stream",
                  id: station.id,
                  name: station.name,
                  src: station.src,
                })
              }
              className="shrink-0 rounded-md bg-sky-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-sky-700"
            >
              ▶ Play
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
