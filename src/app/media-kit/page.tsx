import type { Metadata } from "next";
import Link from "next/link";
import { GODESI_FLYERS } from "@/lib/flyers";
import { ASTRO_MEDIA_KIT } from "@/lib/astrology";
import { FeaturedPackagePitch } from "@/components/FeaturedPackagePitch";

export const metadata: Metadata = {
  title: "GoDesi media kit — flyers to share and print",
  description:
    "Download GoDesi's flyers for WhatsApp, Instagram, Facebook and print. Each QR code opens the matching GoDesi page.",
  alternates: { canonical: "/media-kit" },
};

export default function MediaKitPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-orange-500 via-pink-600 to-purple-700 px-5 py-6 text-white sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
          GoDesi media kit
        </p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Share GoDesi 📣</h1>
        <p className="mt-2 max-w-2xl text-white/90">
          Download a flyer and post it on WhatsApp, Instagram or Facebook, or
          print it for your shop counter. Every QR code opens the matching GoDesi
          page. Want one with your own business QR code? Order it from the{" "}
          <Link href="/marketing-shop" className="font-bold underline">
            GoDesi Marketing Shop
          </Link>
          .
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
          <Link href="/advertise" className="rounded-xl bg-white px-3 py-2 text-purple-700">
            Advertise on GoDesi
          </Link>
          <Link
            href={ASTRO_MEDIA_KIT.href}
            className="rounded-xl bg-white/15 px-3 py-2 text-white ring-1 ring-white/40"
          >
            Astrologer media kit
          </Link>
          <a
            href="/media-kit/godesi-events-media-kit.pdf"
            className="rounded-xl bg-white/15 px-3 py-2 text-white ring-1 ring-white/40"
          >
            Events media kit
          </a>
        </div>
      </section>

      <section className="grid items-center gap-5 overflow-hidden rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:grid-cols-[200px_1fr] sm:p-5">
        <a href="/media-kit/godesi-brand-partner-proposal.pdf" target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media-kit/godesi-brand-partner-proposal.jpg"
            alt="First page of the GoDesi Brand Partner sponsor proposal"
            width={800}
            height={1035}
            loading="lazy"
            className="mx-auto h-auto w-40 rounded-lg shadow sm:w-full"
          />
        </a>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">For sponsors &amp; big brands</p>
          <h2 className="text-xl font-bold">GoDesi Brand Partner proposal 2027</h2>
          <p className="text-sm text-slate-700">
            How GoDesi puts your brand in front of desi families online every day and face to face at our New Year,
            Valentine&apos;s and Community Club events, with a chart of how one post reaches all 28 network websites.
          </p>
          <p className="text-xs text-slate-500">3-page PDF</p>
          <a
            href="/media-kit/godesi-brand-partner-proposal.pdf"
            download
            className="inline-block rounded-xl bg-amber-700 px-3 py-2 text-sm font-bold text-white"
          >
            ⬇ Download proposal (PDF)
          </a>
        </div>
      </section>

      <section className="grid items-center gap-5 overflow-hidden rounded-2xl border border-rose-300 bg-rose-50 p-4 sm:grid-cols-[200px_1fr] sm:p-5">
        <a href="/media-kit/godesi-events-media-kit.pdf" target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media-kit/godesi-events-media-kit.jpg"
            alt="First page of the GoDesi Events media kit"
            width={800}
            height={1035}
            loading="lazy"
            className="mx-auto h-auto w-40 rounded-lg shadow sm:w-full"
          />
        </a>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-800">For event organizers &amp; promoters</p>
          <h2 className="text-xl font-bold">GoDesi Events media kit 2027</h2>
          <p className="text-sm text-slate-700">
            GoDesi&apos;s reach, where your event gets published, free ticketing tools, organizer plans, promotion
            add-ons and sponsor spots at GoDesi&apos;s own parties.
          </p>
          <p className="text-xs text-slate-500">2-page PDF</p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/media-kit/godesi-events-media-kit.pdf"
              download
              className="inline-block rounded-xl bg-rose-700 px-3 py-2 text-sm font-bold text-white"
            >
              ⬇ Download events kit (PDF)
            </a>
            <Link href="/events/new" className="inline-block rounded-xl bg-white px-3 py-2 text-sm font-bold text-rose-700 ring-1 ring-rose-300">
              Post your event free
            </Link>
          </div>
        </div>
      </section>

      <FeaturedPackagePitch onMediaKit />

      <section className="grid gap-5 md:grid-cols-3">
        {GODESI_FLYERS.map((flyer) => (
          <figure
            key={flyer.slug}
            className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${
              flyer.width > flyer.height ? "md:col-span-2" : ""
            }`}
          >
            <a href={flyer.full} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={flyer.full}
                alt={`GoDesi flyer: ${flyer.title}. ${flyer.line}`}
                width={flyer.width}
                height={flyer.height}
                loading="lazy"
                className="h-auto w-full"
              />
            </a>
            <figcaption className="flex flex-1 flex-col gap-2 p-4">
              <p className="font-bold">{flyer.title}</p>
              <p className="text-sm text-slate-600">{flyer.line}</p>
              <p className="text-xs text-slate-500">
                {flyer.width} × {flyer.height} px ·{" "}
                {flyer.width > flyer.height ? "landscape" : "portrait"} · JPG
              </p>
              <a
                href={flyer.full}
                download
                className="mt-auto w-fit rounded-xl bg-purple-700 px-3 py-2 text-sm font-bold text-white"
              >
                ⬇ Download
              </a>
            </figcaption>
          </figure>
        ))}
      </section>

      <p className="text-sm text-slate-500">
        Sharp for phones and social media, and for print up to about 3.5 × 5
        in. Need a poster size or your own logo on it?{" "}
        <Link href="/advertise/design" className="font-semibold text-purple-700 underline">
          Ask us to design it
        </Link>
        .
      </p>
    </div>
  );
}
