import Link from "next/link";
import type { EarnIdea } from "@/lib/earnIdeas";

/** Numbered ideas with a short description and, where one exists, a link into GoDesi. */
export function EarnIdeaList({
  ideas,
  start = 1,
}: {
  ideas: EarnIdea[];
  start?: number;
}) {
  return (
    <ol start={start} className="mt-3 grid gap-2 sm:grid-cols-2">
      {ideas.map((idea, index) => (
        <li
          key={idea.name}
          className="rounded-2xl border border-slate-100 bg-slate-50 p-3"
        >
          <p className="text-sm font-bold text-slate-800">
            {start + index}. {idea.name}
          </p>
          <p className="mt-0.5 text-sm text-slate-600">{idea.blurb}</p>
          {idea.href ? (
            <Link
              href={idea.href}
              className="mt-1 inline-block text-xs font-bold text-indigo-700 hover:underline"
            >
              {idea.cta ?? "Open"} on GoDesi →
            </Link>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
