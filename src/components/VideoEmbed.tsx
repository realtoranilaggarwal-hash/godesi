import { isDirectVideoUrl, videoEmbedUrl } from "@/lib/video";

/** Responsive YouTube/Vimeo/Google Drive iframe or direct MP4 player; renders nothing for unsupported links. */
export function VideoEmbed({ url, title }: { url: string | null; title: string }) {
  if (url && isDirectVideoUrl(url)) {
    return (
      <div className="flex items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-black">
        <video
          src={url.trim()}
          controls
          playsInline
          preload="metadata"
          aria-label={title}
          className="max-h-[460px] w-full object-contain"
        />
      </div>
    );
  }

  const src = videoEmbedUrl(url);
  if (!src) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
      <div className="relative aspect-video">
        <iframe
          src={src}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
}
