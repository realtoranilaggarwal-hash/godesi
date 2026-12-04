import Link from "next/link";
import { siteMenuLinks } from "@/lib/siteMenu";

/** Every GoDesi section as one tap-sized tile, so the home page opens on the full map of the site. */
export function HomeMenuGrid() {
  const links = siteMenuLinks().filter((link) => link.href !== "/");

  return (
    <nav
      aria-label="All GoDesi sections"
      className="grid grid-cols-4 gap-1.5 text-[11px] font-semibold leading-tight sm:grid-cols-6 sm:gap-2 sm:text-xs lg:grid-cols-8 2xl:grid-cols-10"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl bg-slate-900 px-1 py-2 text-center text-white hover:bg-slate-700"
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
