import Link from "next/link";
import { Card } from "@/components/ui";
import { properName } from "@/lib/names";
import { thumbImage } from "@/lib/proxyImage";

export type ConnectedMember = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  headline: string | null;
  eliteSlug?: string | null;
};

export function MemberConnectionsCard({
  memberName,
  followers,
  following,
  followerCount,
  followingCount,
}: {
  memberName: string;
  followers: ConnectedMember[];
  following: ConnectedMember[];
  followerCount: number;
  followingCount: number;
}) {
  // Combine unique connected people (followers + following) for a clean visual network strip.
  const seen = new Set<string>();
  const combined: ConnectedMember[] = [];
  for (const person of [...followers, ...following]) {
    if (seen.has(person.id)) continue;
    seen.add(person.id);
    combined.push(person);
  }

  return (
    <Card className="border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-white to-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">
          🤝 Network &amp; Connections
        </h2>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-indigo-900">
            {followerCount} {followerCount === 1 ? "Follower" : "Followers"}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
            Following {followingCount}
          </span>
        </div>
      </div>

      {combined.length ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {combined.slice(0, 12).map((person) => {
            const href = person.username
              ? `/${person.username}`
              : person.eliteSlug
                ? `/desi-elite/${person.eliteSlug}`
                : null;
            const inner = (
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-indigo-300">
                {person.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumbImage(person.avatarUrl, 384)}
                    alt={person.name}
                    className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover object-top"
                  />
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-xs font-black text-white">
                    {person.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {properName(person.name)}
                    {person.eliteSlug ? " ⭐" : ""}
                  </p>
                  {person.headline ? (
                    <p className="truncate text-[11px] text-slate-500">
                      {person.headline}
                    </p>
                  ) : person.username ? (
                    <p className="truncate text-[11px] text-slate-400">
                      @{person.username}
                    </p>
                  ) : null}
                </div>
              </div>
            );
            return href ? (
              <Link key={person.id} href={href}>
                {inner}
              </Link>
            ) : (
              <div key={person.id}>{inner}</div>
            );
          })}
        </div>
      ) : (
        <p className="mt-2 text-xs text-slate-600">
          Be the first to connect with {properName(memberName)} on GoDesi using
          the <strong>Connect / Follow</strong> button above.
        </p>
      )}
    </Card>
  );
}
