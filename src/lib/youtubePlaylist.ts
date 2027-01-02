import { cachedQuery } from "@/lib/cache";

/**
 * A member pastes a public YouTube playlist link and the playlist plays on
 * their card through YouTube's own playlist embed, which carries every video.
 * For the tile strip we read YouTube's Atom feed per playlist (no API key; it
 * lists the newest 15) once a day, falling back to the public playlist page
 * when the feed is down (it has returned 404 for every playlist at times). Only successful reads are cached, so a
 * blocked or slow feed is retried on the next visit rather than kept for a day.
 */

const HOSTS = ["youtube.com", "m.youtube.com", "youtu.be", "music.youtube.com"];

export function playlistId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:") return null;
    if (!HOSTS.includes(url.hostname.replace(/^www\./, "").toLowerCase()))
      return null;
    const id = url.searchParams.get("list");
    return id && /^[\w-]{10,}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function isPlaylistLink(url: string) {
  return playlistId(url) !== null;
}

const CHANNEL_PATH =
  /^\/(?:channel\/(UC[\w-]{22})|@[\w.-]+|c\/[\w.-]+|user\/[\w.-]+)(?:\/|$)/;

/**
 * A channel link becomes its "Uploads" playlist (channel id UC… → UU…), so
 * every video the channel posts shows without the member building a playlist.
 * @handle, /c/ and /user/ links are looked up on YouTube once, at save time.
 * Anything else comes back unchanged for the usual playlist check.
 */
export async function channelToPlaylistLink(raw: string): Promise<string> {
  const value = raw.trim();
  if (!value || playlistId(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return value;
  }
  if (!HOSTS.includes(url.hostname.replace(/^www\./, "").toLowerCase()))
    return value;
  const match = url.pathname.match(CHANNEL_PATH);
  if (!match) return value;

  let channelId: string | null = match[1] ?? null;
  if (!channelId) {
    try {
      const page = await fetch(`https://www.youtube.com${url.pathname}`, {
        headers: { "accept-language": "en" },
        signal: AbortSignal.timeout(8000),
      });
      const html = page.ok ? await page.text() : "";
      channelId =
        html.match(/"externalId":"(UC[\w-]{22})"/)?.[1] ??
        html.match(/youtube\.com\/channel\/(UC[\w-]{22})/)?.[1] ??
        null;
    } catch {
      return value;
    }
  }
  return channelId ? playlistPageUrl(`UU${channelId.slice(2)}`) : value;
}

/** Rewrites a pasted channel link in the form to its uploads playlist. */
export async function resolvePlaylistField(formData: FormData) {
  const raw = formData.get("playlistUrl");
  if (typeof raw === "string" && raw.trim()) {
    formData.set("playlistUrl", await channelToPlaylistLink(raw));
  }
}

/** GoDesi's own playlists on its YouTube channel, shown on the matching pages. */
export const GODESI_PLAYLISTS = {
  events: "https://www.youtube.com/playlist?list=PLSz2CYeFN8bs",
  astrology: "https://www.youtube.com/playlist?list=PLVYb7eXhvoXM",
  festivals: "https://www.youtube.com/playlist?list=PLVeaBJwvIpiM",
  marketing: "https://www.youtube.com/playlist?list=PLY5LTx5nCX406Iv4g9vr8byyiiJYukbUR",
  advertise: "https://www.youtube.com/playlist?list=PLJ0lK4_N1j3M",
  nyeDance: "https://www.youtube.com/playlist?list=PLflK1ThyS4P8",
  eventMarketing: "https://youtube.com/playlist?list=PLLLlLYMtgk8Y&si=u6J30Qbi8cRko54t",
};

/** The events playlist is mostly NYE 2027 party videos: show it only until the party night ends (midnight Eastern, Jan 1). */
const NYE_2027_VIDEOS_END = Date.parse("2027-01-01T05:00:00Z");

export function nyeVideosLive(now = Date.now()) {
  return now < NYE_2027_VIDEOS_END;
}

export function playlistPageUrl(id: string) {
  return `https://www.youtube.com/playlist?list=${id}`;
}

/** Embed that plays the whole playlist, with YouTube's own list drawer. */
export function playlistEmbedUrl(id: string) {
  return `https://www.youtube-nocookie.com/embed/videoseries?list=${id}`;
}

/** How many videos the feed lists; the embed player still has all of them. */
export const FEED_LIMIT = 15;

export type PlaylistVideo = { id: string; title: string; thumbnail: string };
export type PlaylistPreview = { title: string | null; videos: PlaylistVideo[] };

const ENTRY = /<entry>([\s\S]*?)<\/entry>/g;

async function readPlaylist(id: string): Promise<PlaylistPreview> {
  try {
    return await readPlaylistFeed(id);
  } catch (feedError) {
    const fromPage = await readPlaylistPage(id).catch(() => null);
    if (fromPage?.videos.length) return fromPage;
    throw feedError;
  }
}

async function readPlaylistFeed(id: string): Promise<PlaylistPreview> {
  const response = await fetch(
    `https://www.youtube.com/feeds/videos.xml?playlist_id=${id}`,
    { signal: AbortSignal.timeout(8000) },
  );
  if (!response.ok) throw new Error(`playlist feed ${response.status}`);

  const xml = await response.text();
  const title = xml.match(/<title>([^<]*)<\/title>/)?.[1] ?? null;

  const videos: PlaylistVideo[] = [];
  for (const [, entry] of Array.from(xml.matchAll(ENTRY))) {
    const videoId = entry.match(/<yt:videoId>([\w-]+)<\/yt:videoId>/)?.[1];
    if (!videoId) continue;
    videos.push({
      id: videoId,
      title: decodeEntities(entry.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    });
  }

  return { title: title ? decodeEntities(title) : null, videos };
}

const PAGE_ENTRY = /"playlistVideoRenderer":\{"videoId":"([\w-]{11})"/g;

/** Same preview read from the playlist page's embedded data, playable videos only. */
async function readPlaylistPage(id: string): Promise<PlaylistPreview> {
  const response = await fetch(playlistPageUrl(id), {
    headers: { "accept-language": "en" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`playlist page ${response.status}`);
  const html = await response.text();

  const title = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1];
  const starts = Array.from(html.matchAll(PAGE_ENTRY));
  const videos: PlaylistVideo[] = [];
  const seen = new Set<string>();
  starts.forEach((match, i) => {
    const videoId = match[1];
    const chunk = html.slice(match.index, starts[i + 1]?.index ?? undefined);
    if (seen.has(videoId) || chunk.includes('"isPlayable":false')) return;
    const raw = chunk.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1];
    if (!raw) return;
    seen.add(videoId);
    videos.push({
      id: videoId,
      title: unescapeJson(raw),
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    });
  });

  return {
    title: title ? decodeEntities(title) : null,
    videos: videos.slice(0, FEED_LIMIT),
  };
}

function unescapeJson(value: string) {
  try {
    return JSON.parse(`"${value}"`) as string;
  } catch {
    return value;
  }
}

function decodeEntities(value: string) {
  return value
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const cachedPlaylist = cachedQuery(
  "youtube-playlist",
  60 * 60 * 24,
  (id: string): Promise<PlaylistPreview> => readPlaylist(id),
);

/** Cached for a day on success; a failed read returns empty and is not cached. */
export async function playlistPreview(id: string): Promise<PlaylistPreview> {
  try {
    return await cachedPlaylist(id);
  } catch {
    return { title: null, videos: [] };
  }
}
