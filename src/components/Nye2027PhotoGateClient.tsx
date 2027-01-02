"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { DrivePhoto } from "@/lib/googleDrivePhotos";
import {
  GODESI_MARKETING_YOUTUBE_PLAYLIST_ID,
  GODESI_MARKETING_YOUTUBE_PLAYLIST_URL,
} from "@/lib/nye2028";

export interface GalleryPhotoItem {
  key: string;
  name: string;
  thumbUrl: string;
  previewUrl: string;
  fullUrl: string;
  downloadUrl: string;
  voteCount: number;
  hasVoted: boolean;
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

    // Repeating diagonal GoDesi.com watermark across the full photo so it cannot be cropped out.
    const diagFontSize = Math.max(26, Math.round(canvas.width * 0.055));
    const label = "GoDesi.com";
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.font = `900 ${diagFontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const stepX = Math.round(diagFontSize * 7.2);
    const stepY = Math.round(diagFontSize * 3.4);
    const span = Math.max(canvas.width, canvas.height) * 1.4;
    for (let y = -span; y <= span; y += stepY) {
      for (let x = -span; x <= span; x += stepX) {
        ctx.lineWidth = Math.max(2, Math.round(diagFontSize * 0.07));
        ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
        ctx.strokeText(label, x, y);
        ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
        ctx.fillText(label, x, y);
      }
    }
    ctx.restore();

    // Bold center-bottom banner reinforcing review-to-unlock clean high-res.
    const bannerFontSize = Math.max(16, Math.round(canvas.width * 0.026));
    const bannerText = "GoDesi.com · Review on Google to Unlock Clean High-Res";
    ctx.font = `800 ${bannerFontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
    const bPadX = Math.round(bannerFontSize * 0.8);
    const bPadY = Math.round(bannerFontSize * 0.4);
    const bW = Math.min(canvas.width - 20, ctx.measureText(bannerText).width + bPadX * 2);
    const bH = bannerFontSize + bPadY * 2;
    const bx = (canvas.width - bW) / 2;
    const by = canvas.height - bH - Math.max(12, Math.round(canvas.height * 0.025));
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(bx, by, bW, bH);
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bannerText, canvas.width / 2, by + bH / 2 + 1, bW - bPadX);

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
  userEmail,
  reviewUrl,
  initialPixiesetUrl,
}: {
  totalPhotoCount: number;
  initialPhotos: GalleryPhotoItem[];
  initialUnlocked: boolean;
  isLoggedIn: boolean;
  userName: string | null;
  userEmail: string | null;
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
  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [removingKey, setRemovingKey] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);
  const [visibleCount, setVisibleCount] = useState(48);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const unlockDialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [vipEmail, setVipEmail] = useState(userEmail ?? "");
  const [vipName, setVipName] = useState(userName ?? "");
  const [vipPhone, setVipPhone] = useState("");
  const [vipInterest, setVipInterest] = useState<
    "VIP_GUEST" | "PARTNER" | "SPONSOR" | "ASSOCIATE"
  >("VIP_GUEST");
  const [vipBusy, setVipBusy] = useState(false);
  const [vipMsg, setVipMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(
    null,
  );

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
          prev
            .filter((item) => byKey.has(item.key))
            .map((item) => {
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
    setStatusBanner(null);
    try {
      await downloadWatermarkedJpg(photo.previewUrl, photo.name);
    } catch {
      setStatusBanner({
        tone: "err",
        text: "Could not prepare watermarked download — please try again.",
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleVote = async (photo: GalleryPhotoItem) => {
    if (!isLoggedIn) {
      setShowUnlockModal(true);
      setStatusBanner({
        tone: "err",
        text: "Log in (or join free) on GoDesi.com to vote on photos and earn +10 GoDesi Coins per vote!",
      });
      return;
    }
    if (photo.hasVoted) return;
    setVotingKey(photo.key);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/photos/nye-2027/interact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "vote", photoKey: photo.key }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        voteCount?: number;
        coinsAwarded?: number;
        alreadyVoted?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setStatusBanner({
          tone: "err",
          text: data.error || "Could not record vote.",
        });
        return;
      }
      setPhotos((prev) =>
        prev.map((item) =>
          item.key === photo.key
            ? {
                ...item,
                voteCount: data.voteCount ?? item.voteCount + 1,
                hasVoted: true,
              }
            : item,
        ),
      );
      setStatusBanner({
        tone: "ok",
        text:
          data.coinsAwarded && data.coinsAwarded > 0
            ? `❤️ Vote recorded! You earned +${data.coinsAwarded} GoDesi Coins.`
            : "❤️ You already voted on this photo.",
      });
    } catch {
      setStatusBanner({ tone: "err", text: "Network error recording vote." });
    } finally {
      setVotingKey(null);
    }
  };

  const handleRequestRemove = async (photo: GalleryPhotoItem) => {
    const ok = window.confirm(
      "Request removal of this photo?\n\nIf you are unhappy with a photo, submit a removal request. Any photo with 2 removal requests is removed automatically.",
    );
    if (!ok) return;
    setRemovingKey(photo.key);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/photos/nye-2027/interact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove", photoKey: photo.key }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        removalCount?: number;
        autoRemoved?: boolean;
        alreadyRequested?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setStatusBanner({
          tone: "err",
          text: data.error || "Could not submit removal request.",
        });
        return;
      }
      if (data.autoRemoved) {
        setPhotos((prev) => prev.filter((item) => item.key !== photo.key));
        setLightboxIndex(null);
        setStatusBanner({
          tone: "ok",
          text: "Photo removed automatically after reaching 2 removal requests.",
        });
      } else {
        setStatusBanner({
          tone: "ok",
          text: data.alreadyRequested
            ? "Your removal request is already recorded (auto-removes at 2 requests)."
            : "Removal request recorded (1 of 2 — photo auto-removes automatically at 2 requests).",
        });
      }
    } catch {
      setStatusBanner({
        tone: "err",
        text: "Network error submitting removal request.",
      });
    } finally {
      setRemovingKey(null);
    }
  };

  const handleVipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVipBusy(true);
    setVipMsg(null);
    try {
      const res = await fetch("/api/photos/nye-2027/interact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "partner_vip",
          email: vipEmail,
          name: vipName,
          phone: vipPhone,
          interest: vipInterest,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setVipMsg({
          tone: "err",
          text: data.error || "Could not save your signup.",
        });
        return;
      }
      setVipMsg({
        tone: "ok",
        text: "✅ Welcome to GoDesi Pass! Check your inbox — you're enrolled for automatic at-cost ticket discounts & early partner/sponsor invites on every future event.",
      });
    } catch {
      setVipMsg({ tone: "err", text: "Network error — please try again." });
    } finally {
      setVipBusy(false);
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
              Vote on your favorite photos to earn <strong>+10 GoDesi Coins per vote</strong>, or tap any photo to download clean full-resolution JPGs.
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
              📸 Free Downloads ({photos.length} Photos) + Earn 10 GoDesi Coins Per Photo Vote!
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Download any photo free with a <strong>GoDesi.com</strong> watermark (no review needed), vote to earn <strong>+10 GoDesi Coins</strong>, or unlock <strong>full High-Res Originals (No Watermark)</strong>!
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

      {statusBanner ? (
        <p
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            statusBanner.tone === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {statusBanner.text}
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
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  <div className="flex -rotate-[28deg] flex-col items-center gap-4 opacity-55 select-none">
                    <span className="whitespace-nowrap text-lg font-black tracking-wider text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                      GoDesi.com · GoDesi.com
                    </span>
                    <span className="whitespace-nowrap text-lg font-black tracking-wider text-amber-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                      GoDesi.com · GoDesi.com
                    </span>
                  </div>
                </div>
              ) : null}
            </button>
            <div className="space-y-1.5 px-2.5 py-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-1">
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
              <div className="flex items-center justify-between gap-1 border-t border-slate-100 pt-1.5">
                <button
                  type="button"
                  disabled={votingKey === photo.key || photo.hasVoted}
                  onClick={() => handleVote(photo)}
                  title="Vote for this photo to earn +10 GoDesi Coins"
                  className={`rounded-lg px-2 py-0.5 text-[11px] font-bold transition ${
                    photo.hasVoted
                      ? "bg-rose-100 text-rose-700"
                      : "bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                  }`}
                >
                  {photo.hasVoted
                    ? `❤️ Voted (${photo.voteCount})`
                    : `🤍 Vote (${photo.voteCount}) · +10🪙`}
                </button>
                <button
                  type="button"
                  disabled={removingKey === photo.key}
                  onClick={() => handleRequestRemove(photo)}
                  title="Unhappy with this photo? 2 removal requests automatically remove it."
                  className="text-[10px] font-semibold text-slate-400 hover:text-rose-600 hover:underline disabled:opacity-50"
                >
                  {removingKey === photo.key ? "..." : "Remove"}
                </button>
              </div>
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

      <section className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-amber-50 p-5 shadow-sm sm:p-6">
        <div className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-wider text-indigo-600">
            🎟️ GoDesi Pass · Partner, Sponsor &amp; Associate VIP List
          </p>
          <h2 className="mt-1 text-xl font-black text-slate-950">
            Looking to Partner, Sponsor, Associate, or Join Our Next Party at Cost?
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Drop your email below to automatically join <strong>GoDesi Pass</strong> — you&apos;ll always get an automatic email with <strong>at-cost ticket discounts</strong> for every future GoDesi.com event, plus priority partner &amp; sponsor invites!
          </p>
        </div>
        <form
          onSubmit={handleVipSubmit}
          className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            type="email"
            required
            value={vipEmail}
            onChange={(e) => setVipEmail(e.target.value)}
            placeholder="Your email address *"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={vipName}
            onChange={(e) => setVipName(e.target.value)}
            placeholder="Your name or business"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="tel"
            value={vipPhone}
            onChange={(e) => setVipPhone(e.target.value)}
            placeholder="Phone / WhatsApp (optional)"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
          <select
            value={vipInterest}
            onChange={(e) =>
              setVipInterest(
                e.target.value as "VIP_GUEST" | "PARTNER" | "SPONSOR" | "ASSOCIATE",
              )
            }
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
          >
            <option value="VIP_GUEST">🎟️ GoDesi Pass VIP (At-Cost Tickets)</option>
            <option value="SPONSOR">🏆 Sponsor Next Event</option>
            <option value="PARTNER">🤝 Partner With GoDesi</option>
            <option value="ASSOCIATE">🌟 Associate / Volunteer</option>
          </select>
          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={vipBusy}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-black text-white shadow hover:bg-indigo-700 disabled:opacity-50"
            >
              {vipBusy
                ? "Joining GoDesi Pass..."
                : "✨ Join GoDesi Pass & Get At-Cost Event Discounts →"}
            </button>
            {vipMsg ? (
              <p
                className={`text-xs font-semibold ${
                  vipMsg.tone === "ok" ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {vipMsg.text}
              </p>
            ) : null}
          </div>
        </form>

        <div className="mt-5 rounded-2xl border border-indigo-200/80 bg-white/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-2xl">
              <p className="text-[11px] font-black uppercase tracking-wider text-rose-600">
                🎬 GoDesi.com Event Marketing Videos · NYE 2028 &amp; Partner Showcase
              </p>
              <h3 className="mt-0.5 text-base font-black text-slate-950">
                See How GoDesi.com Markets Events Organically — AI Videos + Human Touch &amp; High Tech
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                In business or hosting an upcoming event? Watch how GoDesi.com drives 900+ organic paid attendees with AI-powered promo videos, local community reach, and real human touch — partner or sponsor with us for NYE 2028 and upcoming events!
              </p>
            </div>
            <a
              href={GODESI_MARKETING_YOUTUBE_PLAYLIST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white shadow hover:bg-rose-700"
            >
              🎬 Watch Marketing Playlist on YouTube ↗
            </a>
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-black">
            <div className="aspect-video w-full">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/videoseries?list=${GODESI_MARKETING_YOUTUBE_PLAYLIST_ID}`}
                title="GoDesi.com Event Marketing Videos — AI Videos, Human Touch & High Tech"
                className="h-full w-full"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>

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
                <button
                  type="button"
                  disabled={votingKey === activePhoto.key || activePhoto.hasVoted}
                  onClick={() => handleVote(activePhoto)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    activePhoto.hasVoted
                      ? "bg-rose-500 text-white"
                      : "bg-white/15 text-white hover:bg-rose-500"
                  }`}
                >
                  {activePhoto.hasVoted
                    ? `❤️ Voted (${activePhoto.voteCount})`
                    : `🤍 Vote (${activePhoto.voteCount}) · +10 Coins`}
                </button>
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
                  disabled={removingKey === activePhoto.key}
                  onClick={() => handleRequestRemove(activePhoto)}
                  className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-600 hover:text-white"
                >
                  Request Removal
                </button>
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
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  <div className="flex -rotate-[28deg] flex-col items-center gap-8 opacity-55 select-none">
                    <span className="whitespace-nowrap text-3xl font-black tracking-wider text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-4xl">
                      GoDesi.com · GoDesi.com · GoDesi.com
                    </span>
                    <span className="whitespace-nowrap text-3xl font-black tracking-wider text-amber-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-4xl">
                      GoDesi.com · Review for High-Res · GoDesi.com
                    </span>
                    <span className="whitespace-nowrap text-3xl font-black tracking-wider text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-4xl">
                      GoDesi.com · GoDesi.com · GoDesi.com
                    </span>
                  </div>
                </div>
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
                ? "Sign in to Unlock Clean High-Res Originals & Earn Coins"
                : `Hi ${userName || "Guest"}! One Quick Step for Clean High-Res Photos`}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {!isLoggedIn
                ? "Log in (or join free) on GoDesi.com to earn +10 GoDesi Coins per photo vote and unlock all clean full-resolution originals with zero watermark!"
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
