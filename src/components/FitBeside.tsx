"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Direct children, with nested rails (`<aside>`, `[data-fit-group]`) opened up. */
function fitItems(root: Element): HTMLElement[] {
  return Array.from(root.children).flatMap((child) =>
    child.matches("aside, [data-fit-group]")
      ? fitItems(child)
      : [child as HTMLElement],
  );
}

/**
 * A side rail that never runs past the page column beside it (its previous
 * sibling, in a flex row with `items-start`): blocks that would stick out below
 * the page are hidden whole, so the page never ends in an empty gap.
 */
export function FitBeside({
  children,
  className = "",
  keep = 1,
}: {
  children: ReactNode;
  className?: string;
  /** Leading blocks that always stay, however short the page is. */
  keep?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const rail = ref.current;
    const page = rail?.previousElementSibling;
    if (!rail || !page) return;

    let frame = 0;
    const fit = () => {
      const items = fitItems(rail);
      for (const item of items) item.style.removeProperty("display");
      if (getComputedStyle(rail).display === "none") return;
      const limit = rail.getBoundingClientRect().top + page.getBoundingClientRect().height;
      let over = false;
      items.forEach((item, index) => {
        if (index < keep) return;
        over ||= item.getBoundingClientRect().bottom > limit + 1;
        if (over) item.style.display = "none";
      });
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };

    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(page);
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", schedule);
    };
  }, [keep]);

  return (
    <aside ref={ref} className={className}>
      {children}
    </aside>
  );
}
