"use client";

import { useState } from "react";
import Link from "next/link";
import { OFFICIAL_PHOTOGRAPHER } from "@/lib/officialPartners";

type HdImage = {
  thumb: string;
  hd: string;
};

type Props = {
  eventSlug: string;
  eventTitle: string;
  heading: string;
  albumTitle: string | null;
  totalCount: number;
  previewThumbs: string[];
  initialUnlocked: boolean;
  initialAlbumUrl: string | null;
  initialHdImages: HdImage[];
  creditOfficialPhotographer?: boolean;
};

export function EventPhotoGalleryClient({
  eventSlug,
  eventTitle,
  heading,
  albumTitle,
  totalCount,
  previewThumbs,
  initialUnlocked,
  initialAlbumUrl,
  initialHdImages,
  creditOfficialPhotographer = false,
}: Props) {
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [albumUrl, setAlbumUrl] = useState<string | null>(initialAlbumUrl);
  const [hdImages, setHdImages] = useState<HdImage[]>(initialHdImages);
  const [gateOpen, setGateOpen] = useState(false);
  const [tab, setTab] = useState<"REVIEW" | "SHARE">("REVIEW");

  // Shared fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // Review fields
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  // Share fields
  const [postUrl, setPostUrl] = useState("");
  const [copiedCaption, setCopiedCaption] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shareUrl = `https://godesi.com/events/${eventSlug}`;
  const hashtagCaption = creditOfficialPhotographer
    ? `Had an amazing time at ${eventTitle}! 📸 Official photos by ${OFFICIAL_PHOTOGRAPHER.name} on GoDesi.com — #GoDesi #DSPhotography ${shareUrl}`
    : `Had an amazing time at ${eventTitle}! 📸 Event photos on GoDesi.com — #GoDesi ${shareUrl}`;

  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(hashtagCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
    } catch {
      // Clipboard may be unavailable on non-HTTPS local preview
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/events/${encodeURIComponent(eventSlug)}/photo-unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          tab === "REVIEW"
            ? {
                method: "REVIEW",
                name,
                email,
                phone,
                rating,
                comment,
              }
            : {
                method: "SHARE",
                name,
                email,
                phone,
                postUrl,
              },
        ),
      });

      const data = (await res.json()) as {
        error?: string;
        unlocked?: boolean;
        albumUrl?: string;
        images?: HdImage[];
      };

      if (!res.ok || !data.unlocked || !data.albumUrl) {
        setError(data.error || "Could not unlock photos. Please check your details and try again.");
        setSubmitting(false);
        return;
      }

      setAlbumUrl(data.albumUrl);
      if (Array.isArray(data.images)) {
        setHdImages(data.images);
      }
      setUnlocked(true);
      setGateOpen(false);
    } catch {
      setError("Network error while unlocking photos. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(hashtagCaption)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(hashtagCaption)}`;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{heading}</h2>
          {albumTitle ? <p className="text-sm text-slate-500">{albumTitle}</p> : null}
          {creditOfficialPhotographer ? (
            <p className="mt-1 text-xs text-slate-600">
              📸 Official Photographer of GoDesi.com:{" "}
              <Link
                href={OFFICIAL_PHOTOGRAPHER.href}
                className="font-semibold text-indigo-700 underline hover:text-indigo-900"
              >
                {OFFICIAL_PHOTOGRAPHER.name} →
              </Link>
            </p>
          ) : null}
        </div>

        {unlocked && albumUrl ? (
          <a
            href={albumUrl}
            target="_blank"
            rel="noreferrer nofollow"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            🔓 Open Full HD Album ({totalCount || "All"} photos) →
          </a>
        ) : (
          <button
            type="button"
            onClick={() => setGateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            🔓 Unlock Free HD Downloads
          </button>
        )}
      </div>

      {/* Unlocked clean gallery */}
      {unlocked && albumUrl ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            ✅ Clean, un-watermarked HD photos unlocked! Tap any photo below for full resolution, or open the full Google Photos album.
          </div>

          {hdImages.length ? (
            <div className="grid grid-cols-3 gap-2">
              {hdImages.map((img, i) => (
                <a
                  key={img.hd}
                  href={img.hd}
                  target="_blank"
                  rel="noreferrer nofollow"
                  className="group relative block aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-900"
                  title={`Open HD photo ${i + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.thumb}
                    alt={`Event photo ${i + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                  />
                  <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white opacity-90 group-hover:bg-emerald-600">
                    ⬇ HD
                  </span>
                </a>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <span>
              Love your photos? Tag <strong className="text-slate-900">#GoDesi</strong> when you post!
            </span>
            {creditOfficialPhotographer ? (
              <Link
                href={OFFICIAL_PHOTOGRAPHER.href}
                className="font-semibold text-indigo-700 underline"
              >
                Book {OFFICIAL_PHOTOGRAPHER.name} →
              </Link>
            ) : null}
          </div>
        </div>
      ) : (
        /* Locked watermarked previews */
        <div className="mt-4 space-y-3">
          {totalCount > previewThumbs.length ? (
            <p className="text-xs text-slate-500">
              Showing {previewThumbs.length} watermarked previews of{" "}
              <strong>{totalCount}</strong> event photos. Unlock clean HD downloads free in 20 seconds.
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              Tap any photo to unlock clean, un-watermarked HD downloads &amp; the full album free.
            </p>
          )}

          {previewThumbs.length ? (
            <div
              className="grid grid-cols-3 gap-2 select-none"
              onContextMenu={(e) => e.preventDefault()}
            >
              {previewThumbs.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setGateOpen(true)}
                  className="group relative block aspect-square w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900 text-left focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  aria-label={`Unlock HD photo ${i + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="pointer-events-none h-full w-full object-cover opacity-90 transition duration-200 group-hover:scale-105"
                  />
                  {/* Diagonal watermark */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/20">
                    <span className="-rotate-24 rounded bg-black/35 px-2 py-0.5 text-[10px] font-black tracking-wide text-white/90 sm:text-xs">
                      {creditOfficialPhotographer
                        ? `GoDesi.com • ${OFFICIAL_PHOTOGRAPHER.shortCredit}`
                        : "GoDesi.com"}
                    </span>
                  </div>
                  <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-md bg-indigo-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    🔒 HD
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setGateOpen(true)}
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-left text-sm font-semibold text-indigo-800 hover:bg-indigo-100"
            >
              📷 Unlock the full HD photo album (free) →
            </button>
          )}
        </div>
      )}

      {/* Unlock Gate Panel */}
      {!unlocked && gateOpen ? (
        <div className="mt-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                🔓 Unlock Clean HD Photos &amp; Full Album (Free)
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Pick 1 of 2 quick options below — takes 20 seconds and unlocks every photo without watermarks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGateOpen(false)}
              className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-200"
              aria-label="Close unlock panel"
            >
              ✕
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTab("REVIEW");
                setError(null);
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition sm:text-sm ${
                tab === "REVIEW"
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              ⭐ Leave a GoDesi Review
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("SHARE");
                setError(null);
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition sm:text-sm ${
                tab === "SHARE"
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              📲 Share with #GoDesi
            </button>
          </div>

          <form onSubmit={handleUnlock} className="mt-4 space-y-3">
            {tab === "REVIEW" ? (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Your rating
                  </label>
                  <div className="mt-1 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`text-2xl leading-none transition ${
                          star <= rating ? "text-amber-500" : "text-slate-300"
                        }`}
                        aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-slate-600">
                      {rating} / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Quick review for GoDesi.com *
                  </label>
                  <textarea
                    required
                    minLength={10}
                    maxLength={1000}
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What did you love about the event, music, food, or photos?"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <div className="space-y-3 rounded-xl border border-indigo-200 bg-white p-3">
                <p className="text-xs font-semibold text-slate-700">
                  Step 1: Copy the <span className="text-indigo-700">#GoDesi</span> caption or share on WhatsApp / Facebook:
                </p>
                <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                  {hashtagCaption}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={copyCaption}
                    className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                  >
                    {copiedCaption ? "✅ Copied #GoDesi caption!" : "📋 Copy #GoDesi caption"}
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    WhatsApp Share ↗
                  </a>
                  <a
                    href={facebookHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    Facebook Share ↗
                  </a>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Instagram / Facebook post link (optional)
                  </label>
                  <input
                    type="url"
                    value={postUrl}
                    onChange={(e) => setPostUrl(e.target.value)}
                    placeholder="https://instagram.com/p/..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Your name *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="First & last name"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Email {tab === "SHARE" ? "*" : "(optional)"}
                </label>
                <input
                  type="email"
                  required={tab === "SHARE" && !phone.trim()}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Phone / WhatsApp (optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(732) 555-0123"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {error ? (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting
                ? "Unlocking HD photos…"
                : tab === "REVIEW"
                  ? "⭐ Post Review & Unlock HD Photos"
                  : "🔓 Unlock Clean HD Photos"}
            </button>
          </form>
        </div>
      ) : null}
    </section>
  );
}
