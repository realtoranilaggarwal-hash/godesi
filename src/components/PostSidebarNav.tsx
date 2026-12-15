"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

export type PostSidebarOption = {
  href: string;
  icon: string;
  label: string;
};

export type PostSidebarSection = {
  title: string;
  options: PostSidebarOption[];
};

const ACTIVE_TAB_CLASS =
  "border border-indigo-400 bg-indigo-100/90 font-bold text-indigo-950 shadow-[inset_0_3px_6px_rgba(30,27,75,0.22),inset_3px_0_0_0_#4338ca] translate-y-[1px]";
const INACTIVE_TAB_CLASS =
  "border border-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-900";

/**
 * Compact left-side posting navigation: shows main categories by default and
 * expands each category's tree on click.
 */
export function PostSidebarNav({
  title,
  sections,
  activeHref,
  children,
}: {
  title: string;
  sections: PostSidebarSection[];
  activeHref?: string;
  children?: ReactNode;
}) {
  const activeSection =
    sections.find((s) => s.options.some((o) => o.href === activeHref)) ?? null;
  const activeOption =
    activeSection?.options.find((o) => o.href === activeHref) ?? null;
  const activeSectionTitle = activeSection?.title ?? null;

  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const toggle = (sectionTitle: string, currentlyOpen: boolean) => {
    setToggled((prev) => ({ ...prev, [sectionTitle]: !currentlyOpen }));
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-slate-500">
        {title}
      </h2>
      {activeSection && activeOption ? (
        <div className="mb-2.5 rounded-lg border border-indigo-200 bg-indigo-50/80 p-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
            Selected
          </p>
          <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
            {activeSection.title}
          </p>
          <p className="mt-1 flex items-center gap-1.5 rounded-md border border-indigo-300 bg-white px-2 py-1 text-xs font-bold text-indigo-950 shadow-[inset_0_2px_4px_rgba(30,27,75,0.14),inset_3px_0_0_0_#4338ca]">
            <span aria-hidden>{activeOption.icon}</span>
            <span className="min-w-0 leading-snug">{activeOption.label}</span>
          </p>
        </div>
      ) : null}
      <div className="space-y-1">
        {sections.map((section) => {
          const hasActive = section.title === activeSectionTitle;
          const isOpen = toggled[section.title] ?? hasActive;
          return (
            <div key={section.title} className="rounded-xl">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(section.title, isOpen)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-xs font-bold transition ${
                  hasActive
                    ? "bg-indigo-50 text-indigo-950"
                    : isOpen
                      ? "bg-slate-100 text-slate-900"
                      : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span className="min-w-0 truncate">{section.title}</span>
                <span
                  aria-hidden
                  className="shrink-0 text-[10px] text-slate-500"
                >
                  {isOpen ? "▾" : "▸"}
                </span>
              </button>
              {isOpen ? (
                <ul className="mt-1 space-y-0.5 border-l border-slate-200 pl-2 text-xs">
                  {section.options.map((option) => {
                    const active = activeHref === option.href;
                    return (
                      <li key={option.href}>
                        <Link
                          href={option.href}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
                            active ? ACTIVE_TAB_CLASS : INACTIVE_TAB_CLASS
                          }`}
                        >
                          <span aria-hidden>{option.icon}</span>
                          <span className="min-w-0 leading-snug">
                            {option.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
      {children ? <div className="mt-4 border-t pt-3">{children}</div> : null}
    </section>
  );
}
