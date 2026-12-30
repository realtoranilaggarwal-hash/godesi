import { Card, inputClass } from "@/components/ui";

type CategoryOption = { slug: string; icon: string | null; name: string };

/**
 * Compact "find a card" strip — search box that lands on /search.
 * Sits at the top of /business profiles so visitors can hop to another business.
 */
export function CardSearchStrip({
  categories,
}: {
  categories: CategoryOption[];
}) {
  return (
    <Card className="!p-3">
      <form
        action="/search"
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <input
          name="q"
          placeholder="Search cards by name or keyword"
          className={`${inputClass} !py-2 sm:flex-1`}
          aria-label="Search cards"
        />
        <div className="flex gap-2 sm:contents">
          <select
            name="category"
            defaultValue=""
            className={`${inputClass} !py-2 flex-1 sm:w-56 sm:flex-none`}
            aria-label="Category"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.icon} {item.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Search
          </button>
        </div>
      </form>
    </Card>
  );
}
