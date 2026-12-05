"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Footer links open the new page at its top, not where the footer was. */
export function FooterScrollTop() {
  const pathname = usePathname();
  const pending = useRef(false);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("footer a[href^='/']");
      if (link && !link.getAttribute("target") && !link.getAttribute("href")?.includes("#")) {
        pending.current = true;
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
