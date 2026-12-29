/**
 * Direct MP4/WebM video hosted on GoDesi (`/videos/...`) or our Vercel Blob CDN.
 */
export function isDirectVideoUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (/^\/videos\/[\w./-]+\.(?:mp4|webm|mov)$/i.test(trimmed)) return true;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    return (
      url.protocol === "https:" &&
      (host === "godesi.com" || host.endsWith(".public.blob.vercel-storage.com")) &&
      /\.(?:mp4|webm|mov)$/i.test(url.pathname)
    );
  } catch {
    return false;
  }
}

/**
 * Turns a pasted YouTube, Vimeo, or Google Drive link into a privacy-friendly embed URL.
 * Anything we do not recognise returns null, so callers fall back to a plain link.
 */
export function videoEmbedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;

  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();

  if (host === "youtu.be") {
    const id = url.pathname.slice(1);
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }

  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const list = url.searchParams.get("list");
    if (!url.searchParams.get("v") && list && /^[\w-]{10,}$/.test(list)) {
      return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`;
    }
    const channel = url.pathname.match(/^\/channel\/(UC[\w-]{22})\/live\/?$/)?.[1];
    if (channel) {
      return `https://www.youtube-nocookie.com/embed/live_stream?channel=${channel}`;
    }
    const id =
      url.searchParams.get("v") ??
      url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]+)/)?.[1] ??
      null;
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }

  if (host === "vimeo.com") {
    const id = url.pathname.match(/\/(\d+)/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  if (host === "player.vimeo.com") {
    const id = url.pathname.match(/\/video\/(\d+)/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  if (host === "drive.google.com") {
    const id = url.pathname.match(/^\/file\/d\/([\w-]{10,})(?:\/|$)/)?.[1];
    return id ? `https://drive.google.com/file/d/${id}/preview` : null;
  }

  return null;
}

export function isSupportedVideoUrl(raw: string) {
  return videoEmbedUrl(raw) !== null;
}

/**
 * Turns a pasted YouTube playlist link (including watch links copied during
 * playlist playback, with both `v` and `list`) into a `videoseries` embed URL.
 * Returns null for standalone videos or non-YouTube URLs.
 */
export function playlistEmbedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;

  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (
    host !== "youtube.com" &&
    host !== "m.youtube.com" &&
    host !== "youtube-nocookie.com" &&
    host !== "youtu.be"
  ) {
    return null;
  }

  const list = url.searchParams.get("list");
  if (!list || !/^[\w-]{10,}$/.test(list)) return null;
  return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`;
}

export function isSupportedPlaylistUrl(raw: string) {
  return playlistEmbedUrl(raw) !== null;
}
