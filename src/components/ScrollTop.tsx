"use client";

import { useEffect } from "react";

/** Forces the page to open at the top — iOS Safari keeps the previous
 *  page's scroll position after client-side navigation, and
 *  `overflow-x-hidden` on <html> can make window.scrollTo a no-op,
 *  so scroll every possible scroller, briefly repeated while the
 *  streamed page content settles. With a #hash it scrolls to that
 *  element instead. */
export function ScrollTop() {
  useEffect(() => {
    /** A link like /events/x#tickets should land on that section, not the top. */
    /** Server-action redirects drop the #hash, so they pass ?at=<id> instead. */
    const hash =
      decodeURIComponent(window.location.hash.slice(1)) ||
      new URLSearchParams(window.location.search).get("at") ||
      "";
    const top = () => {
      const target = hash ? document.getElementById(hash) : null;
      if (target) {
        /** A collapsed section linked by #id (e.g. #sponsor) opens on arrival. */
        for (let el: Element | null = target; el; el = el.parentElement) {
          if (el instanceof HTMLDetailsElement) el.open = true;
        }
        target.scrollIntoView({ block: "start", behavior: "auto" });
        return;
      }
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      const el = document.scrollingElement;
      if (el) el.scrollTop = 0;
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    top();
    const timers = [
      setTimeout(top, 50),
      setTimeout(top, 200),
      setTimeout(top, 500),
    ];
    /** In-page #links to a section inside a collapsed <details> open it too. */
    const onHash = () => {
      const target = document.getElementById(
        decodeURIComponent(window.location.hash.slice(1)),
      );
      for (let el = target?.parentElement ?? null; el; el = el.parentElement) {
        if (el instanceof HTMLDetailsElement) el.open = true;
      }
      target?.scrollIntoView({ block: "start" });
    };
    window.addEventListener("hashchange", onHash);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);
  return null;
}
