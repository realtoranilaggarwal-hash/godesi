import Link from "next/link";
import { siteMenuLinks } from "@/lib/siteMenu";

const TILE_COLORS = [
  "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100",
  "border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100",
  "border-rose-200 bg-rose-50 text-rose-900 hover:bg-rose-100",
  "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
  "border-violet-200 bg-violet-50 text-violet-900 hover:bg-violet-100",
  "border-orange-200 bg-orange-50 text-orange-900 hover:bg-orange-100",
  "border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100",
  "border-pink-200 bg-pink-50 text-pink-900 hover:bg-pink-100",
];

/** Every GoDesi section as one tap-sized tile, so the home page opens on the full map of the site. */
export function HomeMenuGrid() {
  const links = siteMenuLinks().filter((link) => link.href !== "/");

  return (
    <nav
      aria-label="All GoDesi sections"
      className="grid grid-cols-4 gap-1.5 text-[11px] font-semibold leading-tight sm:grid-cols-6 sm:gap-2 sm:text-xs lg:grid-cols-8 2xl:grid-cols-10"
    >
      {links.map((link, i) => (
        <Link
          key={link.href}
          href={link.href}
          className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-center ${TILE_COLORS[i % TILE_COLORS.length]}`}
        >
          <span aria-hidden className="text-lg leading-none sm:text-xl">
            {link.icon}
          </span>
          <span className="break-words">{link.label}</span>
        </Link>
      ))}
    </nav>
  );
}
