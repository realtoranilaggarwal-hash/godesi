/**
 * SSRF-safe, cached RSS / Atom reader for member vlogs, blogs, podcasts,
 * Substack/Medium feeds, and YouTube channels shown on godesi.com/[username].
 */

export type MemberRssItem = {
  title: string;
  link: string;
  publishedAt: string | null;
  thumbnail: string | null;
};

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|::1|\[::1\]|fc00:|fd00:|fe80:|172\.(?:1[6-9]|2\d|3[01])\.)/i;

/** Validates that a user-provided feed URL is a public https:// URL. */
export function isSafeRssUrl(raw: string | null | undefined): boolean {
  if (!raw?.trim()) return false;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:") return false;
    if (url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    if (!host || !host.includes(".")) return false;
    if (PRIVATE_HOST_RE.test(host)) return false;
    if (host.endsWith(".local") || host.endsWith(".internal")) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolves the feed URL for a member: prefers their explicit rssFeedUrl,
 * and falls back to YouTube's public channel RSS feed when they added a
 * youtube.com/channel/UC... URL.
 */
export function resolveMemberFeedUrl({
  rssFeedUrl,
  youtubeUrl,
}: {
  rssFeedUrl?: string | null;
  youtubeUrl?: string | null;
}): string | null {
  if (rssFeedUrl && isSafeRssUrl(rssFeedUrl)) {
    return rssFeedUrl.trim();
  }
  if (youtubeUrl) {
    try {
      const url = new URL(youtubeUrl.trim());
      const host = url.hostname.replace(/^www\./, "").toLowerCase();
      if (host === "youtube.com" || host === "m.youtube.com") {
        const match = url.pathname.match(/^\/channel\/(UC[\w-]{16,})/);
        if (match?.[1]) {
          return `https://www.youtube.com/feeds/videos.xml?channel_id=${match[1]}`;
        }
      }
    } catch {
      // ignore invalid URL
    }
  }
  return null;
}

function decodeXml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function safeHref(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = block.match(re);
  return match?.[1] ? decodeXml(match[1]) : "";
}

function extractAttr(block: string, tag: string, attr: string): string {
  const re = new RegExp(`<${tag}[^>]*\\b${attr}=["']([^"']+)["'][^>]*>`, "i");
  const match = block.match(re);
  return match?.[1] ? decodeXml(match[1]) : "";
}

/** Parses RSS 2.0 (<item>) or Atom (<entry>) XML into normalized items. */
export function parseFeedXml(xml: string, limit = 4): MemberRssItem[] {
  const items: MemberRssItem[] = [];
  const blocks =
    xml.match(/<item\b[\s\S]*?<\/item>/gi) ??
    xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ??
    [];

  for (const block of blocks) {
    const title = extractTag(block, "title");
    const rawLink =
      extractTag(block, "link") || extractAttr(block, "link", "href");
    const link = safeHref(rawLink);
    if (!title || !link) continue;

    const rawDate =
      extractTag(block, "pubDate") ||
      extractTag(block, "published") ||
      extractTag(block, "updated");
    const parsedDate = rawDate ? new Date(rawDate) : null;
    const publishedAt =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : null;

    const rawThumb =
      extractAttr(block, "media:thumbnail", "url") ||
      extractAttr(block, "enclosure", "url");
    const thumbnail = rawThumb ? safeHref(rawThumb) : null;

    items.push({ title, link, publishedAt, thumbnail });
    if (items.length >= limit) break;
  }
  return items;
}

/** Fetches and parses a public RSS/Atom feed with 1-hour cache and 4s timeout. */
export async function fetchMemberRssItems(
  feedUrl: string,
  limit = 4,
): Promise<MemberRssItem[]> {
  if (!isSafeRssUrl(feedUrl)) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(feedUrl, {
      signal: controller.signal,
      headers: {
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
        "User-Agent": "GoDesiProfileFeed/1.0 (+https://godesi.com)",
      },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const text = (await res.text()).slice(0, 250_000);
    return parseFeedXml(text, limit);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
