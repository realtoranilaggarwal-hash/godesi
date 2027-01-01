import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getDriveFolderPhotos } from "@/lib/googleDrivePhotos";
import {
  GODESI_GOOGLE_REVIEW_URL,
  NYE_2027_DRIVE_FOLDER_ID,
  NYE_2027_GUEST_ALBUM_URL,
  NYE_2027_PIXIESET_URL,
  NYE_2028_COUPON_CODE,
  NYE_2028_REVIEW_DISCOUNT_DOLLARS,
  nye2028CurrentPrices,
} from "@/lib/nye2028";
import { Nye2027PhotoGateClient } from "@/components/Nye2027PhotoGateClient";
import { Card } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Official NYE 2027 Party Photos — GoDesi.com",
  description:
    "Sign in to GoDesi.com and leave a quick Google Review to view and download all 379 official high-resolution photos from our Grand New Year's Eve Party 2027 at Royal Albert's Palace.",
};

export default async function Nye2027PhotosPage() {
  const [user, photos] = await Promise.all([
    getCurrentUser(),
    getDriveFolderPhotos(NYE_2027_DRIVE_FOLDER_ID),
  ]);
  const pricing = nye2028CurrentPrices();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
          Royal Albert&apos;s Palace Big Ball Room · Official DS Photography Gallery
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
          📸 Grand New Year&apos;s Eve Party 2027 — Official Photos
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-200">
          Thank you for the incredible love and support last night! Log in to GoDesi.com and leave a quick Google Review to unlock all{" "}
          <strong>{photos.length} official high-resolution photos</strong> for free download — plus get{" "}
          <strong>${NYE_2028_REVIEW_DISCOUNT_DOLLARS} OFF</strong> Early-Bird NYE 2028 tickets with code{" "}
          <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono font-bold text-amber-300">
            {NYE_2028_COUPON_CODE}
          </span>
          .
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={NYE_2027_GUEST_ALBUM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            📱 Upload Your Own Phone Shots (Guest Album) ↗
          </a>
          <a
            href="https://www.facebook.com/godesicom/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            📺 Watch Live Show on Facebook ↗
          </a>
        </div>
      </section>

      <Nye2027PhotoGateClient
        totalPhotoCount={photos.length}
        photos={
          user
            ? photos
            : photos.slice(0, 12).map((p) => ({
                id: p.id,
                name: "",
                thumbUrl: p.thumbUrl,
                fullUrl: "",
                downloadUrl: "",
              }))
        }
        isLoggedIn={Boolean(user)}
        userId={user?.id ?? null}
        userName={user?.name ?? null}
        reviewUrl={GODESI_GOOGLE_REVIEW_URL}
        pixiesetUrl={user ? NYE_2027_PIXIESET_URL : ""}
        couponCode={NYE_2028_COUPON_CODE}
      />

      <Card className="border-amber-300 bg-gradient-to-br from-amber-50 via-white to-indigo-50 p-6">
        <div className="grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-center">
          <div className="space-y-3">
            <p className="text-xs font-black uppercase tracking-wider text-amber-800">
              Early-Bird Banquet-Cost Launch · Week {pricing.weekNumber} Pricing
            </p>
            <h2 className="text-2xl font-black text-slate-950">
              🎉 New Year&apos;s Eve Party 2028 — Royal Albert&apos;s Palace Big Ball Room
            </h2>
            <p className="text-sm text-slate-700">
              Lock in next year&apos;s Grand New Year&apos;s Eve Party at our exact banquet cost! Prices increase automatically every week from Jan 1 through Dec 31, 2027. Leave a Google Review and use code{" "}
              <strong className="font-mono text-indigo-700">{NYE_2028_COUPON_CODE}</strong> for{" "}
              <strong>${NYE_2028_REVIEW_DISCOUNT_DOLLARS} OFF</strong>.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {pricing.tiers.map((tier) => (
                <div
                  key={tier.key}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
                >
                  <p className="text-xs font-bold text-slate-600">{tier.label}</p>
                  <p className="mt-1 text-2xl font-black text-slate-950">
                    ${tier.currentDollars.toFixed(tier.currentDollars % 1 === 0 ? 0 : 2)}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-emerald-700">
                    ${tier.withReviewCouponDollars.toFixed(tier.withReviewCouponDollars % 1 === 0 ? 0 : 2)} with {NYE_2028_COUPON_CODE}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    +${tier.weeklyStepDollars}/week until Dec 31
                  </p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-slate-800">
              <p className="font-bold text-indigo-950">
                🤝 Need Help All Year? Connect with Mr. Anil Aggarwal
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                Broker Manager, Realtor® &amp; Notary Public — available all year for{" "}
                <strong>Real Estate</strong>, <strong>Life Insurance</strong>,{" "}
                <strong>Mortgages</strong>, <strong>Business / Real Estate Marketing</strong>, and{" "}
                <strong>Notary</strong> services. Call or text{" "}
                <a href="tel:+17329837958" className="font-bold text-indigo-700 underline">
                  732-983-7958
                </a>{" "}
                to book an office appointment, or visit{" "}
                <Link href="/anil-aggarwal" className="font-bold text-indigo-700 underline">
                  Anil Aggarwal&apos;s GoDesi Profile
                </Link>
                .
              </p>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-amber-300 bg-slate-950 shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/flyers/nye-2028-grand-party.svg"
              alt="Grand New Year's Eve Party 2028 Flyer — Royal Albert's Palace Big Ball Room"
              className="h-auto w-full"
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
