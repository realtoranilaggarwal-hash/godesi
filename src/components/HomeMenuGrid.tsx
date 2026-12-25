import { siteMenuLinks } from "@/lib/siteMenu";
import { DiscoMenuGrid } from "./DiscoMenuGrid";

/**
 * Full colorful piano-key GoDesi directory grid directly below the homepage
 * search box. Each tile shifts hue and plays a C-major pentatonic piano note
 * on hover/tap.
 */
export function HomeMenuGrid() {
  const allLinks = siteMenuLinks().filter(
    (link) => link.href !== "/" && link.href !== "/pooja",
  );

  return <DiscoMenuGrid links={allLinks} />;
}
