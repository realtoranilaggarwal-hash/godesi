import { db } from "@/lib/db";
import { blogSummary, STATIC_BLOG_POSTS } from "@/lib/blog";
import { siteUrl } from "@/lib/format";
import { cachedFeed } from "@/lib/rss";

export const dynamic = "force-dynamic";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET() {
  return cachedFeed("blog", build);
}

async function build() {
  const base = siteUrl();
  const dbPosts = await db.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
    take: 30,
  });
  const dbSlugs = new Set(dbPosts.map((p) => p.slug));
  const posts = [
    ...STATIC_BLOG_POSTS.filter((p) => !dbSlugs.has(p.slug)),
    ...dbPosts,
  ]
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .slice(0, 30);

  const items = posts
    .map(
      (post) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${base}/blog/${post.slug}</link>
      <guid>${base}/blog/${post.slug}</guid>
      <pubDate>${post.publishedAt.toUTCString()}</pubDate>
      <description>${escapeXml(blogSummary(post))}</description>
    </item>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Godesi blog</title>
    <link>${base}/blog</link>
    <description>Updates, guides and what's new on Godesi.</description>
${items}
  </channel>
</rss>`;

  return xml;
}
