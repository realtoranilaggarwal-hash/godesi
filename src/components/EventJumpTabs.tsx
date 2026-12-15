"use client";

import { useEffect, useState } from "react";

export type JumpTab = {
  href: string;
  label: string;
};

const ACTIVE_TAB_CLASS =
  "border-indigo-400 bg-indigo-100/90 font-extrabold text-indigo-950 shadow-[inset_0_3px_6px_rgba(30,27,75,0.22),inset_3px_0_0_0_#4338ca] translate-y-[1px]";
const INACTIVE_TAB_CLASS =
  "border-slate-200 bg-slate-50/80 font-bold text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800";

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
 * Sticky section tabs on event pages: renders as a visible bold vertical tab
 * rail on the left on desktop (and a compact horizontal tab bar on mobile).
 * Clicking any tab opens any collapsed <details> section before scrolling to it.
 */
export function EventJumpTabs({
  tabs,
  layout = "sidebar",
}: {
  tabs: JumpTab[];
  layout?: "sidebar" | "bar";
}) {
  const [activeHref, setActiveHref] = useState<string>(tabs[0]?.href ?? "");

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash) {
        expandHashTarget(window.location.hash);
        if (tabs.some((tab) => tab.href === window.location.hash)) {
          setActiveHref(window.location.hash);
        }
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [tabs]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const targets = tabs
      .map((tab) => ({
        href: tab.href,
        el: document.getElementById(tab.href.replace(/^#/, "")),
      }))
      .filter(
        (entry): entry is { href: string; el: HTMLElement } =>
          entry.el !== null,
      );
    if (!targets.length) return;

    const intersecting = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            intersecting.add(entry.target.id);
          } else {
            intersecting.delete(entry.target.id);
          }
        }
        const ANCHOR_OFFSET_PX = 176;
        const closest = targets
          .filter(({ el }) => intersecting.has(el.id))
          .sort(
            (a, b) =>
              Math.abs(a.el.getBoundingClientRect().top - ANCHOR_OFFSET_PX) -
              Math.abs(b.el.getBoundingClientRect().top - ANCHOR_OFFSET_PX),
          )[0];
        if (closest) {
          setActiveHref(closest.href);
        }
      },
      { rootMargin: "-140px 0px -65% 0px", threshold: 0 },
    );
    for (const { el } of targets) observer.observe(el);
    return () => observer.disconnect();
  }, [tabs]);

  if (tabs.length <= 1) return null;

  const handleClick = (href: string) => {
    setActiveHref(href);
    expandHashTarget(href);
  };

  if (layout === "bar") {
    return (
      <nav
        aria-label="Event sections"
        className="sticky top-[88px] z-20 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur lg:top-[120px]"
      >
        {tabs.map((tab) => {
          const active = activeHref === tab.href;
          return (
            <a
              key={tab.href}
              href={tab.href}
              aria-current={active ? "true" : undefined}
              onClick={() => handleClick(tab.href)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${
                active ? ACTIVE_TAB_CLASS : INACTIVE_TAB_CLASS
              }`}
            >
              {tab.label}
            </a>
          );
        })}
      </nav>
    );
  }

  return (
    <aside
      aria-label="Event sections"
      className="sticky top-[88px] z-20 w-full shrink-0 lg:top-32 lg:w-52 lg:self-start"
    >
      {/* Mobile/tablet horizontal tab strip */}
      <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur lg:hidden">
        {tabs.map((tab) => {
          const active = activeHref === tab.href;
          return (
            <a
              key={tab.href}
              href={tab.href}
              aria-current={active ? "true" : undefined}
              onClick={() => handleClick(tab.href)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${
                active ? ACTIVE_TAB_CLASS : INACTIVE_TAB_CLASS
              }`}
            >
              {tab.label}
            </a>
          );
        })}
      </nav>

      {/* Desktop sticky left vertical tab rail */}
      <nav className="hidden rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm lg:block">
        <p className="mb-2 px-2 text-[11px] font-black uppercase tracking-wider text-slate-500">
          Event sections
        </p>
        <ul className="space-y-1.5">
          {tabs.map((tab) => {
            const active = activeHref === tab.href;
            return (
              <li key={tab.href}>
                <a
                  href={tab.href}
                  aria-current={active ? "true" : undefined}
                  onClick={() => handleClick(tab.href)}
                  className={`flex items-center rounded-xl border px-3 py-2 text-xs leading-snug transition ${
                    active ? ACTIVE_TAB_CLASS : INACTIVE_TAB_CLASS
                  }`}
                >
                  {tab.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
