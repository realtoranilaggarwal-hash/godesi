/**
 * Publishes the GoDesi blog post introducing Chic Shagun (Iselin, NJ) and
 * sharing the CHIC10 coupon code for 10% off New Year's Eve 2027 party tickets.
 *
 *   DATABASE_URL=... npx tsx scripts/create-chic-blog.ts
 */
import { PrismaClient } from "@prisma/client";
import { uniqueBlogSlug } from "../src/lib/blog";

const db = new PrismaClient();

const TITLE = "Meet Chic Shagun in Iselin, NJ — Plus Save 10% on NYE 2027 Tickets with Code CHIC10";

const EXCERPT =
  "Discover Chic Shagun on Middlesex Ave in Iselin, NJ for festive South Asian fashion, bridal jewelry, and wedding gifts — and use code CHIC10 for 10% off NYE 2027 party tickets.";

const COVER_URL =
  "https://wui097wknpuic6dl.public.blob.vercel-storage.com/banners/chic-shagun/chic-shagun-header.png";

const BODY = `If you are shopping for festive South Asian fashion, bridal accessories, or thoughtful celebration gifts in Central New Jersey, [Chic Shagun](https://godesi.com/business/chic-shagun-iselin) at 63 Middlesex Ave in Iselin is a must-visit destination. Winner of BusinessRate's Best of 2026 award for Wedding Store in Central Jersey based on Google reviews, Chic Shagun brings together timeless tradition and modern style under one roof.

Whether you are getting ready for a wedding, a family celebration, or New Year's Eve night out, Chic Shagun carries a curated selection of festive apparel, accessories, and gift items:

- Bridal and party jewelry, chooda, and kalire
- Festive South Asian fashion, sehra, and pagri
- Wedding accessories, ritual items, and favors
- Trousseau packing, decorative trays, and custom gift packing
- Pure silver coins and silver gift items for auspicious occasions
- Fresh flower garlands (haars), fruit baskets, nut trays, chocolate trays, and corporate gift baskets

Store hours are 11 AM to 8 PM (closed Monday). You can visit the store at 63 Middlesex Ave, Iselin, NJ 08830, browse their [Chic Shagun page on GoDesi](https://godesi.com/business/chic-shagun-iselin), or call the store at (732) 379-4293 (Ajay: (917) 400-1782 · Deepti: (732) 570-0935).

Exclusive New Year's Eve 2027 Ticket Discount — Use Code CHIC10

As a proud sponsor of the Grand New Year's Eve Party 2027 at Royal Albert Palace in Fords, NJ, Chic Shagun is sharing an exclusive perk with shoppers and GoDesi readers: enter coupon code CHIC10 at checkout to get a flat 10% off your New Year's Eve 2027 party tickets.

You can apply CHIC10 directly when booking tickets on [NewYearEvesParty.com](https://newyearevesparty.com) or on the [GoDesi NYE 2027 event page](https://godesi.com/events/new-year-eves-party-2027-edison). Pick out your festive look and jewelry at Chic Shagun, grab your tickets with code CHIC10, and ring in 2027 in style!`;

const TAGS = ["fashion", "chic", "nye", "discount"];

async function main() {
  const admin = await db.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { email: "desc" },
    select: { id: true, name: true, email: true },
  });
  if (!admin) throw new Error("No ADMIN user found to set as authorId");

  const existing = await db.blogPost.findFirst({
    where: { title: TITLE },
    select: { id: true, slug: true },
  });

  const post = existing
    ? await db.blogPost.update({
        where: { id: existing.id },
        data: {
          title: TITLE,
          excerpt: EXCERPT,
          body: BODY,
          coverUrl: COVER_URL,
          tags: TAGS,
          kind: "POST",
          published: true,
        },
      })
    : await db.blogPost.create({
        data: {
          slug: await uniqueBlogSlug(TITLE),
          title: TITLE,
          excerpt: EXCERPT,
          body: BODY,
          coverUrl: COVER_URL,
          tags: TAGS,
          kind: "POST",
          published: true,
          authorId: admin.id,
        },
      });

  console.log(`${existing ? "Updated" : "Created"} blog post: https://godesi.com/blog/${post.slug} (id=${post.id}, author=${admin.email})`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
