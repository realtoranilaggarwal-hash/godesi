import { createHash } from "crypto";
import { db } from "@/lib/db";

const NYE_EVENT_SLUG = "new-year-eves-party-2027-edison";
export const NYE_PHOTO_AUTO_REMOVE_THRESHOLD = 2;

export function hashNyeUserActor(userId: string): string {
  return createHash("sha256")
    .update(`nye2027-actor:user:${userId}`)
    .digest("hex")
    .slice(0, 32);
}

export async function getNye2027PhotoStats(currentUserId?: string | null) {
  const rows = await db.eventPhotoUnlock.findMany({
    where: {
      method: { in: ["PHOTO_VOTE", "PHOTO_REMOVE"] },
      event: { slug: NYE_EVENT_SLUG },
    },
    select: {
      method: true,
      postUrl: true,
      ipHash: true,
      rating: true,
    },
  });

  const voteCounts = new Map<string, number>();
  const votedKeys = new Set<string>();
  const removalWeights = new Map<string, number>();
  const currentActorHash = currentUserId ? hashNyeUserActor(currentUserId) : null;

  for (const row of rows) {
    const key = (row.postUrl ?? "").trim();
    if (!key) continue;
    if (row.method === "PHOTO_VOTE") {
      voteCounts.set(key, (voteCounts.get(key) ?? 0) + 1);
      if (currentActorHash && row.ipHash === currentActorHash) {
        votedKeys.add(key);
      }
    } else if (row.method === "PHOTO_REMOVE") {
      removalWeights.set(key, (removalWeights.get(key) ?? 0) + (row.rating ?? 1));
    }
  }

  const hiddenKeys = new Set<string>();
  removalWeights.forEach((weight, key) => {
    if (weight >= NYE_PHOTO_AUTO_REMOVE_THRESHOLD) {
      hiddenKeys.add(key);
    }
  });

  return { voteCounts, votedKeys, hiddenKeys };
}
