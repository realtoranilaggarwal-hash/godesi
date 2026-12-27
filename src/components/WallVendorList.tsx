"use client";

import { useMemo, useState } from "react";

export type WallVendor = {
  id: string;
  name: string;
  business: string | null;
  href: string;
  pixels: number;
  desc: string | null;
  category: string | null;
  points: number | null;
};

type SortKey = "bricks" | "name" | "category" | "points";
type SortDir = "asc" | "desc";

const TOP = 50;

const fold = (text: string) => text.toLowerCase().replace(/[-_]+/g, " ");
const displayName = (v: WallVendor) => v.business ?? v.name;
const bricksOf = (v: WallVendor) => Math.floor(v.pixels / 100);

/** Wall of Fame vendor directory with search, sorting, and 1-line expandable descriptions. */
export function WallVendorList({ vendors }: { vendors: WallVendor[] }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("bricks");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "bricks" || key === "points" ? "desc" : "asc");
    }
  }

  function toggleDesc(rowKey: string) {
    setExpanded((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }));
  }

  const hasQuery = query.trim().length > 0;

  const overallRank = useMemo(() => {
    const map = new Map<string, number>();
    [...vendors]
      .sort(
        (a, b) =>
          b.pixels - a.pixels || displayName(a).localeCompare(displayName(b)),
      )
      .forEach((vendor, i) => map.set(vendor.id, i + 1));
    return map;
  }, [vendors]);

  const sorted = useMemo(() => {
    const terms = fold(query).trim().split(/\s+/).filter(Boolean);
    const filtered = terms.length
      ? vendors.filter((vendor) => {
          const haystack = fold(
            [vendor.name, vendor.business, vendor.category, vendor.desc]
              .filter(Boolean)
              .join(" "),
          );
          return terms.every((term) => haystack.includes(term));
        })
      : vendors;

    const copy = [...filtered];
    const dir = sortDir === "asc" ? 1 : -1;
    copy.sort((a, b) => {
      if (sortKey === "bricks") {
        const diff = a.pixels - b.pixels;
        return diff !== 0 ? diff * dir : displayName(a).localeCompare(displayName(b));
      }
      if (sortKey === "points") {
        const diff = (a.points ?? -1) - (b.points ?? -1);
        return diff !== 0 ? diff * dir : b.pixels - a.pixels;
      }
      if (sortKey === "category") {
        const ca = a.category?.trim() ?? "";
        const cb = b.category?.trim() ?? "";
        if (!ca && !cb) return b.pixels - a.pixels;
        if (!ca) return 1;
        if (!cb) return -1;
        const cmp = ca.localeCompare(cb, undefined, { sensitivity: "base" });
        return cmp !== 0 ? cmp * dir : b.pixels - a.pixels;
      }
      const cmp = displayName(a).localeCompare(displayName(b), undefined, {
        sensitivity: "base",
      });
      return cmp !== 0 ? cmp * dir : b.pixels - a.pixels;
    });
    return copy;
  }, [vendors, query, sortKey, sortDir]);

  const shown = hasQuery ? sorted : sorted.slice(0, TOP);
  const arrow = (key: SortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  return (
    <section className="rounded-3xl border border-amber-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-black text-slate-900">
            🏅 The Wall of Fame — vendor list
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Buy more bricks to climb higher — search or sort by name, category, or bricks.
            {vendors.length > TOP && !hasQuery
              ? ` Showing top ${TOP} of ${vendors.length}.`
              : ""}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, category, or description"
            aria-label="Search the vendor list"
            className="min-w-0 flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm focus:border-amber-400 focus:outline-none sm:w-64 sm:flex-initial"
          />
          <div className="flex items-center gap-1" role="group" aria-label="Sort vendor list">
            {(
              [
                ["bricks", "Bricks"],
                ["name", "Name"],
                ["category", "Category"],
                ["points", "Points"],
              ] as const
            ).map(([key, label]) => {
              const active = sortKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleSort(key)}
                  className={`rounded-full px-2.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-amber-500 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-amber-100 hover:text-amber-900"
                  }`}
                >
                  {label}
                  {arrow(key)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {shown.length ? (
        <div className="mt-4">
          {/* Desktop column headers */}
          <div className="hidden grid-cols-[2.5rem_minmax(10rem,1.4fr)_minmax(7rem,0.9fr)_6.5rem_minmax(12rem,2fr)_4.5rem] items-center gap-3 border-b border-slate-200 px-2 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 md:grid">
            <span>#</span>
            <button
              type="button"
              onClick={() => toggleSort("name")}
              className="text-left hover:text-slate-900"
            >
              Name{arrow("name")}
            </button>
            <button
              type="button"
              onClick={() => toggleSort("category")}
              className="text-left hover:text-slate-900"
            >
              Category{arrow("category")}
            </button>
            <button
              type="button"
              onClick={() => toggleSort("bricks")}
              className="text-right hover:text-slate-900"
            >
              Bricks{arrow("bricks")}
            </button>
            <span>Description</span>
            <span className="text-right">Link</span>
          </div>

          <ol className="divide-y divide-slate-100">
            {shown.map((vendor, index) => {
              const rank =
                sortKey === "bricks" && sortDir === "desc"
                  ? (overallRank.get(vendor.id) ?? index + 1)
                  : index + 1;
              const rankBadge =
                sortKey === "bricks" && sortDir === "desc" && rank <= 3
                  ? rank === 1
                    ? "🥇"
                    : rank === 2
                      ? "🥈"
                      : "🥉"
                  : `${rank}.`;
              const title = displayName(vendor);
              const byline =
                vendor.business && !fold(vendor.business).includes(fold(vendor.name))
                  ? vendor.name
                  : null;
              const bricks = bricksOf(vendor);
              const rowKey = vendor.id;
              const isOpen = !!expanded[rowKey];
              const canExpand = !!vendor.desc && vendor.desc.length > 65;

              return (
                <li
                  key={rowKey}
                  className="px-2 py-3 transition hover:bg-amber-50/60"
                >
                  {/* Desktop row */}
                  <div className="hidden grid-cols-[2.5rem_minmax(10rem,1.4fr)_minmax(7rem,0.9fr)_6.5rem_minmax(12rem,2fr)_4.5rem] items-start gap-3 md:grid">
                    <span className="pt-0.5 text-base font-black text-slate-400">
                      {rankBadge}
                    </span>

                    <div className="min-w-0">
                      <a
                        href={vendor.href}
                        target="_blank"
                        rel="noreferrer"
                        className="block font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {title}
                      </a>
                      {byline ? (
                        <span className="block text-xs text-slate-500">
                          by {byline}
                        </span>
                      ) : null}
                    </div>

                    <div className="min-w-0 pt-0.5">
                      {vendor.category ? (
                        <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {vendor.category}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className="rounded-full bg-amber-200/70 px-2.5 py-0.5 text-xs font-black text-amber-900">
                        {bricks.toLocaleString()} {bricks === 1 ? "brick" : "bricks"}
                      </span>
                      {vendor.points !== null ? (
                        <span className="text-[11px] font-semibold text-indigo-600">
                          {vendor.points.toLocaleString()} pts
                        </span>
                      ) : null}
                    </div>

                    <div className="min-w-0">
                      {vendor.desc ? (
                        <div>
                          <p
                            className={`text-xs leading-relaxed text-slate-600 ${
                              isOpen ? "" : "line-clamp-1"
                            }`}
                          >
                            {vendor.desc}
                          </p>
                          {canExpand ? (
                            <button
                              type="button"
                              onClick={() => toggleDesc(rowKey)}
                              className="mt-0.5 text-[11px] font-bold text-indigo-600 hover:underline"
                            >
                              {isOpen ? "Show less" : "More"}
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </div>

                    <div className="pt-0.5 text-right">
                      <a
                        href={vendor.href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-indigo-600 hover:underline"
                      >
                        Visit →
                      </a>
                    </div>
                  </div>

                  {/* Mobile row — full unobstructed Name + clean 1-line expandable Description */}
                  <div className="flex items-start gap-2.5 md:hidden">
                    <span className="w-7 shrink-0 pt-0.5 text-sm font-black text-slate-400">
                      {rankBadge}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <a
                            href={vendor.href}
                            target="_blank"
                            rel="noreferrer"
                            className="block break-words text-sm font-bold leading-snug text-slate-900 hover:text-indigo-600"
                          >
                            {title}
                          </a>
                          {byline ? (
                            <span className="block text-xs text-slate-500">
                              by {byline}
                            </span>
                          ) : null}
                        </div>
                        <a
                          href={vendor.href}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700"
                        >
                          Visit →
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-amber-200/70 px-2 py-0.5 text-[11px] font-black text-amber-900">
                          {bricks.toLocaleString()} {bricks === 1 ? "brick" : "bricks"}
                        </span>
                        {vendor.category ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            {vendor.category}
                          </span>
                        ) : null}
                        {vendor.points !== null ? (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {vendor.points.toLocaleString()} pts
                          </span>
                        ) : null}
                      </div>

                      {vendor.desc ? (
                        <div>
                          <p
                            className={`text-xs leading-relaxed text-slate-600 ${
                              isOpen ? "" : "line-clamp-1"
                            }`}
                          >
                            {vendor.desc}
                          </p>
                          {canExpand ? (
                            <button
                              type="button"
                              onClick={() => toggleDesc(rowKey)}
                              className="mt-0.5 text-[11px] font-bold text-indigo-600 hover:underline"
                            >
                              {isOpen ? "Show less" : "More"}
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
          No vendors match “{query}”.
        </p>
      )}
    </section>
  );
}
