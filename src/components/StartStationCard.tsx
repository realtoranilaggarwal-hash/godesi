import Link from "next/link";

const amazon = (keywords: string) =>
  `https://www.amazon.com/s?k=${encodeURIComponent(keywords)}&tag=godesi03-20`;

/** What it takes to go on air, with paid links to the gear. */
const GEAR = [
  { label: "Podcast microphones", store: "Amazon", href: amazon("podcast microphone xlr usb") },
  { label: "Broadcast audio mixers", store: "Amazon", href: amazon("broadcast audio mixer podcast") },
  { label: "Studio headphones", store: "Amazon", href: amazon("closed back studio headphones") },
  { label: "USB audio interfaces", store: "Amazon", href: amazon("usb audio interface") },
  { label: "Mic with boom arm", store: "Temu", href: "https://temu.to/k/pw3th8vym12" },
  { label: "Soundproof panels", store: "Temu", href: "https://temu.to/k/pkp1uqklet3" },
];

export function StartStationCard() {
  return (
    <section className="flex flex-col rounded-2xl border border-orange-200 bg-orange-50 p-3">
      <p className="flex items-center justify-between gap-2">
        <span className="text-sm font-black text-orange-900">
          🎙️ Start your own radio station
        </span>
        <span className="shrink-0 text-[10px] uppercase tracking-wide text-slate-500">
          Paid links
        </span>
      </p>
      <p className="text-xs text-slate-600">
        A mic, a mixer and headphones get you on air. GoDesi lists your station
        for desi listeners.
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-1">
        {GEAR.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer sponsored nofollow"
              className="block h-full rounded-lg border border-orange-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 hover:border-orange-400"
            >
              {item.label}
              <span className="block text-[10px] font-normal text-slate-500">
                on {item.store} →
              </span>
            </a>
          </li>
        ))}
      </ul>
      <Link
        href="/live/submit"
        className="mt-2 rounded-lg bg-orange-600 px-3 py-1.5 text-center text-xs font-bold text-white hover:bg-orange-700"
      >
        ➕ List your station on GoDesi
      </Link>
    </section>
  );
}
