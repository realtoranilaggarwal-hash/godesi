import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Doorway domains render a single GoDesi hub at `/` while non-root paths
 * redirect to https://godesi.com so logins, Stripe checkout, and SEO rankings
 * stay unified on one canonical host instead of splitting across duplicates.
 */
const DOORWAY_ROUTES: Record<
  string,
  { root: string; sitemap?: string; robots?: string }
> = {
  "oaktreebazaar.com": {
    root: "/bazaar",
    sitemap: "/bazaar-sitemap.xml",
    robots: "/bazaar-robots.txt",
  },
  "www.oaktreebazaar.com": {
    root: "/bazaar",
    sitemap: "/bazaar-sitemap.xml",
    robots: "/bazaar-robots.txt",
  },
  "jhoomio.com": { root: "/farmaish" },
  "www.jhoomio.com": { root: "/farmaish" },
  "bestsingerawards.com": { root: "/farmaish/awards" },
  "www.bestsingerawards.com": { root: "/farmaish/awards" },
};

export function middleware(req: NextRequest) {
  // Host header, not nextUrl.hostname: locally and on some proxies the parsed
  // URL keeps the server name instead of the host the visitor asked for.
  const host = (req.headers.get("host") ?? "").toLowerCase().split(":")[0];
  const doorway = DOORWAY_ROUTES[host];
  if (!doorway) return NextResponse.next();

  const path = req.nextUrl.pathname;
  if (path === "/") {
    const dest = new URL(doorway.root, req.url);
    dest.search = req.nextUrl.search;
    return NextResponse.rewrite(dest);
  }
  if (path === "/sitemap.xml" && doorway.sitemap)
    return NextResponse.rewrite(new URL(doorway.sitemap, req.url));
  if (path === "/robots.txt" && doorway.robots)
    return NextResponse.rewrite(new URL(doorway.robots, req.url));

  // Bundled assets and real files must load for the rewritten page. The
  // extension list — not any dot — is what marks a file, so app routes like
  // /feed.xml and /news/rss.xml still redirect instead of mirroring GoDesi
  // feeds on this domain.
  if (
    path.startsWith("/_next") ||
    path === "/api/page-views" ||
    /\.(ico|png|jpe?g|gif|webp|avif|svg|woff2?|ttf|otf|css|m?js|map|txt|webmanifest|mp3|mp4|webm|pdf|html?|json)$/i.test(
      path,
    )
  )
    return NextResponse.next();

  return NextResponse.redirect(
    `https://godesi.com${path}${req.nextUrl.search}`,
    307,
  );
}

export const config = { matcher: "/:path*" };
