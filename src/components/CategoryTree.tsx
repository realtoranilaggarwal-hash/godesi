"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import type { PickerChild, PickerGroup } from "@/components/CategoryPicker";

const ACTIVE_ITEM_CLASS =
  "border border-indigo-400 bg-indigo-100/90 font-bold text-indigo-950 shadow-[inset_0_2px_5px_rgba(30,27,75,0.2),inset_3px_0_0_0_#4338ca] translate-y-[1px]";

/** Alphabetical dropdown tree of every main category and its subcategories. */
export function CategoryTree({ groups }: { groups: PickerGroup[] }) {
  const pathname = usePathname() ?? "";
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const sortedGroups = useMemo(
    () =>
      [...groups]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((group) => ({
          ...group,
          children: [...group.children].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        })),
    [groups],
  );

  const activeSlug = useMemo(() => {
    if (!pathname.startsWith("/categories/")) return null;
    const rest = pathname.slice("/categories/".length).split("/")[0];
    if (!rest) return null;
    try {
      return decodeURIComponent(rest);
    } catch {
      return rest;
    }
  }, [pathname]);

  const selection = useMemo<{
    group: PickerGroup;
    child: PickerChild | null;
  } | null>(() => {
    if (!activeSlug) return null;
    for (const group of sortedGroups) {
      if (group.slug === activeSlug) return { group, child: null };
      const child = group.children.find((c) => c.slug === activeSlug);
      if (child) return { group, child };
    }
    return null;
  }, [activeSlug, sortedGroups]);

  const toggle = (slug: string, currentlyOpen: boolean) => {
    setToggled((prev) => ({ ...prev, [slug]: !currentlyOpen }));
  };

  return (
    <nav
      aria-label="Categories"
      className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
    >
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-bold text-slate-900">Categories 🧭</p>
        <Link
          href="/categories"
          className="text-xs font-semibold text-indigo-600"
        >
          See all
        </Link>
      </div>

      {selection ? (
        <div className="mb-2.5 rounded-lg border border-indigo-200 bg-indigo-50/80 p-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
            Selected
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] font-medium text-slate-600">
            <Link
              href="/categories"
              className="hover:text-indigo-700 hover:underline"
            >
              Categories
            </Link>
            {selection.child ? (
              <>
                <span aria-hidden>›</span>
                <Link
                  href={`/categories/${selection.group.slug}`}
                  className="hover:text-indigo-700 hover:underline"
                >
                  {selection.group.icon} {selection.group.name}
                </Link>
              </>
            ) : null}
          </p>
          <p className="mt-1 rounded-md border border-indigo-300 bg-white px-2 py-1 text-xs font-bold text-indigo-950 shadow-[inset_0_2px_4px_rgba(30,27,75,0.14),inset_3px_0_0_0_#4338ca]">
            {selection.child
              ? selection.child.name
              : `${selection.group.icon} ${selection.group.name}`}
          </p>
        </div>
      ) : null}

      <ul className="space-y-0.5 text-sm">
        {sortedGroups.map((group) => {
          const isSelectedGroup = selection?.group.slug === group.slug;
          const isGroupDirectlySelected =
            isSelectedGroup && selection?.child === null;
          const isOpen = toggled[group.slug] ?? isSelectedGroup;
          return (
            <li key={group.slug}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(group.slug, isOpen)}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left font-semibold transition ${
                  isSelectedGroup
                    ? "bg-indigo-50 text-indigo-950"
                    : "text-slate-800 hover:bg-slate-50"
                }`}
              >
                <span aria-hidden>{group.icon}</span>
                <span className="min-w-0 flex-1 leading-tight">
                  {group.name}
                </span>
                <span
                  aria-hidden
                  className={`text-xs text-slate-400 transition ${
                    isOpen ? "rotate-90 text-indigo-600" : ""
                  }`}
                >
                  ▶
                </span>
              </button>
              {isOpen ? (
                <ul className="mb-1 ml-7 mt-0.5 space-y-0.5 border-l border-slate-200 pl-2">
                  <li>
                    <Link
                      href={`/categories/${group.slug}`}
                      aria-current={isGroupDirectlySelected ? "page" : undefined}
                      className={`block rounded px-2 py-1 text-xs transition ${
                        isGroupDirectlySelected
                          ? ACTIVE_ITEM_CLASS
                          : "font-semibold text-indigo-700 hover:bg-indigo-50"
                      }`}
                    >
                      All {group.name}
                    </Link>
                  </li>
                  {group.children.map((child) => {
                    const isChildSelected =
                      selection?.child?.slug === child.slug;
                    return (
                      <li key={child.slug}>
                        <Link
                          href={`/categories/${child.slug}`}
                          aria-current={isChildSelected ? "page" : undefined}
                          className={`block rounded px-2 py-1 text-xs leading-tight transition ${
                            isChildSelected
                              ? ACTIVE_ITEM_CLASS
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          }`}
                        >
                          {child.name}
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
