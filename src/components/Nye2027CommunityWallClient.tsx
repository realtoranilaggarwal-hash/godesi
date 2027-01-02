"use client";

import { useState } from "react";
import Link from "next/link";

export interface NyeShoutoutItem {
  id: string;
  authorName: string;
  comment: string;
  rating: number;
  removable?: boolean;
  createdAt: string;
}

export interface NyeYoutubeItem {
  id: string;
  videoId: string;
  caption: string;
  authorName: string;
  createdAt: string;
}

export function Nye2027CommunityWallClient({
  isLoggedIn,
  isAdmin,
  initialShoutouts,
  initialVideos,
}: {
  isLoggedIn: boolean;
  isAdmin: boolean;
  initialShoutouts: NyeShoutoutItem[];
  initialVideos: NyeYoutubeItem[];
}) {
  const [shoutouts, setShoutouts] = useState<NyeShoutoutItem[]>(initialShoutouts);
  const [videos, setVideos] = useState<NyeYoutubeItem[]>(initialVideos);

  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(5);
  const [postingShoutout, setPostingShoutout] = useState(false);
  const [shoutoutError, setShoutoutError] = useState<string | null>(null);

  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [postingVideo, setPostingVideo] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  const submitShoutout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostingShoutout(true);
    setShoutoutError(null);
    try {
      const res = await fetch("/api/photos/nye-2027/wall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "shoutout", message, rating }),
      });
      const data = (await res.json()) as { shoutout?: NyeShoutoutItem; error?: string };
      if (!res.ok || !data.shoutout) {
        setShoutoutError(data.error || "Could not post your message.");
        return;
      }
      setShoutouts((prev) => [{ ...data.shoutout!, removable: true }, ...prev]);
      setMessage("");
    } catch {
      setShoutoutError("Network error — please try again.");
    } finally {
      setPostingShoutout(false);
    }
  };

  const submitVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostingVideo(true);
    setVideoError(null);
    try {
      const res = await fetch("/api/photos/nye-2027/wall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "youtube", youtubeUrl, caption }),
      });
      const data = (await res.json()) as { video?: NyeYoutubeItem; error?: string };
      if (!res.ok || !data.video) {
        setVideoError(data.error || "Could not add that YouTube link.");
        return;
      }
      setVideos((prev) => [data.video!, ...prev]);
      setYoutubeUrl("");
      setCaption("");
    } catch {
      setVideoError("Network error — please try again.");
    } finally {
      setPostingVideo(false);
    }
  };

  const handleRemove = async (type: "youtube" | "shoutout", id: string) => {
    const res = await fetch(
      `/api/photos/nye-2027/wall?type=${type}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
    if (!res.ok) return;
    if (type === "youtube") {
      setVideos((prev) => prev.filter((v) => v.id !== id));
    } else {
      setShoutouts((prev) => prev.filter((s) => s.id !== id));
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Live YouTube Videos & Shorts Wall */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <p className="text-xs font-black uppercase tracking-wider text-rose-600">
          🎬 Live YouTube Videos &amp; Shorts Wall
        </p>
        <h2 className="mt-1 text-xl font-black text-slate-950">
          Share &amp; Watch NYE 2027 Party Clips
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Uploaded a YouTube Short or party video? Paste the YouTube link below and it will appear live right here on GoDesi.com!
        </p>

        {isLoggedIn ? (
          <form onSubmit={submitVideo} className="mt-4 space-y-2.5">
            <input
              type="url"
              required
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="Paste YouTube or YouTube Shorts URL (e.g. https://youtube.com/shorts/...)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                maxLength={140}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Optional caption (e.g. Midnight countdown dance floor!)"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={postingVideo}
                className="shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {postingVideo ? "Adding..." : "Post Video"}
              </button>
            </div>
            {videoError ? (
              <p className="text-xs font-semibold text-rose-600">{videoError}</p>
            ) : null}
          </form>
        ) : (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <Link href="/login?next=/photos/nye-2027" className="font-bold text-indigo-600 underline">
              Log in to GoDesi.com
            </Link>{" "}
            to add your NYE 2027 YouTube video or Short to the live wall.
          </div>
        )}

        <div className="mt-5 space-y-4">
          {videos.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              No YouTube clips posted yet — be the first to share a NYE 2027 video or Short!
            </p>
          ) : (
            videos.map((v) => (
              <div
                key={v.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
              >
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${v.videoId}`}
                    title={v.caption || `NYE 2027 Video by ${v.authorName}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-xs">
                  <span className="min-w-0 flex-1 break-words font-semibold text-slate-800">
                    {v.caption || "NYE 2027 Party Clip"}
                  </span>
                  <div className="flex min-w-0 max-w-full shrink-0 items-center gap-2">
                    <span className="max-w-[140px] truncate text-slate-500">
                      — {v.authorName}
                    </span>
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => handleRemove("youtube", v.id)}
                        className="shrink-0 font-bold text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Live Guest Shoutout & Memory Wall */}
      <section
        id="guest-feedback-wall"
        className="scroll-mt-20 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <p className="text-xs font-black uppercase tracking-wider text-indigo-600">
          💬 Live Guest Shoutouts &amp; Memories
        </p>
        <h2 className="mt-1 text-xl font-black text-slate-950">
          What Guests Are Saying About NYE 2027
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Drop a quick shoutout, thank-you, or favorite memory from last night — posts appear live in real time!
        </p>

        {isLoggedIn ? (
          <form onSubmit={submitShoutout} className="mt-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-sm">
              <span className="text-xs font-semibold text-slate-600">Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`text-lg leading-none ${
                    star <= rating ? "text-amber-400" : "text-slate-300"
                  }`}
                  aria-label={`${star} star${star === 1 ? "" : "s"}`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              required
              rows={2}
              maxLength={400}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share your favorite moment from the Grand New Year's Eve Party 2027..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              {shoutoutError ? (
                <p className="text-xs font-semibold text-rose-600">{shoutoutError}</p>
              ) : (
                <span className="text-[11px] text-slate-400">Appears live immediately</span>
              )}
              <button
                type="submit"
                disabled={postingShoutout}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {postingShoutout ? "Posting..." : "Post Shoutout"}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <Link href="/login?next=/photos/nye-2027" className="font-bold text-indigo-600 underline">
              Log in to GoDesi.com
            </Link>{" "}
            to post a live shoutout or party memory.
          </div>
        )}

        <div className="mt-5 max-h-[480px] space-y-3 overflow-y-auto pr-1">
          {shoutouts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              Be the first guest to drop a NYE 2027 shoutout!
            </p>
          ) : (
            shoutouts.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900">
                    {item.authorName}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-amber-500">
                      {"★".repeat(Math.max(1, Math.min(5, item.rating)))}
                    </span>
                    {isAdmin && item.removable ? (
                      <button
                        type="button"
                        onClick={() => handleRemove("shoutout", item.id)}
                        className="text-[11px] font-bold text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {item.comment}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
