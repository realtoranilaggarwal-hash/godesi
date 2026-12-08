"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export type GuideStep = {
  key: string;
  title: string;
  body: string;
  href: string;
  cta: string;
  /** Known from the account; left out, the step counts as done once opened. */
  done?: boolean;
  links?: { href: string; label: string }[];
};

const STORE = "godesi_start_seen";

function readSeen(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORE) ?? "[]");
    return Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/** Numbered step cards joined by a connector line, each marked done or to-do. */
export function GuideSteps({ steps }: { steps: GuideStep[] }) {
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => setSeen(readSeen()), []);

  const markSeen = (key: string) => {
    const next = Array.from(new Set([...readSeen(), key]));
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      // Private mode: the tick just won't stick.
    }
    setSeen(next);
  };

  const isDone = (step: GuideStep) => step.done ?? seen.includes(step.key);
  const doneCount = steps.filter(isDone).length;

  return (
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
        {doneCount} of {steps.length} steps done
      </p>
      <ol className="relative">
        {steps.map((step, index) => {
          const done = isDone(step);
          const last = index === steps.length - 1;
          return (
            <li key={step.key} className="relative flex gap-4 pb-4 last:pb-0">
              {last ? null : (
                <span
                  aria-hidden
                  className={`absolute left-[17px] top-10 bottom-0 w-0.5 ${
                    done ? "bg-emerald-300" : "bg-slate-200"
                  }`}
                />
              )}
              <span
                className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                  done
                    ? "bg-emerald-500 text-white"
                    : "border-2 border-indigo-300 bg-white text-indigo-700"
                }`}
              >
                {done ? "✓" : index + 1}
              </span>
              <div
                className={`min-w-0 flex-1 rounded-2xl border p-4 ${
                  done ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-800">{step.title}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      done ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {done ? "Done" : "To do"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{step.body}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={step.href}
                    onClick={() => markSeen(step.key)}
                    className={`rounded-xl px-3 py-1.5 text-sm font-bold ${
                      done
                        ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        : "bg-indigo-600 text-white hover:bg-indigo-700"
                    }`}
                  >
                    {step.cta} →
                  </Link>
                  {step.links?.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => markSeen(step.key)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {link.label} →
                    </Link>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
