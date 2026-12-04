"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

/**
 * A sideways-scrolling row that moves one card at a time on its own and
 * loops back to the start; it holds still while a visitor points at it, has
 * a card focused, or has just touched it.
 */
export function AutoScrollRow({
  children,
  className,
  intervalMs = 3000,
}: {
  children: ReactNode;
  className?: string;
  intervalMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const hovering = useRef(false);
  const holdUntil = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const row = ref.current;
      if (
        !row ||
        document.hidden ||
        hovering.current ||
        row.contains(document.activeElement) ||
        Date.now() < holdUntil.current
      )
        return;
      if (row.scrollWidth <= row.clientWidth + 4) return;
      if (row.scrollLeft + row.clientWidth >= row.scrollWidth - 4) {
        row.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      const first = row.firstElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      row.scrollBy({
        left: first ? first.offsetWidth + gap : row.clientWidth,
        behavior: "smooth",
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  const hover = (on: boolean) => (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") hovering.current = on;
  };

  return (
    <div
      ref={ref}
      className={className}
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      onTouchStart={() => {
        holdUntil.current = Date.now() + 8000;
      }}
    >
      {children}
    </div>
  );
}
