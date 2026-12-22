import { PostAnything } from "@/components/PostAnything";

/**
 * Sticky left-side posting navigation shared across standalone posting pages
 * (/leads/new, /jobs/new, /events/new, /clubs/new, /connect/new, /religious/new,
 * /news/report, /rishta/new, /wedding/requirements/new).
 */
export function PostingLeftRail({ activeHref }: { activeHref?: string }) {
  return (
    <aside
      data-posting-left-rail
      aria-label="Everything you can post on GoDesi"
      className="w-full shrink-0 lg:sticky lg:top-32 lg:w-64 lg:self-start"
    >
      <PostAnything
        title="Everything you can post on GoDesi"
        layout="sidebar"
        keepLeftNav
        activeHref={activeHref}
      />
    </aside>
  );
}
