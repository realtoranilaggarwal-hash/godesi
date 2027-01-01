import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getDriveFolderPhotos } from "@/lib/googleDrivePhotos";
import {
  GODESI_GOOGLE_REVIEW_URL,
  NYE_2027_DRIVE_FOLDER_ID,
  NYE_2027_GUEST_ALBUM_URL,
  NYE_2027_PIXIESET_URL,
  NYE_2027_REVIEW_COOKIE,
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
  const hasUnlocked =
    Boolean(user) &&
    cookies().get(NYE_2027_REVIEW_COOKIE)?.value === user?.id;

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
          Thank you so much for the incredible love, energy, and support at our Grand New Year&apos;s Eve Party 2027! Log in to GoDesi.com and leave a quick Google Review to unlock all{" "}
          <strong>{photos.length} official high-resolution photos</strong> for free viewing and download.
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
        initialPhotos={hasUnlocked ? photos : []}
        initialUnlocked={hasUnlocked}
        isLoggedIn={Boolean(user)}
        userName={user?.name ?? null}
        reviewUrl={GODESI_GOOGLE_REVIEW_URL}
        initialPixiesetUrl={hasUnlocked ? NYE_2027_PIXIESET_URL : ""}
      />

      <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-amber-50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-sm font-black text-indigo-950">
              🤝 Thank You from Mr. Anil Aggarwal &amp; the GoDesi.com Team
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              Anytime you, your family, or friends need help with{" "}
              <strong>Real Estate</strong>, <strong>Life Insurance</strong>,{" "}
              <strong>Mortgages</strong>, <strong>Business / Real Estate Marketing</strong>, or{" "}
              <strong>Notary Public</strong> services, Mr. Anil Aggarwal (Broker Manager, Realtor® &amp; Notary) is here all year to help.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="tel:+17329837958"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              Call / Text 732-983-7958
            </a>
            <Link
              href="/anil-aggarwal"
              className="rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
            >
              Book Office Appointment →
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
