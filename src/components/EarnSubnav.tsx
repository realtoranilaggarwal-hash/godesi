import Link from "next/link";
import { EARN_ARTICLE_SLUG, EARN_IDEA_COUNT } from "@/lib/earnIdeas";

const LINKS = [
  { href: "/earn/side-hustles", label: `💡 ${EARN_IDEA_COUNT} side hustle ideas` },
  { href: "/earn/online-jobs", label: "🏠 Online & flexible jobs" },
  { href: "/earn/affiliate-programs", label: "🤝 Affiliate programs" },
  { href: `/blog/${EARN_ARTICLE_SLUG}`, label: "📖 Read: 50+ ways to make extra money" },
];

export function EarnSubnav({ current }: { current?: string }) {
  return (
    <nav aria-label="Money & Side Hustles" className="flex flex-wrap gap-2">
      {LINKS.filter((link) => link.href !== current).map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800 hover:border-emerald-400"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function EarnBackLink() {
  return (
    <Link href="/earn" className="text-sm font-semibold text-indigo-700 hover:underline">
      ← Money & Side Hustles
    </Link>
  );
}
