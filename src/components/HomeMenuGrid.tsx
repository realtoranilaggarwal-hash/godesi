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
      className="grid grid-cols-5 gap-1 text-[10px] font-semibold leading-[1.1] sm:grid-cols-8 sm:gap-1.5 sm:text-[11px] lg:grid-cols-10 2xl:grid-cols-12"
    >
      {links.map((link, i) => (
        <Link
          key={link.href}
          href={link.href}
          className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg border px-0.5 py-1 text-center ${TILE_COLORS[i % TILE_COLORS.length]}`}
        >
          <span aria-hidden className="text-base leading-none">
            {link.icon}
          </span>
          <span className="line-clamp-2 break-words">{link.label}</span>
        </Link>
      ))}
    </nav>
  );
}
