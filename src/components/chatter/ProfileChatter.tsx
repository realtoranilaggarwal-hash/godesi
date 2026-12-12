import Link from "next/link";
import {
  memberChatter,
  viewerState,
  type ChatterPostRow,
} from "@/lib/chatter";
import { uploadsEnabled } from "@/lib/uploads";
import { Card } from "@/components/ui";
import { ChatterComposer } from "@/components/chatter/ChatterComposer";
import { ChatterPostCard } from "@/components/chatter/ChatterPostCard";

const PROMPTS = [
  "👋 Why I joined GoDesi",
  "❓ A question I have",
  "💡 Feedback for GoDesi",
  "🤝 What I can help with",
];

/** A member's Chatter posts on their profile, with replies from other members. */
export async function ProfileChatter({
  authorId,
  firstName,
  profilePath,
  viewerId,
}: {
  authorId: string;
  firstName: string;
  profilePath: string;
  viewerId: string | null;
}) {
  const threads = await memberChatter(authorId);
  const viewer = await viewerState(
    viewerId,
    threads.flatMap((thread) => [thread.comment, ...thread.replies]),
  );
  if (viewer.blocked.has(authorId)) return null;
  const shown = threads.map((thread) => ({
    comment: thread.comment,
    replies: thread.replies.filter(
      (reply) => !viewer.blocked.has(reply.author.id),
    ),
  }));
  const isOwner = viewerId === authorId;
  const uploads = uploadsEnabled();
  const signIn = `/login?next=${encodeURIComponent(profilePath)}`;
  const card = (row: ChatterPostRow, onWall: boolean) => (
    <ChatterPostCard
      key={row.id}
      post={row}
      viewerId={viewerId}
      liked={viewer.liked.has(row.id)}
      following={viewer.following.has(row.author.id)}
      uploads={uploads}
      stayOn={profilePath}
      canRemove={isOwner && onWall}
    />
  );

  return (
    <Card id="chatter" className="scroll-mt-24 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">
          💬 {isOwner ? "Your chatter" : `Chat with ${firstName}`}
        </h2>
        <Link
          href="/chatter"
          className="text-sm font-semibold text-indigo-700 hover:underline"
        >
          All GoDesi chatter →
        </Link>
      </div>
      {isOwner ? (
        <>
          <p className="text-sm text-slate-600">
            Say hello to the community. Members can reply right here, and your
            post also shows on GoDesi Chatter.
          </p>
          <ul className="flex flex-wrap gap-1.5 text-xs font-semibold text-indigo-800">
            {PROMPTS.map((prompt) => (
              <li key={prompt} className="rounded-full bg-indigo-50 px-2.5 py-1">
                {prompt}
              </li>
            ))}
          </ul>
          <ChatterComposer
            stayOn={profilePath}
            uploads={uploads}
            placeholder="Why did you join GoDesi? Any question or feedback? Tell the community…"
          />
        </>
      ) : viewerId ? (
        <ChatterComposer
          stayOn={profilePath}
          profileUserId={authorId}
          uploads={uploads}
          placeholder={`Say hi to ${firstName}, ask a question or share a suggestion…`}
        />
      ) : (
        <p className="text-sm text-slate-600">
          {shown.length ? "" : `Be the first to welcome ${firstName}. `}
          <Link href={signIn} className="font-semibold text-indigo-700 underline">
            Log in
          </Link>{" "}
          to post or reply.
        </p>
      )}
      {shown.map(({ comment, replies }) => (
        <div key={comment.id} className="space-y-2">
          {card(comment, comment.author.id !== authorId)}
          {replies.length || viewerId ? (
            <div className="space-y-2 pl-6 sm:pl-10">
              {replies.map((reply) =>
                card(reply, comment.author.id !== authorId),
              )}
              {viewerId ? (
                <details>
                  <summary className="cursor-pointer text-xs font-semibold text-indigo-700">
                    Reply
                  </summary>
                  <div className="mt-2">
                    <ChatterComposer
                      parentId={comment.id}
                      stayOn={profilePath}
                      uploads={uploads}
                    />
                  </div>
                </details>
              ) : null}
            </div>
          ) : null}
        </div>
      ))}
    </Card>
  );
}
