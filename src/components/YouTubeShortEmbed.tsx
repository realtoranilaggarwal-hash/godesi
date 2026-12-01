"use client";

import { useState } from "react";

/**
 * Click-to-play YouTube Short card. Loads nothing from YouTube until the
 * visitor taps Play, then uses youtube-nocookie.com so cookie opt-out is
 * respected.
 */
export function YouTubeShortEmbed({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="aspect-[9/16] overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-sm">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play video: ${title}`}
      className="group relative flex aspect-[9/16] w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 p-6 text-center text-white shadow-sm transition hover:brightness-110"
    >
      <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-200">
        GoDesi.com Video
      </span>
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 text-2xl text-white shadow-lg transition group-hover:scale-105">
        ▶
      </span>
      <span className="text-base font-black leading-snug">{title}</span>
      <span className="text-xs text-slate-300">
        Tap to play (loads YouTube privacy-enhanced player)
      </span>
    </button>
  );
}
