import type { Metadata } from "next";
import Link from "next/link";
import { siteUrl } from "@/lib/format";
import { NYE_PARTY_URL } from "@/lib/nyePrices";
import { NYE_DRESSES, NYE_DRESSES_PATH, nyeDressThumb } from "@/lib/nyeDresses";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New Year's Eve party dresses $30 and under — elegant picks",
  description:
    "Elegant New Year's Eve dresses $30 and under: satin bodycon, chiffon maxi, sequin, Gatsby and vintage party dresses picked by GoDesi.",
  alternates: { canonical: `${siteUrl()}${NYE_DRESSES_PATH}` },
};

export default function NyeDressesPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <Link href="/shop" className="text-sm font-semibold text-indigo-700 hover:underline">
        ← Desi shop
      </Link>
      <header className="space-y-2">
        <h1 className="text-2xl font-black sm:text-3xl">✨ New Year&apos;s Eve dresses</h1>
        <p className="text-slate-600">
          Elegant party dresses for New Year&apos;s Eve, all $30 and under. Tap a dress to see sizes and
          buy it on Temu.
        </p>
        <p className="text-xs text-slate-500">
          Paid links: GoDesi.com may earn a commission when you buy through these links. This does
          not increase your cost. Prices are the coupon prices we saw and can change on Temu.
        </p>
      </header>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {NYE_DRESSES.map((dress) => (
          <li key={dress.href}>
            <a
              href={dress.href}
              target="_blank"
              rel="noopener noreferrer nofollow sponsored"
              title={dress.name}
              className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white hover:border-pink-300 hover:shadow"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={nyeDressThumb(dress.image)}
                alt={dress.name}
                loading="lazy"
                className="aspect-[3/4] w-full bg-slate-100 object-cover"
              />
              <span className="flex flex-1 flex-col gap-1 p-2">
                <span className="line-clamp-2 text-sm font-semibold text-slate-800">{dress.title}</span>
                <span className="mt-auto flex items-center justify-between gap-1">
                  <span className="font-black text-pink-700">{dress.price}</span>
                  <span className="text-xs font-bold text-orange-700 group-hover:underline">Buy on Temu →</span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700">
        <p className="font-bold text-slate-900">🎉 Got the dress? Now the party.</p>
        <p>
          Ring in 2027 at the{" "}
          <a href={`${NYE_PARTY_URL}/events/grand-new-years-eve-party-2027?utm_source=godesi&utm_campaign=nye-dresses`} target="_blank" rel="noopener" className="font-semibold underline">
            Grand New Year&apos;s Eve Party ↗
          </a>
          .
        </p>
      </section>
    </main>
  );
}
