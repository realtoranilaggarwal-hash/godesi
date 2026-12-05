import Link from "next/link";
import { siteMenuLinks } from "@/lib/siteMenu";

/** Every GoDesi section as one tap-sized tile, so the home page opens on the full map of the site. */
export function HomeMenuGrid() {
  const links = siteMenuLinks().filter((link) => link.href !== "/");

  return (
    <nav
      aria-label="All GoDesi sections"
      className="grid grid-cols-5 gap-1 text-[10px] font-semibold leading-[1.1] sm:grid-cols-8 sm:gap-1.5 sm:text-[11px] lg:grid-cols-10 2xl:grid-cols-12"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg bg-slate-900 px-0.5 py-1 text-center text-white hover:bg-slate-700"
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
