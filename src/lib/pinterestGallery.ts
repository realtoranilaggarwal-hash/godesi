import { cachedQuery } from "@/lib/cache";

/**
 * Premium businesses can pull photos from a public Pinterest profile or board
 * into a live photo grid on their GoDesi page. We read Pinterest's public RSS
 * feed once a day and display images directly from i.pinimg.com, so nothing
 * lands on GoDesi storage.
 */

const PINTEREST_HOST =
  /^(?:(?:www|[a-z]{2})\.)?pinterest\.(?:com|co\.uk|ca|de|fr|es|it|jp|kr|pt|at|ch|cl|dk|ie|nl|nz|ph|se|in|com\.au|com\.mx)$/;

const RESERVED_SEGMENTS = new Set([
  "pin",
  "search",
  "ideas",
  "topics",
  "settings",
  "business",
  "login",
  "signup",
  "today",
  "explore",
  "_",
  "about",
  "categories",
]);

const SAFE_SEGMENT = /^[A-Za-z0-9._-]{1,80}$/;

function parsePinterestSegments(raw: string): { username: string; board?: string } | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return null;
    if (!PINTEREST_HOST.test(parsed.hostname.toLowerCase())) return null;
    const segments = parsed.pathname
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length < 1 || segments.length > 2) return null;
    const [username, board] = segments;
    if (RESERVED_SEGMENTS.has(username.toLowerCase())) return null;
    if (!SAFE_SEGMENT.test(username)) return null;
    if (board) {
      if (board.toLowerCase() === "_saved" || board.toLowerCase() === "_created") {
        return { username };
      }
      if (!SAFE_SEGMENT.test(board)) return null;
      return { username, board };
    }
    return { username };
  } catch {
    return null;
  }
}

export function isPinterestGalleryLink(url: string | null | undefined): boolean {
  if (!url) return false;
  return parsePinterestSegments(url) !== null;
}

export function pinterestFeedUrl(url: string): string | null {
  const segs = parsePinterestSegments(url);
  if (!segs) return null;
  if (segs.board) {
    return `https://www.pinterest.com/${encodeURIComponent(segs.username)}/${encodeURIComponent(segs.board)}.rss`;
  }
  return `https://www.pinterest.com/${encodeURIComponent(segs.username)}/feed.rss`;
}

export type PinterestPinItem = {
  image: string;
  link: string;
  title: string;
};

export type PinterestGalleryPreview = {
  items: PinterestPinItem[];
  title: string | null;
};

const AGENT = "Mozilla/5.0 (compatible; GodesiBot/1.0; +https://godesi.com)";

function decodeEntities(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

async function readPinterestGallery(url: string): Promise<PinterestGalleryPreview> {
  const feedUrl = pinterestFeedUrl(url);
  if (!feedUrl) return { items: [], title: null };

  const response = await fetch(feedUrl, {
    headers: { "User-Agent": AGENT, Accept: "application/rss+xml, application/xml, text/xml" },
    redirect: "manual",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return { items: [], title: null };

  const xml = await response.text();
  const channelTitleMatch = xml.match(/<channel>[\s\S]*?<title>([\s\S]*?)<\/title>/i);
  const channelTitle = channelTitleMatch ? decodeEntities(channelTitleMatch[1]) : null;

  const items: PinterestPinItem[] = [];
  const seen = new Set<string>();
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const imgMatch = block.match(/https:\/\/i\.pinimg\.com\/[^\s"'<>]+?\.(?:jpg|jpeg|png|webp)/i);
    if (!imgMatch) continue;
    const rawImg = imgMatch[0];
    // Upgrade 236x RSS thumbnails to crisp 736x pin images.
    const image = rawImg.replace(/\/236x\//, "/736x/");
    if (seen.has(image)) continue;
    seen.add(image);

    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const rawLink = linkMatch ? decodeEntities(linkMatch[1]) : "";
    const link = /^https:\/\/(?:www\.)?pinterest\.com\//i.test(rawLink) ? rawLink : url;

    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeEntities(titleMatch[1]) : "";

    items.push({ image, link, title });
    if (items.length >= 48) break;
  }

  return { items, title: channelTitle };
}

const cachedPinterestGallery = cachedQuery(
  "pinterest-gallery",
  60 * 60 * 24,
  async (url: string): Promise<PinterestGalleryPreview> => {
    try {
      return await readPinterestGallery(url);
    } catch {
      return { items: [], title: null };
    }
  },
);

/** Cached for 24h so Pinterest pins load fast without hitting Pinterest on every visit. */
export function pinterestGalleryPreview(url: string) {
  return cachedPinterestGallery(url);
}
