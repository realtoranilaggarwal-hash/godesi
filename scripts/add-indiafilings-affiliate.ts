import { PrismaClient } from "@prisma/client";
import { normalizeLinkUrl } from "../src/lib/resources";

/**
 * Adds the owner's IndiaFilings affiliate link as a ResourceLink so it appears
 * on /resources and in "Recommended links" boxes. Re-runnable: skips creation
 * if a link with the same normalized URL already exists.
 *
 *   DATABASE_URL=... npx tsx scripts/add-indiafilings-affiliate.ts
 */
const db = new PrismaClient();

const LINK = {
  title: "IndiaFilings — register your company in India (Pvt Ltd, LLP, OPC)",
  url: "https://www.indiafilings.com/company-registration?ref=NzR4T3o4a3YrVnFBdGw3QnBuVkxpUT09",
  description:
    "Start a business in India — company registration, GST, trademark and compliance handled end-to-end.",
  tags: ["business", "company registration", "india", "startup", "gst"],
};

const PREFERRED_CATEGORY_SLUGS = [
  "business-services",
  "financial-services",
  "professionals",
];

async function resolveCategorySlug(): Promise<string | null> {
  const categories = await db.category.findMany({
    where: { slug: { in: PREFERRED_CATEGORY_SLUGS } },
    select: { slug: true },
  });
  const available = new Set(categories.map((c) => c.slug));
  for (const slug of PREFERRED_CATEGORY_SLUGS) {
    if (available.has(slug)) return slug;
  }
  return null;
}

async function main() {
  const targetNormalized = normalizeLinkUrl(LINK.url);
  const existingLinks = await db.resourceLink.findMany({
    select: { id: true, url: true },
  });
  const existing = existingLinks.find(
    (row) => normalizeLinkUrl(row.url) === targetNormalized,
  );
  if (existing) {
    console.log(`exists ${existing.id} ${LINK.url}`);
    return;
  }

  const categorySlug = await resolveCategorySlug();
  const created = await db.resourceLink.create({
    data: {
      ...LINK,
      categorySlug,
      kind: "AFFILIATE",
      placement: null,
      status: "APPROVED",
      active: true,
    },
    select: { id: true, title: true, categorySlug: true },
  });
  console.log(
    `added ${created.id} ${created.title} (categorySlug=${created.categorySlug ?? "null"})`,
  );
}

main().finally(() => db.$disconnect());
