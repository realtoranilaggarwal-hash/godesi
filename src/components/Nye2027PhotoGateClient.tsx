"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { DrivePhoto } from "@/lib/googleDrivePhotos";

export interface GalleryPhotoItem {
  key: string;
  name: string;
  thumbUrl: string;
  previewUrl: string;
  fullUrl: string;
  downloadUrl: string;
}

async function downloadWatermarkedJpg(previewUrl: string, fileName: string) {
  const res = await fetch(previewUrl);
  if (!res.ok) throw new Error("Failed to fetch photo");
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const fontSize = Math.max(18, Math.round(canvas.width * 0.032));
    const padX = Math.round(fontSize * 0.7);
    const padY = Math.round(fontSize * 0.35);
    const margin = Math.max(14, Math.round(canvas.width * 0.025));
    const label = "GoDesi.com";

    ctx.font = `800 ${fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
    const textWidth = ctx.measureText(label).width;
    const boxW = textWidth + padX * 2;
    const boxH = fontSize + padY * 2;
    const x = canvas.width - boxW - margin;
    const y = canvas.height - boxH - margin;

    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, boxH, Math.round(boxH * 0.28));
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = Math.max(1.5, Math.round(fontSize * 0.07));
      ctx.stroke();
    } else {
      ctx.fillRect(x, y, boxW, boxH);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = Math.max(1.5, Math.round(fontSize * 0.07));
      ctx.strokeRect(x, y, boxW, boxH);
    }

    ctx.fillStyle = "#fde68a";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + padX, y + boxH / 2 + 1);

    const outBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    if (!outBlob) throw new Error("Export failed");

    const dlUrl = URL.createObjectURL(outBlob);
    const a = document.createElement("a");
    a.href = dlUrl;
    const cleanName = fileName.replace(/[^A-Za-z0-9._-]/g, "_") || "photo.jpg";
    a.download = `GoDesi-NYE2027-${cleanName}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function Nye2027PhotoGateClient({
  totalPhotoCount,
  initialPhotos,
  initialUnlocked,
  isLoggedIn,
  userName,
  reviewUrl,
  initialPixiesetUrl,
}: {
  totalPhotoCount: number;
  initialPhotos: GalleryPhotoItem[];
  initialUnlocked: boolean;
  isLoggedIn: boolean;
  userName: string | null;
  reviewUrl: string;
  initialPixiesetUrl: string;
}) {
  const [photos, setPhotos] = useState<GalleryPhotoItem[]>(initialPhotos);
  const [pixiesetUrl, setPixiesetUrl] = useState(initialPixiesetUrl);
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [clickedReview, setClickedReview] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(48);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const unlockDialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!showUnlockModal || unlocked) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    unlockDialogRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowUnlockModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [showUnlockModal, unlocked]);

  const handleConfirmReview = async () => {
    setUnlocking(true);
    setUnlockError(null);
    try {
      const res = await fetch("/api/photos/nye-2027", { method: "POST" });
      if (!res.ok) {
        setUnlockError("Could not unlock high-res downloads — please refresh and try again.");
        return;
      }
      const data = (await res.json()) as {
        photos?: (DrivePhoto & { key: string })[];
        pixiesetUrl?: string;
      };
      if (Array.isArray(data.photos)) {
        const byKey = new Map(data.photos.map((p) => [p.key, p]));
        setPhotos((prev) =>
          prev.map((item) => {
            const full = byKey.get(item.key);
            return full
              ? {
                  ...item,
                  thumbUrl: full.thumbUrl,
                  fullUrl: full.fullUrl,
                  downloadUrl: full.downloadUrl,
                }
              : item;
          }),
        );
      }
      if (data.pixiesetUrl) setPixiesetUrl(data.pixiesetUrl);
      setUnlocked(true);
      setShowUnlockModal(false);
    } catch {
      setUnlockError("Network error while unlocking high-res gallery. Please try again.");
    } finally {
      setUnlocking(false);
    }
  };

  const handleWatermarkedDownload = async (photo: GalleryPhotoItem) => {
    setDownloadingKey(photo.key);
    setDownloadError(null);
    try {
      await downloadWatermarkedJpg(photo.previewUrl, photo.name);
    } catch {
      setDownloadError("Could not prepare watermarked download — please try again.");
    } finally {
      setDownloadingKey(null);
    }
  };

  const visiblePhotos = photos.slice(0, visibleCount);
  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] ?? null : null;

  return (
    <div className="space-y-5">
      {unlocked ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div>
            <p className="text-sm font-black text-emerald-900">
              ✅ High-Res Originals Unlocked (No Watermark) — Thank You for Your Google Review!
            </p>
            <p className="mt-0.5 text-xs text-emerald-800">
              Tap any photo to zoom or download clean full-resolution JPGs directly to your phone or computer.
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
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-indigo-50 p-4 shadow-sm">
          <div>
            <p className="text-sm font-black text-slate-950">
              📸 Free Downloads Ready ({totalPhotoCount} Photos) — With GoDesi.com Watermark
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Download any photo free right now with a <strong>GoDesi.com</strong> watermark (no review needed) — or unlock <strong>full High-Res Originals (No Watermark)</strong> in 30 seconds!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowUnlockModal(true)}
            className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-black text-white shadow hover:bg-indigo-700"
          >
            ✨ Unlock High-Res (No Watermark) →
          </button>
        </div>
      )}

      {downloadError ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {downloadError}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {visiblePhotos.map((photo, index) => (
          <div
            key={photo.key}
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
              {!unlocked ? (
                <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-md border border-amber-300/70 bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-black tracking-wide text-amber-200">
                  GoDesi.com
                </span>
              ) : null}
            </button>
            <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 text-xs">
              {unlocked && photo.downloadUrl ? (
                <a
                  href={photo.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-emerald-700 hover:underline"
                >
                  High-Res Original ↓
                </a>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={downloadingKey === photo.key}
                    onClick={() => handleWatermarkedDownload(photo)}
                    className="font-bold text-indigo-600 hover:underline disabled:opacity-50"
                  >
                    {downloadingKey === photo.key ? "Preparing..." : "Free Download ↓"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUnlockModal(true)}
                    className="text-[11px] font-bold text-amber-700 hover:underline"
                  >
                    No Watermark ✨
                  </button>
                </>
              )}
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
            <div className="flex flex-wrap shrink-0 items-center justify-between gap-2 text-white">
              <span className="truncate text-xs font-semibold text-slate-300">
                Photo {lightboxIndex + 1} of {photos.length} · {activePhoto.name}
              </span>
              <div className="flex flex-wrap shrink-0 items-center gap-2">
                {unlocked && activePhoto.downloadUrl ? (
                  <a
                    href={activePhoto.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-emerald-300"
                  >
                    Download High-Res Original ↓
                  </a>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={downloadingKey === activePhoto.key}
                      onClick={() => handleWatermarkedDownload(activePhoto)}
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                    >
                      {downloadingKey === activePhoto.key
                        ? "Preparing..."
                        : "Free Download (GoDesi.com) ↓"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLightboxIndex(null);
                        setShowUnlockModal(true);
                      }}
                      className="rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-400"
                    >
                      ✨ Unlock High-Res (No Watermark)
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25"
                >
                  Close ✕
                </button>
              </div>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={unlocked && activePhoto.fullUrl ? activePhoto.fullUrl : activePhoto.previewUrl}
                alt={activePhoto.name}
                className="max-h-full max-w-full rounded-2xl object-contain"
              />
              {!unlocked ? (
                <span className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-amber-300/80 bg-slate-950/75 px-3 py-1 text-xs font-black tracking-wide text-amber-200">
                  GoDesi.com
                </span>
              ) : null}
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

      {showUnlockModal && !unlocked ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-[2px]"
          onClick={() => setShowUnlockModal(false)}
        >
          <div
            ref={unlockDialogRef}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            className="w-full max-w-lg rounded-3xl border border-amber-300/70 bg-white p-6 text-center shadow-2xl outline-none sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber-900">
              ✨ Full High-Res · No Watermark · {totalPhotoCount} Photos
            </p>
            <h2 className="mt-3 text-2xl font-black text-slate-950">
              {!isLoggedIn
                ? "Sign in to Unlock Clean High-Res Originals"
                : `Hi ${userName || "Guest"}! One Quick Step for Clean High-Res Photos`}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {!isLoggedIn
                ? "You can download watermarked photos free anytime — or log in (join free) on GoDesi.com and leave a quick Google Review to unlock all 379 clean full-resolution originals with zero watermark!"
                : "Leave a quick Google Review about our Grand New Year's Eve Party 2027 to unlock full high-resolution downloads with NO GoDesi.com watermark!"}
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
                    ? "Unlocking high-res gallery..."
                    : clickedReview
                      ? `✅ Step 2: I Submitted My Review — Unlock All ${totalPhotoCount} High-Res Photos`
                      : "Step 2: Click Step 1 above first to unlock"}
                </button>
                {unlockError ? (
                  <p className="text-xs font-semibold text-rose-600">{unlockError}</p>
                ) : null}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowUnlockModal(false)}
              className="mt-4 text-xs font-semibold text-slate-500 hover:underline"
            >
              Continue with free GoDesi.com watermarked downloads
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
