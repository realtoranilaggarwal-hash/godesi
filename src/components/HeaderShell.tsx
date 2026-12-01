"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  CategoryStrip,
  type StripGroup,
  type StripItem,
  type StripLink,
} from "@/components/CategoryStrip";
import { LiveMediaLinks } from "@/components/LiveMediaButtons";

/**
 * The one-line category strip sits under the bar; once you scroll it folds into
 * a dropdown on wide screens and hides on narrow ones.
 */
export function HeaderShell({
  bar,
  items,
  groups,
  links,
  topRight,
}: {
  bar: ReactNode;
  items: StripItem[];
  groups?: StripGroup[];
  links?: StripLink[];
  /** Greeting and weather, rendered on the server and passed in. */
  topRight?: ReactNode;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    /** Hysteresis: collapsing shortens the header, so a single threshold flickered. */
    const onScroll = () => {
      setScrolled((past) => {
        const next = past ? window.scrollY > 80 : window.scrollY > 200;
        if (!next) setOpen(false);
        return next;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="bg-gradient-to-r from-slate-900 to-indigo-900">
        <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1 sm:flex-nowrap sm:px-4">
          <LiveMediaLinks compact />
          <div className="flex items-center gap-3">
            {topRight}
            <Link
              href="/live-tv"
              className="hidden text-xs font-semibold text-white/80 underline hover:text-white sm:block"
            >
              TV channels
            </Link>
          </div>
        </div>
      </div>

      <div className={scrolled ? "[&_img]:!h-7" : undefined}>{bar}</div>

      {scrolled ? (
        <div className="relative hidden border-t border-slate-100 lg:block">
          <div className="mx-auto max-w-screen-2xl px-4">
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              className="py-1 text-xs font-bold text-indigo-600 hover:text-indigo-700"
            >
              ☰ Menu {open ? "▴" : "▾"}
            </button>
          </div>
          {open ? (
            <div className="absolute inset-x-0 top-full border-b border-slate-200 bg-white shadow-lg">
              <CategoryStrip items={items} groups={groups} links={links} />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="border-t border-slate-100 bg-white">
          <CategoryStrip items={items} groups={groups} links={links} />
        </div>
      )}
    </header>
  );
}
