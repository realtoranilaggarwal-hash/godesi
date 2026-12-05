"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Shrinks a true-size poster to fit the column on screen; print CSS undoes the scale. */
export function PosterPreview({ widthPx, heightPx, children }: { widthPx: number; heightPx: number; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const update = () => setScale(element.clientWidth / widthPx);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [widthPx]);

  return (
    <div ref={frame} className="poster-frame w-full overflow-hidden rounded-lg shadow-lg" style={{ height: heightPx * scale }}>
      <div className="poster-sheet" style={{ width: widthPx, height: heightPx, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  );
}
