import { NextResponse, type NextRequest } from "next/server";

const MAX_BYTES = 5 * 1024 * 1024;
const UPSTREAM_TIMEOUT_MS = 5000;

const BLOCKED_HOSTS =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?)/i;

/**
 * Streams a remote image through Godesi. News publishers often refuse
 * hot-linked requests or answer with an HTML error page, which the browser then
 * blocks — fetching server-side and re-serving the bytes keeps the thumbnails.
 */
export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("u");
  if (!target) return new NextResponse("missing url", { status: 400 });

  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return new NextResponse("bad url", { status: 400 });
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return new NextResponse("bad protocol", { status: 400 });
  }
  if (BLOCKED_HOSTS.test(url.hostname)) {
    return new NextResponse("blocked host", { status: 400 });
  }

  try {
    const upstream = await fetch(url, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; GodesiBot/1.0; +https://godesi.com)",
        accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        referer: `${url.protocol}//${url.host}/`,
      },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      next: { revalidate: 86400 },
    });

    if (!upstream.ok || !upstream.body) {
      const status =
        upstream.status === 404 || upstream.status === 410 ? 404 : 502;
      return new NextResponse("upstream error", {
        status,
        headers: { "cache-control": "public, max-age=300" },
      });
    }

    // Only thumbnails: anything else would turn this into a free relay for any file.
    if (Number(upstream.headers.get("content-length") ?? 0) > MAX_BYTES) {
      return new NextResponse("image too large", { status: 413 });
    }
    const bytes = await readCapped(upstream.body, MAX_BYTES);
    if (!bytes) return new NextResponse("image too large", { status: 413 });
    const declared = (upstream.headers.get("content-type") ?? "").toLowerCase();
    const generic = declared === "" || declared.startsWith("application/octet-stream");
    const type = declared.startsWith("image/") || generic ? rasterType(bytes) : null;
    if (!type) return new NextResponse("not an image", { status: 415 });

    return new NextResponse(bytes, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=86400, s-maxage=604800",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'",
      },
    });
  } catch {
    return new NextResponse("fetch failed", { status: 502 });
  }
}

async function readCapped(body: ReadableStream<Uint8Array>, max: number) {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.byteLength;
  }
  return out;
}

/** Media type from the file's magic bytes; null for anything that isn't a raster image. */
function rasterType(b: Uint8Array) {
  const ascii = (from: number, to: number) => String.fromCharCode(...Array.from(b.subarray(from, to)));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (ascii(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (ascii(0, 4) === "GIF8") return "image/gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  // AVIF: an ISO-BMFF "ftyp" box whose major or compatible brands include avif/avis.
  if (ascii(4, 8) === "ftyp" && /avi[fs]/.test(ascii(8, Math.min(b[3], 64)))) return "image/avif";
  return null;
}
