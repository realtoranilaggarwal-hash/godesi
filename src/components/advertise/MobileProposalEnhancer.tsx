"use client";

import { useEffect, useState } from "react";

/**
 * On mobile viewports (<768px), jumps straight to #best-yearly-deal when the
 * proposal link is opened without an explicit hash (e.g. #pay).
 */
export function MobileBestDealScroll({
  targetId = "best-yearly-deal",
  skip = false,
}: {
  targetId?: string;
  skip?: boolean;
}) {
  useEffect(() => {
    if (skip) return;
    if (window.location.hash) return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    if (window.scrollY > 40) return;

    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({ behavior: "auto", block: "start" });
    }
  }, [targetId, skip]);

  return null;
}

/**
 * Collapses a tier card's benefits list by default on mobile (<768px) while
 * keeping it expanded on desktop (md+) and in print/PDF output.
 */
export function CollapsibleTierBody({
  label,
  tone,
  children,
  cta,
}: {
  label: string;
  tone: "blue" | "red";
  children: React.ReactNode;
  cta: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const toggleClass =
    tone === "blue"
      ? "border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100"
      : "border-red-200 bg-red-50 text-red-900 hover:bg-red-100";

  return (
    <div className="flex flex-1 flex-col gap-3 p-4 md:gap-4 md:p-5 print:gap-2 print:p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm font-bold transition md:hidden print:hidden ${toggleClass}`}
      >
        <span>{open ? `Hide ${label} details` : `View ${label} benefits`}</span>
        <span aria-hidden className="text-base leading-none">
          {open ? "▴" : "▾"}
        </span>
      </button>

      <div
        className={`${
          open ? "flex" : "hidden"
        } flex-1 flex-col gap-4 md:flex print:flex print:gap-2`}
      >
        {children}
      </div>

      {cta}
    </div>
  );
}
