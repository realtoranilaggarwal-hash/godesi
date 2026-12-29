"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { syncFounderBrickLink } from "@/lib/memberBricks";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff, requireUser } from "@/lib/auth";
import { notify } from "@/lib/notifications";
import { properName } from "@/lib/names";
import { type ActionState, fieldError, uniqueViolation } from "@/lib/actions";
import {
  normalizeUsername,
  usernameError,
  usernameIsPromoCode,
} from "@/lib/profiles";
import {
  PERSONAL_SOCIALS,
  splitLines,
  splitTags,
  type PersonalSocialKey,
} from "@/lib/personalProfile";
import { isSupportedVideoUrl } from "@/lib/video";
import { channelToPlaylistLink, isPlaylistLink } from "@/lib/youtubePlaylist";
import { isAlbumLink } from "@/lib/photoAlbum";
import { institutionSlug, MIN_YEAR } from "@/lib/alumni";
import { PROFILE_QUESTIONS } from "@/lib/profileQuiz";
import { normalizeBirthMonth } from "@/lib/birthMonthProfile";
import { isSafeRssUrl } from "@/lib/memberRss";

const optionalUrl = z
  .string()
  .trim()
  .url("Check your links — each one needs to start with https://")
  .optional()
  .or(z.literal("").transform(() => undefined));

/** Optional free text with a limit; the error names the field and how much to cut. */
function limitedText(label: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, {
      error: (issue) => {
        const length = String(issue.input ?? "").length;
        return `“${label}” is ${length} characters — the limit is ${max}. Please shorten it by ${length - max}.`;
      },
    })
    .optional();
}

function isValidAvatarUrl(value: string): boolean {
  if (value === "") return true;
  if (value.startsWith("/") && !value.startsWith("//") && !/\s/.test(value)) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

const schema = z.object({
  name: z.string().trim().min(2, "Your name is required"),
  username: z.string().trim().min(3, "Pick a username"),
  bio: limitedText("About me", 500),
  location: limitedText("Location", 120),
  headline: limitedText("Headline", 120),
  lookingFor: limitedText("What I am looking for", 500),
  education: limitedText("Other education", 800),
  experience: limitedText("Work & achievements", 1200),
  whatsappNumber: limitedText("WhatsApp number", 30),
  avatarUrl: z
    .string()
    .trim()
    .refine(isValidAvatarUrl, "Upload a photo or paste a valid image URL")
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export async function savePersonalProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    // Browsers count a line break as one character against maxLength but
    // submit it as \r\n, so normalise before checking lengths.
    const value = (key: string) =>
      String(formData.get(key) ?? "").replace(/\r\n/g, "\n");

    const parsed = schema.safeParse({
      name: value("name"),
      username: value("username"),
      bio: value("bio"),
      location: value("location"),
      headline: value("headline"),
      lookingFor: value("lookingFor"),
      education: value("education"),
      experience: value("experience"),
      whatsappNumber: value("whatsappNumber"),
      avatarUrl: value("avatarUrl"),
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const socials: Partial<Record<PersonalSocialKey, string | null>> = {};
    for (const social of PERSONAL_SOCIALS) {
      const link = optionalUrl.safeParse(value(social.key));
      if (!link.success) {
        return { error: `${social.label}: ${link.error.issues[0].message}` };
      }
      socials[social.key] = link.data ?? null;
    }

    const videoUrls = splitLines(value("videoUrls"), 3);
    const badVideo = videoUrls.find((url) => !isSupportedVideoUrl(url));
    if (badVideo) {
      return { error: "Videos must be YouTube or Vimeo links, one per line." };
    }
    const playlistUrl = await channelToPlaylistLink(value("playlistUrl"));
    if (playlistUrl && !isPlaylistLink(playlistUrl)) {
      return {
        error:
          "Paste a YouTube playlist or channel link (youtube.com/playlist?list=… or youtube.com/@yourchannel).",
      };
    }

    const googlePhotosParsed = optionalUrl.safeParse(value("googlePhotosUrl"));
    if (!googlePhotosParsed.success) {
      return {
        error: `Google Photos album: ${googlePhotosParsed.error.issues[0].message}`,
      };
    }
    const googlePhotosUrl = googlePhotosParsed.data ?? null;
    if (googlePhotosUrl && !isAlbumLink(googlePhotosUrl)) {
      return {
        error:
          "Google Photos album link must be an https:// link from photos.app.goo.gl or photos.google.com.",
      };
    }

    const rawBirthMonth = value("birthMonth").trim();
    const birthMonth = rawBirthMonth ? normalizeBirthMonth(rawBirthMonth) : null;
    if (rawBirthMonth && !birthMonth) {
      return { error: "Please select a valid birth month." };
    }
    const bornIn = value("bornIn").trim().slice(0, 120) || null;
    const rawRss = value("rssFeedUrl").trim();
    if (rawRss && !isSafeRssUrl(rawRss)) {
      return {
        error:
          "RSS / vlog feed link must be a valid public https:// URL (e.g. https://yourblog.substack.com/feed).",
      };
    }
    const rssFeedUrl = rawRss ? rawRss.slice(0, 300) : null;

    const existingFacts =
      user.profileFacts && typeof user.profileFacts === "object"
        ? { ...(user.profileFacts as Record<string, unknown>) }
        : {};
    if (birthMonth) existingFacts.birthMonth = birthMonth;
    else delete existingFacts.birthMonth;
    if (googlePhotosUrl) existingFacts.googlePhotosUrl = googlePhotosUrl;
    else delete existingFacts.googlePhotosUrl;
    if (bornIn) existingFacts.bornIn = bornIn;
    else delete existingFacts.bornIn;
    if (rssFeedUrl) existingFacts.rssFeedUrl = rssFeedUrl;
    else delete existingFacts.rssFeedUrl;

    const username = normalizeUsername(parsed.data.username);
    const invalid = usernameError(username);
    if (invalid) return { error: invalid };
    if (username !== user.username && (await usernameIsPromoCode(username)))
      return { error: "That username is reserved." };

    const taken = await db.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (taken && taken.id !== user.id) {
      return { error: "That username is already taken — try another." };
    }

    const schools = formData.getAll("alumniInstitution").map(String);
    const degrees = formData.getAll("alumniDegree").map(String);
    const fields = formData.getAll("alumniField").map(String);
    const cities = formData.getAll("alumniCity").map(String);
    const years = formData.getAll("alumniYear").map(String);
    const thisYear = new Date().getFullYear();
    const alumni: {
      institution: string;
      slug: string;
      degree: string | null;
      fieldOfStudy: string | null;
      city: string | null;
      endYear: number | null;
      current: boolean;
    }[] = [];
    for (let index = 0; index < schools.length; index += 1) {
      const institution = schools[index].trim().slice(0, 120);
      if (!institution) continue;
      const year = Number.parseInt(years[index] ?? "", 10);
      if (
        years[index] &&
        (Number.isNaN(year) || year < MIN_YEAR || year > thisYear + 8)
      ) {
        return { error: `Check the year for ${institution}.` };
      }
      alumni.push({
        institution,
        slug: institutionSlug(institution),
        degree: (degrees[index] ?? "").trim().slice(0, 80) || null,
        fieldOfStudy: (fields[index] ?? "").trim().slice(0, 80) || null,
        city: (cities[index] ?? "").trim().slice(0, 80) || null,
        endYear: Number.isNaN(year) ? null : year,
        current: Number.isNaN(year) ? true : year > thisYear,
      });
    }

    const previous = user.username;
    try {
      await db.user.update({
        where: { id: user.id },
        data: {
          name: parsed.data.name,
          username,
          bio: parsed.data.bio || null,
          location: parsed.data.location || null,
          headline: parsed.data.headline || null,
          lookingFor: parsed.data.lookingFor || null,
          education: parsed.data.education || null,
          experience: parsed.data.experience || null,
          whatsappNumber: parsed.data.whatsappNumber || null,
          openToWork: formData.get("openToWork") === "on",
          personalProfileHidden: formData.get("showPersonalProfile") !== "on",
          skills: splitTags(value("skills")),
          languages: splitTags(value("languages"), 10),
          videoUrls,
          playlistUrl: playlistUrl || null,
          profileFacts: existingFacts as Record<string, string>,
          avatarUrl: parsed.data.avatarUrl ?? null,
          ...socials,
        },
      });
    } catch (error) {
      // Somebody may have taken the name between the check above and here.
      if (uniqueViolation(error)) {
        return { error: "That username is already taken — try another." };
      }
      throw error;
    }
    if (previous !== username) await syncFounderBrickLink(user.id).catch(() => null);

    await db.$transaction([
      db.alumniRecord.deleteMany({ where: { userId: user.id } }),
      ...(alumni.length
        ? [
            db.alumniRecord.createMany({
              data: alumni.map((entry) => ({ ...entry, userId: user.id })),
            }),
          ]
        : []),
    ]);

    revalidatePath("/dashboard/me");
    revalidatePath("/alumni");
    revalidatePath(`/${username}`);
    revalidateTag("home-members");
    revalidateTag("wall-items");
    if (previous && previous !== username) revalidatePath(`/${previous}`);
    return {
      success:
        formData.get("showPersonalProfile") === "on"
          ? `Saved. Your profile is live at godesi.com/${username}`
          : "Saved. Your personal profile is hidden; people see only your business card.",
    };
  } catch (error) {
    return fieldError(error);
  }
}

/** Takes a handle for the signed-in member straight from the claim page. */
export async function togglePersonalProfileVisibilityAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const hide = formData.get("hide") === "1";
  await db.user.update({
    where: { id: user.id },
    data: { personalProfileHidden: hide },
  });
  revalidatePath("/dashboard/me");
  revalidatePath("/professionals");
  revalidatePath("/alumni");
  revalidateTag("home-members");
  revalidateTag("wall-items");
  if (user.username) revalidatePath(`/${user.username}`);
}

export async function claimHandleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const username = normalizeUsername(String(formData.get("username") ?? ""));
    const invalid = usernameError(username);
    if (invalid) return { error: invalid };
    if (username !== user.username && (await usernameIsPromoCode(username)))
      return { error: "That username is reserved." };

    const taken = await db.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (taken) {
      return taken.id === user.id
        ? { success: `That is already yours — godesi.com/${username}` }
        : { error: "Someone claimed that one first — try another." };
    }

    const previous = user.username;
    try {
      await db.user.update({ where: { id: user.id }, data: { username } });
    } catch (error) {
      // The unique index is the real arbiter: two people can pass the check
      // above in the same instant, and the loser must not see a raw database
      // error.
      if (uniqueViolation(error)) {
        return { error: "Someone claimed that one first — try another." };
      }
      throw error;
    }
    if (previous !== username) await syncFounderBrickLink(user.id).catch(() => null);

    revalidatePath("/", "layout");
    revalidatePath("/dashboard/me");
    revalidatePath("/claim");
    revalidatePath("/claim-business");
    revalidatePath(`/${username}`);
    if (previous && previous !== username) revalidatePath(`/${previous}`);
    return { success: `Yours — your page is live at godesi.com/${username}` };
  } catch (error) {
    return fieldError(error);
  }
}

/**
 * The get-to-know-me quiz: saves {question key → answer} onto
 * User.profileFacts so the public profile shows a friendly Q&A card.
 * Only known question keys and non-empty answers are kept.
 */
export async function saveProfileQuizAction(input: Record<string, string>) {
  const user = await requireUser();
  const existing =
    user.profileFacts && typeof user.profileFacts === "object"
      ? (user.profileFacts as Record<string, unknown>)
      : {};
  const preserved: Record<string, string> = {};
  for (const key of ["birthMonth", "googlePhotosUrl", "bornIn", "rssFeedUrl"] as const) {
    if (typeof existing[key] === "string" && existing[key].trim()) {
      preserved[key] = existing[key];
    }
  }
  const clean: Record<string, string> = {};
  for (const question of PROFILE_QUESTIONS) {
    const value = (input?.[question.key] ?? "").trim().slice(0, 200);
    if (value) clean[question.key] = value;
  }
  await db.user.update({
    where: { id: user.id },
    data: { profileFacts: { ...preserved, ...clean } },
  });
  revalidatePath("/start");
  revalidatePath("/dashboard/me");
  if (user.username) revalidatePath(`/${user.username}`);
  return { saved: Object.keys(clean).length };
}

/** One-tap answer to "show or hide my personal profile?" from the guides. */
export async function setPersonalProfileHiddenAction(formData: FormData) {
  const user = await requireUser();
  await db.user.update({
    where: { id: user.id },
    data: { personalProfileHidden: formData.get("hidden") === "1" },
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/me");
  revalidatePath("/start");
  revalidatePath("/alumni");
  if (user.username) revalidatePath(`/${user.username}`);
  revalidateTag("home-members");
  revalidateTag("wall-items");
}

const staffAvatarSchema = z.object({
  userId: z.string().trim().min(1),
  avatarUrl: z
    .string()
    .trim()
    .refine(
      isValidAvatarUrl,
      "Please upload a photo or enter a valid image URL",
    ),
});

/** Staff-only: update or clear any member's profile picture from their public profile. */
export async function staffUpdateAvatarAction(
  userId: string,
  avatarUrl: string | null,
): Promise<{ ok?: true; avatarUrl?: string | null; error?: string }> {
  try {
    await requireStaff();
    const parsed = staffAvatarSchema.safeParse({
      userId,
      avatarUrl: avatarUrl ?? "",
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid image URL" };
    }
    const cleanUrl = parsed.data.avatarUrl || null;
    const target = await db.user.findUnique({
      where: { id: parsed.data.userId },
      select: { id: true, username: true },
    });
    if (!target) return { error: "Member not found" };

    await db.user.update({
      where: { id: target.id },
      data: { avatarUrl: cleanUrl },
    });
    if (target.username) revalidatePath(`/${target.username}`);
    revalidatePath("/");
    revalidatePath("/members");
    revalidatePath("/alumni");
    revalidatePath("/dashboard/me");
    revalidateTag("home-members");
    revalidateTag("wall-items");
    return { ok: true, avatarUrl: cleanUrl };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return { error: "Staff access required" };
    }
    return fieldError(error);
  }
}

/** Connect / follow (or disconnect) another member on GoDesi using ChatterFollow. */
export async function toggleMemberConnectAction(
  targetUserId: string,
  eliteSlug?: string | null,
): Promise<{
  connected?: boolean;
  followerCount?: number;
  error?: string;
}> {
  try {
    const user = await requireUser();
    const targetId = targetUserId.trim();
    if (!targetId || targetId === user.id) {
      return { error: "You cannot connect with yourself." };
    }

    const target = await db.user.findUnique({
      where: { id: targetId },
      select: { id: true, username: true, bannedAt: true },
    });
    if (!target || target.bannedAt) {
      return { error: "Member not found." };
    }

    const blocked = await db.chatterBlock.findFirst({
      where: {
        OR: [
          { blockerId: user.id, blockedId: target.id },
          { blockerId: target.id, blockedId: user.id },
        ],
      },
      select: { blockerId: true },
    });
    if (blocked) {
      return { error: "Unable to connect with this member." };
    }

    const key = {
      followerId_followingId: { followerId: user.id, followingId: target.id },
    };
    const existing = await db.chatterFollow.findUnique({
      where: key,
      select: { followerId: true },
    });

    let connected: boolean;
    if (existing) {
      await db.chatterFollow.delete({ where: key });
      connected = false;
    } else {
      await db.chatterFollow.create({
        data: { followerId: user.id, followingId: target.id },
      });
      connected = true;
      await notify({
        userId: target.id,
        title: `${properName(user.name)} connected with you on GoDesi`,
        href: user.username ? `/${user.username}` : "/professionals",
      }).catch(() => null);
    }

    const followerCount = await db.chatterFollow.count({
      where: { followingId: target.id },
    });

    if (target.username) revalidatePath(`/${target.username}`);
    if (user.username) revalidatePath(`/${user.username}`);
    if (eliteSlug) revalidatePath(`/desi-elite/${eliteSlug}`);
    revalidatePath("/professionals");
    revalidatePath("/desi-elite");

    return { connected, followerCount };
  } catch (error) {
    return fieldError(error);
  }
}
