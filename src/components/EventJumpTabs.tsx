"use client";

import { useEffect } from "react";

export type JumpTab = {
  href: string;
  label: string;
};

function expandHashTarget(hash: string): HTMLElement | null {
  const id = hash.replace(/^#/, "");
  if (!id) return null;
  const target = document.getElementById(id);
  if (!target) return null;

  let node: HTMLElement | null = target;
  while (node) {
    if (node instanceof HTMLDetailsElement) node.open = true;
    node = node.parentElement;
  }

  const directDetails = target.querySelector<HTMLDetailsElement>(
    ":scope > details",
  );
  if (directDetails) directDetails.open = true;

  return target;
}

/**
 * Sticky section jump bar on event pages. Clicking a tab opens any collapsed
 * <details> section at (or wrapping) the target before scrolling to it.
 */
export function EventJumpTabs({ tabs }: { tabs: JumpTab[] }) {
  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash) {
        expandHashTarget(window.location.hash);
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  if (tabs.length <= 1) return null;

  return (
    <nav
      aria-label="Event sections"
      className="sticky top-[88px] z-20 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur lg:top-[120px]"
    >
      {tabs.map((tab) => (
        <a
          key={tab.href}
          href={tab.href}
          onClick={(event) => {
            const target = expandHashTarget(tab.href);
            if (!target) return;
            event.preventDefault();
            window.history.replaceState(null, "", tab.href);
            requestAnimationFrame(() => {
              target.scrollIntoView({ behavior: "smooth", block: "start" });
            });
          }}
          className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        >
          {tab.label}
        </a>
      ))}
    </nav>
  );
}
