import { PrismaClient } from "@prisma/client";
import { normalizeLinkUrl } from "../src/lib/resources";

/**
 * Adds the IndiaFilings business ITR filing affiliate link to ResourceLink.
 * Re-runnable: skips if a link with the same normalized URL already exists.
 *
 *   DATABASE_URL=... npx tsx scripts/add-indiafilings-business-itr.ts
 */
const db = new PrismaClient();

const LINK = {
  title: "IndiaFilings — business income tax return (ITR) filing",
  url: "https://www.indiafilings.com/business-itr-filing?ref=NzR4T3o4a3YrVnFBdGw3QnBuVkxpUT09",
  description:
    "File your business ITR accurately and on time — IndiaFilings handles ITR-3, ITR-4, ITR-5, ITR-6 and ITR-7 filing end-to-end.",
  tags: ["business", "itr", "income tax", "tax filing", "india"],
};

const PREFERRED_CATEGORIES = ["financial-services", "business-services"];

async function resolveCategorySlug(): Promise<string | null> {
  const categories = await db.category.findMany({
    where: { slug: { in: PREFERRED_CATEGORIES } },
    select: { slug: true },
  });
  const found = new Set(categories.map((category) => category.slug));
  return PREFERRED_CATEGORIES.find((slug) => found.has(slug)) ?? null;
}

async function main() {
  const target = normalizeLinkUrl(LINK.url);
  const existing = await db.resourceLink.findMany({
    select: { id: true, url: true },
  });
  const match = existing.find((row) => normalizeLinkUrl(row.url) === target);
  if (match) {
    console.log(`exists ${match.id} ${LINK.url}`);
    return;
  }

  const categorySlug = await resolveCategorySlug();
  const created = await db.resourceLink.create({
    data: {
      ...LINK,
      categorySlug,
      placement: null,
      kind: "AFFILIATE",
      status: "APPROVED",
      active: true,
    },
    select: { id: true, title: true, categorySlug: true },
  });
  console.log(
    `added ${created.id} (${created.categorySlug ?? "general"}) ${created.title}`,
  );
}

main().finally(() => db.$disconnect());
