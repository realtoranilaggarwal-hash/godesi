import { createHash } from "crypto";
import { unstable_cache } from "next/cache";

export function getDrivePhotoToken(id: string): string {
  return createHash("sha256").update(`godesi-photo:${id}`).digest("hex").slice(0, 16);
}

export interface DrivePhoto {
  id: string;
  name: string;
  thumbUrl: string;
  fullUrl: string;
  downloadUrl: string;
}

async function fetchDriveFolderPhotos(folderId: string): Promise<DrivePhoto[]> {
  try {
    const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#grid`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const seen = new Set<string>();
    const photos: DrivePhoto[] = [];
    const entryRe =
      /<a[^>]+href="https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)\/view[^"]*"[^>]*>[\s\S]*?<div class="flip-entry-title">([^<]+)<\/div>/g;
    let match: RegExpExecArray | null;
    while ((match = entryRe.exec(html)) !== null) {
      const id = match[1];
      const name = match[2].trim();
      if (seen.has(id)) continue;
      if (!/\.(jpe?g|png|webp)$/i.test(name)) continue;
      seen.add(id);
      photos.push({
        id,
        name,
        thumbUrl: `https://lh3.googleusercontent.com/d/${id}=w600`,
        fullUrl: `https://lh3.googleusercontent.com/d/${id}=w1800`,
        downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      });
    }
    if (photos.length === 0) {
      const idRe = /https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)\/view/g;
      let idx = 1;
      while ((match = idRe.exec(html)) !== null) {
        const id = match[1];
        if (seen.has(id)) continue;
        seen.add(id);
        photos.push({
          id,
          name: `NYE-2027-Photo-${idx++}.jpg`,
          thumbUrl: `https://lh3.googleusercontent.com/d/${id}=w600`,
          fullUrl: `https://lh3.googleusercontent.com/d/${id}=w1800`,
          downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
        });
      }
    }
    return photos;
  } catch {
    return [];
  }
}

export const getDriveFolderPhotos = unstable_cache(
  fetchDriveFolderPhotos,
  ["google-drive-folder-photos-v1"],
  { revalidate: 3600 },
);
