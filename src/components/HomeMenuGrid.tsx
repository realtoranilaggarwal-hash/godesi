import { siteMenuLinks } from "@/lib/siteMenu";
import { DiscoMenuGrid } from "./DiscoMenuGrid";

/** Every GoDesi section as one tap-sized tile, so the home page opens on the full map of the site. */
export function HomeMenuGrid() {
  return (
    <DiscoMenuGrid links={siteMenuLinks().filter((link) => link.href !== "/" && link.href !== "/pooja")} />
  );
}
