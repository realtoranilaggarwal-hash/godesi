"use client";

import { useState } from "react";
import { inputClass } from "@/components/ui";

/** Tap-to-pick category chips with a filter box, so a long list stays easy to scan. */
export function CategoryPicker({
  categories,
  defaultValue,
  onPick,
}: {
  categories: { slug: string; name: string }[];
  defaultValue?: string;
  onPick?: (slug: string) => void;
}) {
  const [selected, setSelected] = useState(defaultValue ?? "");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  return (
    <div className="space-y-2">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Filter categories — car, mobile, saree, domain…"
        aria-label="Filter categories"
        className={inputClass}
      />
      <div className="flex flex-wrap gap-1.5">
        {categories.map((category) => {
          const hidden =
            needle &&
            category.slug !== selected &&
            !category.name.toLowerCase().includes(needle);
          return (
            <label
              key={category.slug}
              className={`${hidden ? "hidden" : ""} cursor-pointer rounded-full border px-3 py-1 text-sm font-semibold ${
                selected === category.slug
                  ? "border-rose-500 bg-rose-500 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-rose-300"
              }`}
            >
              <input
                type="radio"
                name="categorySlug"
                value={category.slug}
                checked={selected === category.slug}
                onChange={() => {
                  setSelected(category.slug);
                  onPick?.(category.slug);
                }}
                required
                className="sr-only"
              />
              {category.name}
            </label>
          );
        })}
      </div>
    </div>
  );
}
