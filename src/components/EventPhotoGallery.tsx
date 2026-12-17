import { cookies } from "next/headers";
import { albumPreview, albumThumb, isAlbumLink } from "@/lib/photoAlbum";
import { photoUnlockCookieName, verifyPhotoUnlockToken } from "@/lib/photoUnlock";
import { EventPhotoGalleryClient } from "@/components/EventPhotoGalleryClient";

/**
 * Server wrapper for event photo galleries.
 * Keeps the raw Google Photos album URL off the page until the visitor unlocks
 * clean HD downloads (via a verified GoDesi review or #GoDesi share).
 */
export async function EventPhotoGallery({
  eventId,
  eventSlug,
  eventTitle,
  url,
  heading = "Event photos",
  limit = 9,
  bypassGate = false,
  creditOfficialPhotographer = false,
}: {
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  url: string | null;
  heading?: string;
  limit?: number;
  bypassGate?: boolean;
  creditOfficialPhotographer?: boolean;
}) {
  if (!url || !isAlbumLink(url)) return null;

  const cookieStore = cookies();
  const unlockCookie = cookieStore.get(photoUnlockCookieName(eventId))?.value;
  const isUnlocked = bypassGate || verifyPhotoUnlockToken(eventId, unlockCookie);

  const { images, title } = await albumPreview(url);

  const previewThumbs = images.slice(0, limit).map((img) => albumThumb(img, 360, 360, false));
  const unlockedImages = isUnlocked
    ? images.slice(0, 24).map((img) => ({
        thumb: albumThumb(img, 500, 500, false),
        hd: albumThumb(img, 2400, 2400, false),
      }))
    : [];

  return (
    <EventPhotoGalleryClient
      eventSlug={eventSlug}
      eventTitle={eventTitle}
      heading={heading}
      albumTitle={title}
      totalCount={images.length}
      previewThumbs={previewThumbs}
      initialUnlocked={isUnlocked}
      initialAlbumUrl={isUnlocked ? url : null}
      initialHdImages={unlockedImages}
      creditOfficialPhotographer={creditOfficialPhotographer}
    />
  );
}
