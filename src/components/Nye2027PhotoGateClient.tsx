"use client";

import { useState } from "react";
import Link from "next/link";
import type { DrivePhoto } from "@/lib/googleDrivePhotos";

const PLACEHOLDER_TILES = Array.from({ length: 12 }, (_, idx) => idx);

export function Nye2027PhotoGateClient({
  totalPhotoCount,
  initialPhotos,
  initialUnlocked,
  isLoggedIn,
  userName,
  reviewUrl,
  initialPixiesetUrl,
  couponCode,
}: {
  totalPhotoCount: number;
  initialPhotos: DrivePhoto[];
  initialUnlocked: boolean;
  isLoggedIn: boolean;
  userName: string | null;
  reviewUrl: string;
  initialPixiesetUrl: string;
  couponCode: string;
}) {
  const [photos, setPhotos] = useState<DrivePhoto[]>(initialPhotos);
  const [pixiesetUrl, setPixiesetUrl] = useState(initialPixiesetUrl);
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [clickedReview, setClickedReview] = useState(false);
  const [visibleCount, setVisibleCount] = useState(48);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const handleConfirmReview = async () => {
    setUnlocking(true);
    setUnlockError(null);
    try {
      const res = await fetch("/api/photos/nye-2027", { method: "POST" });
      if (!res.ok) {
        setUnlockError("Could not unlock gallery — please refresh and try again.");
        return;
      }
      const data = (await res.json()) as {
        photos?: DrivePhoto[];
        pixiesetUrl?: string;
      };
      setPhotos(Array.isArray(data.photos) ? data.photos : []);
      if (data.pixiesetUrl) setPixiesetUrl(data.pixiesetUrl);
      setUnlocked(true);
    } catch {
      setUnlockError("Network error while unlocking gallery. Please try again.");
    } finally {
      setUnlocking(false);
    }
  };

  const visiblePhotos = photos.slice(0, visibleCount);
  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] ?? null : null;

  if (!isLoggedIn || !unlocked) {
    return (
      <div className="relative min-h-[460px] overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 p-4 shadow-sm sm:p-6">
        <div
          aria-hidden="true"
          className="grid grid-cols-2 gap-3 opacity-45 sm:grid-cols-3 md:grid-cols-4"
        >
          {PLACEHOLDER_TILES.map((idx) => (
            <div
              key={idx}
              className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-900/90 via-purple-900/80 to-amber-700/60"
            >
              <span className="text-3xl opacity-45">📸</span>
            </div>
          ))}
        </div>

        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-3xl border border-amber-300/60 bg-white p-6 text-center shadow-2xl sm:p-8">
            <p className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber-900">
              🔒 Private Guest Gallery · {totalPhotoCount} High-Res Photos
            </p>
            <h2 className="mt-3 text-2xl font-black text-slate-950">
              {!isLoggedIn
                ? "Sign in to GoDesi.com to Unlock Your Party Photos"
                : `Welcome, ${userName || "Guest"}! One Quick Step to Unlock All ${totalPhotoCount} Photos`}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {!isLoggedIn
                ? "These official NYE 2027 party photos by DS Photography are private for our guests. Log in (or join free) on GoDesi.com and leave a quick Google Review to view & download all photos."
                : "Please leave a quick Google Review about last night's Grand New Year's Eve Party 2027 — it helps our community grow and unlocks full-resolution viewing & downloads plus a $5 discount code for NYE 2028!"}
            </p>

            {!isLoggedIn ? (
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <Link
                  href="/login?next=/photos/nye-2027"
                  className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-black text-white shadow hover:bg-indigo-700"
                >
                  Log in to GoDesi.com →
                </Link>
                <Link
                  href="/signup?next=/photos/nye-2027"
                  className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
                >
                  Join Free →
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <a
                  href={reviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setClickedReview(true)}
                  className="block w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow transition hover:brightness-105"
                >
                  ⭐ Step 1: Leave a Google Review for GoDesi ↗
                </a>
                <button
                  type="button"
                  disabled={!clickedReview || unlocking}
                  onClick={handleConfirmReview}
                  className={`block w-full rounded-xl px-5 py-3 text-sm font-black transition ${
                    clickedReview && !unlocking
                      ? "bg-emerald-600 text-white shadow hover:bg-emerald-700"
                      : "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
                  }`}
                >
                  {unlocking
                    ? "Unlocking gallery..."
                    : clickedReview
                      ? `✅ Step 2: I Submitted My Google Review — Unlock All ${totalPhotoCount} Photos`
                      : "Step 2: Click Step 1 above first to unlock downloads"}
                </button>
                {unlockError ? (
                  <p className="text-xs font-semibold text-rose-600">{unlockError}</p>
                ) : null}
                <p className="text-xs text-slate-500">
                  Bonus: Use code <strong className="font-mono text-indigo-700">{couponCode}</strong> for{" "}
                  <strong>$5 OFF</strong> Early-Bird NYE 2028 tickets!
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <div>
          <p className="text-sm font-black text-emerald-900">
            ✅ Gallery Unlocked — Thank You for Your Google Review!
          </p>
          <p className="mt-0.5 text-xs text-emerald-800">
            Tap any photo to zoom or download full-resolution JPGs. Your NYE 2028 $5 discount code:{" "}
            <strong className="rounded bg-white px-1.5 py-0.5 font-mono text-indigo-700">
              {couponCode}
            </strong>
          </p>
        </div>
        {pixiesetUrl ? (
          <a
            href={pixiesetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
          >
            Open Full Pixieset Gallery ↗
          </a>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {visiblePhotos.map((photo, index) => (
          <div
            key={photo.id}
            className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(index)}
              className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.thumbUrl}
                alt={`NYE 2027 Party — ${photo.name}`}
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </button>
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs">
              <span className="truncate font-mono text-[11px] text-slate-500">
                {photo.name}
              </span>
              <a
                href={photo.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-bold text-indigo-600 hover:underline"
              >
                Download ↓
              </a>
            </div>
          </div>
        ))}
      </div>

      {visibleCount < photos.length ? (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => Math.min(photos.length, c + 48))}
            className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800"
          >
            Load more photos ({photos.length - visibleCount} remaining)
          </button>
        </div>
      ) : null}

      {activePhoto && lightboxIndex !== null ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/90 p-3 sm:p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative flex max-h-[94dvh] w-full max-w-4xl flex-col gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 text-white">
              <span className="truncate text-xs font-semibold text-slate-300">
                Photo {lightboxIndex + 1} of {photos.length} · {activePhoto.name}
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={activePhoto.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  Download Original ↓
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25"
                >
                  Close ✕
                </button>
              </div>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePhoto.fullUrl}
                alt={activePhoto.name}
                className="max-h-full max-w-full rounded-2xl object-contain"
              />
            </div>
            <div className="flex shrink-0 justify-between">
              <button
                type="button"
                disabled={lightboxIndex === 0}
                onClick={() => setLightboxIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white disabled:opacity-30"
              >
                ← Previous
              </button>
              <button
                type="button"
                disabled={lightboxIndex >= photos.length - 1}
                onClick={() =>
                  setLightboxIndex((i) =>
                    i !== null && i < photos.length - 1 ? i + 1 : i,
                  )
                }
                className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white disabled:opacity-30"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
