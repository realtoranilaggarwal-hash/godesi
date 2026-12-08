"use client";

import { useEffect, useRef } from "react";

/**
 * Counts one impression per banner per page view, from the browser. `media`
 * limits it to screens where that copy is shown (CSS-hidden twins skip it),
 * and a banner a rail trimmed away (FitBeside) is not counted either.
 */
export function BannerImpression({
  id,
  media,
}: {
  id: string;
  media?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (media && !window.matchMedia(media).matches) return;
    let frame = requestAnimationFrame(() => {
      // Second frame: rails fit themselves in the first one.
      frame = requestAnimationFrame(() => {
        const marker = ref.current;
        if (marker && marker.offsetParent === null && !marker.checkVisibility?.())
          return;
        const body = JSON.stringify({ id });
        if (navigator.sendBeacon) {
          navigator.sendBeacon(
            "/api/banners/impression",
            new Blob([body], { type: "application/json" }),
          );
          return;
        }
        void fetch("/api/banners/impression", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [id, media]);

  return <span ref={ref} aria-hidden className="block h-0 w-0" />;
}
