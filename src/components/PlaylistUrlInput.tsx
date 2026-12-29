"use client";

import { useEffect, useRef } from "react";
import { isSupportedPlaylistUrl } from "@/lib/video";

function validate(input: HTMLInputElement | null) {
  if (!input) return;
  const val = input.value.trim();
  input.setCustomValidity(
    !val || isSupportedPlaylistUrl(val)
      ? ""
      : "Must be a YouTube playlist link (containing list=...).",
  );
}

export function PlaylistUrlInput({
  defaultValue,
  className,
}: {
  defaultValue: string;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    validate(ref.current);
  }, [defaultValue]);

  return (
    <input
      ref={ref}
      name="playlistUrl"
      defaultValue={defaultValue}
      placeholder="Playlist URL (YouTube)"
      className={className}
      onChange={(e) => validate(e.currentTarget)}
    />
  );
}
