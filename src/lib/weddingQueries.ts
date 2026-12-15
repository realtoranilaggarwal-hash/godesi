/**
 * The database half of wedding.ts — the labels and groups next door are safe for client components, but a module that touches Prisma cannot be bundled for the browser.
 */

import { db } from "@/lib/db";
import { searchBusinesses, type BusinessListItem } from "@/lib/businesses";
import { planRank } from "@/lib/plans";
import { WEDDING_SLUG, WeddingFilters, allWeddingSlugs } from "@/lib/wedding";

/** Vendors for the marketplace grid: paid and featured cards rank first. */
export async function weddingVendors(
  filters: WeddingFilters = {},
  take = 48,
): Promise<BusinessListItem[]> {
  const scope =
    filters.service && filters.service !== WEDDING_SLUG
      ? [filters.service]
      : allWeddingSlugs();

  const vendors = await searchBusinesses({
    categorySlugs: scope,
    city: filters.city,
    q: filters.q,
    minRating: filters.minRating,
    take,
  });

  const budget = filters.budget;
  if (!budget) return vendors;
  return vendors.filter(
    (vendor) => vendor.startingPrice === null || vendor.startingPrice <= budget,
  );
}

/**
 * Live count per wedding service slug, scoped to `city` when set and matching
 * `categorySlug`, `subcategorySlug`, and `extraCategorySlugs` just like
 * `searchBusinesses` so every displayed `#` count matches the clicked results.
 */
export async function weddingServiceCounts(
  city?: string,
): Promise<Map<string, number>> {
  const slugs = allWeddingSlugs();
  const slugSet = new Set(slugs);
  const rows = await db.business.findMany({
    where: {
      status: "APPROVED",
      ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
      OR: [
        { categorySlug: { in: slugs } },
        { subcategorySlug: { in: slugs } },
        { extraCategorySlugs: { hasSome: slugs } },
      ],
    },
    select: {
      categorySlug: true,
      subcategorySlug: true,
      extraCategorySlugs: true,
    },
  });

  const counts = new Map<string, number>();
  for (const row of rows) {
    const matched = new Set<string>();
    if (row.categorySlug && slugSet.has(row.categorySlug)) {
      matched.add(row.categorySlug);
    }
    if (row.subcategorySlug && slugSet.has(row.subcategorySlug)) {
      matched.add(row.subcategorySlug);
    }
    for (const extra of row.extraCategorySlugs) {
      if (slugSet.has(extra)) matched.add(extra);
    }
    for (const slug of Array.from(matched)) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return counts;
}

/**
 * The towns wedding vendors are listed in, for the "vendors by city" rows.
 * Scoped to `service` when one is active so clicking any city link always
 * returns the exact number of listings shown.
 */
export async function weddingCities(take = 40, service?: string) {
  const scope =
    service && service !== WEDDING_SLUG ? [service] : allWeddingSlugs();
  const rows = await db.business.groupBy({
    by: ["city", "state"],
    where: {
      status: "APPROVED",
      OR: [
        { categorySlug: { in: scope } },
        { subcategorySlug: { in: scope } },
        { extraCategorySlugs: { hasSome: scope } },
      ],
    },
    _count: { city: true },
    orderBy: { _count: { city: "desc" } },
    take,
  });

  return rows.map((row) => ({
    city: row.city,
    state: row.state,
    count: row._count.city,
  }));
}

export async function featuredWeddingVendors(take = 8) {
  const vendors = await weddingVendors({}, 60);
  return vendors
    .filter((vendor) => vendor.featured || planRank(vendor.plan) > 0)
    .slice(0, take);
}
