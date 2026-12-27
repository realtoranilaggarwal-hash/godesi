import { db } from "@/lib/db";
import { findBlockedTerm } from "@/lib/moderation";
import { notify } from "@/lib/notifications";
import { chatterExcerpt, chatterPath } from "@/lib/chatter";
import { properName } from "@/lib/names";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

/**
 * Generates a warm, helpful, engaging GoDesi AI reply for a brand-new
 * top-level Gapodi / Chatter post so no member's question sits unanswered.
 * Fails silently if Gemini is not configured or times out.
 */
export async function maybeAutoReplyChatterPost({
  postId,
  authorId,
  authorName,
  body,
  topic,
  city,
  language,
}: {
  postId: string;
  authorId: string;
  authorName: string;
  body: string;
  topic: string;
  city: string | null;
  language: string;
}): Promise<boolean> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return false;
  const trimmed = body.trim();
  if (trimmed.length < 12) return false;

  try {
    // Pick the official GoDesi community admin account as the AI responder.
    const responder = await db.user.findFirst({
      where: { role: "ADMIN" },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true },
    });
    if (!responder || responder.id === authorId) return false;

    const firstName = properName(authorName).split(/\s+/)[0] || "friend";
    const prompt = [
      "You are GoDesi AI, the warm, knowledgeable community host on GoDesi.com (a South Asian community & business network in the US/India).",
      "Write a short, genuinely helpful, conversational reply (2-4 sentences, max 420 characters) to the member's Gapodi/Chatter post below.",
      "Rules:",
      "- Address the member warmly by first name.",
      "- Give practical, accurate context on their question or topic.",
      "- If the topic involves immigration, legal, tax, or medical questions, briefly note '(not legal/medical/tax advice)' and still give helpful general context.",
      "- End with one engaging question inviting other GoDesi community members to share their experience.",
      "- Plain text only (no markdown headings, no bullet lists, no hashtags).",
      `Member first name: ${firstName}`,
      `Topic: ${topic}${city ? ` · City: ${city}` : ""}`,
      `Post: ${trimmed.slice(0, 900)}`,
    ].join("\n");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    let replyText = "";
    try {
      const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 220 },
        }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      replyText =
        data.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? "")
          .join("")
          .trim() ?? "";
    } finally {
      clearTimeout(timer);
    }

    if (!replyText || replyText.length < 20) return false;
    const cleanReply = `✨ GoDesi AI: ${replyText.replace(/^✨?\s*GoDesi AI:\s*/i, "").slice(0, 560)}`;
    if (findBlockedTerm(cleanReply)) return false;

    await db.$transaction([
      db.chatterPost.create({
        data: {
          authorId: responder.id,
          body: cleanReply,
          topic,
          city,
          language: language || "en",
          tags: [],
          parentId: postId,
        },
      }),
      db.chatterPost.update({
        where: { id: postId },
        data: { replyCount: { increment: 1 } },
      }),
    ]);

    await notify({
      userId: authorId,
      title: "GoDesi AI replied to your Gapodi post",
      body: chatterExcerpt(cleanReply, 120),
      href: chatterPath(postId),
    });

    return true;
  } catch {
    return false;
  }
}
