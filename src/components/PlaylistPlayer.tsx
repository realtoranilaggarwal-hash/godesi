"use client";

import { useState } from "react";
import { playlistEmbedUrl, type PlaylistVideo } from "@/lib/youtubePlaylist";

/**
 * YouTube's playlist player on top — it carries every video in the playlist
 * with its own list drawer — and, when the feed could be read, the newest
 * videos as tiles below; tap a tile to jump the player to that video.
 */
export function PlaylistPlayer({
  playlistId,
  videos,
  owner,
  compact = false,
  limited = false,
}: {
  playlistId: string;
  videos: PlaylistVideo[];
  owner: string;
  compact?: boolean;
  /** Free plan: play only the tiles shown, without YouTube's playlist queue. */
  limited?: boolean;
}) {
  const [picked, setPicked] = useState<PlaylistVideo | null>(null);
  // Start on the newest public video: the bare playlist embed shows "Video
  // unavailable" when the playlist's first entry is private or removed.
  const current = picked ?? videos[0] ?? null;

  const src = current
    ? `https://www.youtube-nocookie.com/embed/${current.id}${limited ? "?rel=0" : `?list=${playlistId}`}`
    : playlistEmbedUrl(playlistId);

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
        <div className="relative aspect-video">
          <iframe
            key={src}
            src={src}
            title={current?.title || `${owner} playlist`}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        </div>
      </div>
      {videos.length ? (
        <div
          className={
            compact
              ? "grid grid-cols-3 gap-2"
              : "grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5"
          }
        >
          {videos.map((video) => (
            <button
              key={video.id}
              type="button"
              onClick={() => setPicked(video)}
              title={video.title}
              className={`overflow-hidden rounded-xl border-2 bg-slate-100 text-left transition hover:-translate-y-0.5 ${
                video.id === current?.id
                  ? "border-indigo-500"
                  : "border-transparent"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={video.thumbnail}
                alt={video.title}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
              <span className="line-clamp-2 px-1.5 py-1 text-[11px] font-semibold leading-tight text-slate-700">
                {video.title}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
