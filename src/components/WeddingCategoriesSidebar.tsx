"use client";

import { useState } from "react";
import Link from "next/link";
import { WEDDING_GROUPS, weddingServiceSlug } from "@/lib/wedding";

const ACTIVE_ITEM =
  "border-rose-400 bg-rose-100/90 font-extrabold text-rose-950 shadow-[inset_0_2px_5px_rgba(136,19,55,0.2),inset_3px_0_0_0_#e11d48] translate-y-[1px]";
const INACTIVE_ITEM =
  "border-transparent font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-800";

export function WeddingCategoriesSidebar({
  activeService,
  city,
  counts,
}: {
  activeService?: string;
  city?: string;
  counts: Record<string, number>;
}) {
  const activeGroupTitle = activeService
    ? WEDDING_GROUPS.find((g) =>
        g.items.some((item) => weddingServiceSlug(item) === activeService),
      )?.title
    : undefined;

  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const cityQuery = city ? `&city=${encodeURIComponent(city)}` : "";

  return (
    <nav
      aria-label="Wedding service categories"
      className="rounded-xl border border-rose-200 bg-white p-3 shadow-sm"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-black text-rose-950">
          💐 Wedding services
        </p>
        {activeService ? (
          <Link
            href={city ? `/wedding?city=${encodeURIComponent(city)}` : "/wedding"}
            className="text-[11px] font-bold text-rose-600 hover:underline"
          >
            All
          </Link>
        ) : null}
      </div>
      {city ? (
        <p className="mb-2 text-[11px] font-medium text-slate-500">
          Counts in <strong className="text-slate-700">{city}</strong>
        </p>
      ) : null}
      <ul className="space-y-1 text-xs">
        {WEDDING_GROUPS.map((group) => {
          const hasActive = group.title === activeGroupTitle;
          const isOpen = toggled[group.title] ?? hasActive;
          const groupTotal = group.items.reduce(
            (sum, item) => sum + (counts[weddingServiceSlug(item)] ?? 0),
            0,
          );

          return (
            <li key={group.title}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setToggled((prev) => ({
                    ...prev,
                    [group.title]: !isOpen,
                  }))
                }
                className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left font-bold transition ${
                  hasActive
                    ? "bg-rose-50 text-rose-900"
                    : "text-slate-800 hover:bg-slate-50"
                }`}
              >
                <span aria-hidden>{group.icon}</span>
                <span className="min-w-0 flex-1 truncate">{group.title}</span>
                {groupTotal > 0 ? (
                  <span className="shrink-0 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                    {groupTotal}
                  </span>
                ) : null}
                <span
                  aria-hidden
                  className={`text-[10px] text-slate-400 transition ${
                    isOpen ? "rotate-90" : ""
                  }`}
                >
                  ▶
                </span>
              </button>

              {isOpen ? (
                <ul className="mb-1 ml-4 mt-0.5 space-y-0.5 border-l border-rose-200 pl-2">
                  {group.items.map((item) => {
                    const slug = weddingServiceSlug(item);
                    const active = activeService === slug;
                    const count = counts[slug] ?? 0;
                    return (
                      <li key={slug}>
                        <Link
                          href={`/wedding?service=${slug}${cityQuery}#vendors`}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1 text-[11px] leading-tight transition ${
                            active ? ACTIVE_ITEM : INACTIVE_ITEM
                          }`}
                        >
                          <span className="min-w-0 truncate">{item}</span>
                          {count > 0 ? (
                            <span
                              className={`shrink-0 text-[10px] font-bold ${
                                active ? "text-rose-900" : "text-slate-400"
                              }`}
                            >
                              {count}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
