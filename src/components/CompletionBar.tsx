import Link from "next/link";
import type { ProfileCompletion } from "@/lib/profileCompletion";

function listOf(labels: string[]) {
  if (labels.length < 2) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
}

/** "Your profile is 60% complete — add X to finish", with what's left. */
export function CompletionBar({ completion }: { completion: ProfileCompletion }) {
  const { percent, missing, kind } = completion;
  const what = kind === "business" ? "business card" : "profile";
  const done = percent >= 100;
  return (
    <div
      className={`rounded-2xl border-2 p-4 ${
        done ? "border-emerald-200 bg-emerald-50" : "border-indigo-200 bg-indigo-50"
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-bold text-slate-800">
          {done
            ? `🎉 Your ${what} is 100% complete`
            : `Your ${what} is ${percent}% complete — add ${listOf(
                missing.map((item) => item.label),
              )} to finish`}
        </p>
        <span className="text-xs font-bold text-slate-500">{percent}%</span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-white"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Profile ${percent}% complete`}
      >
        <div
          className={`h-full rounded-full ${done ? "bg-emerald-500" : "bg-indigo-600"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {missing.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {missing.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                className="inline-block rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                + {item.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {done ? null : (
        <p className="mt-2 text-xs text-slate-500">
          No ads while you set up — the site stays clean until your {what} is
          finished.
        </p>
      )}
    </div>
  );
}
