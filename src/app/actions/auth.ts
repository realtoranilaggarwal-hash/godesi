"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { verifyRecaptcha } from "@/lib/recaptcha";
import { db } from "@/lib/db";
import {
  createSession,
  destroySession,
  hashPassword,
  isBlockedEmail,
  verifyPassword,
} from "@/lib/auth";
import type { Role } from "@prisma/client";
import { type ActionState, fieldError, uniqueViolation } from "@/lib/actions";
import { emailEnabled } from "@/lib/email";
import { issueEmailOtp } from "@/lib/otp";
import { creditReferral } from "@/lib/referrals";
import { findPromoCode, payPendingPromoCode } from "@/lib/promoCodes";
import { welcomeFoundingMember } from "@/lib/founding";
import { awardOfferPickPoints } from "@/lib/rewardsQueries";
import { canonicalEmail, screenSignup } from "@/lib/signupGuard";
import {
  normalizeUsername,
  usernameError,
  usernameIsPromoCode,
} from "@/lib/profiles";
import { assignMemberBrick } from "@/lib/memberBricks";
import {
  cleanOfferPhone,
  parseOfferContact,
  parseOfferInterests,
} from "@/lib/offerInterests";
import { parseJoinGoals } from "@/lib/joinGoals";

/**
 * A name claimed on the homepage. It is only kept if it is still free when the
 * account is created, so two people racing for one name cannot both get it.
 */
async function claimedUsername(value: FormDataEntryValue | null) {
  const username = normalizeUsername(typeof value === "string" ? value : "");
  if (!username || usernameError(username)) return null;
  if (await usernameIsPromoCode(username)) return null;
  const taken = await db.user.findUnique({
    where: { username },
    select: { id: true },
  });
  return taken ? null : username;
}

/** The visitor's address, as Vercel forwards it. */
function clientIp() {
  const forwarded = headers().get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || null;
}

/** Only same-site paths may be used as a post-auth destination. */
function safeNext(value: FormDataEntryValue | null) {
  const raw = typeof value === "string" ? value : "";
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : null;
}

const signupSchema = z.object({
  name: z.string().min(2, "Please enter your name"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  /// PROFESSIONAL is a BUSINESS account whose card is an individual, not a shop.
  role: z.enum(["BUSINESS", "PROFESSIONAL", "CLIENT"]),
});

/**
 * The optional "Referred by or promo code" box: a live promo code, or the
 * username of the member who invited them.
 */
async function signupCode(
  raw: FormDataEntryValue | null,
): Promise<{ promo?: string; referrer?: string } | { error: string }> {
  const typed = String(raw ?? "").trim();
  if (!typed) return {};
  const promo = await findPromoCode(typed);
  if (promo) return { promo: promo.code };
  const username = normalizeUsername(typed.replace(/^@/, ""));
  const referrer = username
    ? await db.user.findUnique({
        where: { username },
        select: { id: true },
      })
    : null;
  if (referrer) return { referrer: username };
  return {
    error: `We couldn't find "${typed}". Check the code or username, or leave the box empty.`,
  };
}

export async function signupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let target = "/";
  try {
    const parsed = signupSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      role: formData.get("role"),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0].message };
    }
    if (
      !(await verifyRecaptcha(
        String(formData.get("g-recaptcha-response") ?? ""),
      ))
    )
      return { error: "Please tick the I'm-not-a-robot box." };
    const email = parsed.data.email.toLowerCase();
    if (isBlockedEmail(email)) {
      return { error: "This email domain is not permitted on GoDesi.com." };
    }
    const ip = clientIp();
    const verdict = await screenSignup({
      name: parsed.data.name,
      email,
      ip,
      trap: String(formData.get("website") ?? ""),
    });
    if (!verdict.ok) return { error: verdict.reason };

    const offerInterests = parseOfferInterests(formData.getAll("offers"));
    const offerPhone = cleanOfferPhone(formData.get("offerPhone"));
    const offerContactOk =
      offerInterests.length > 0 &&
      parseOfferContact(formData.get("offerContact"));

    const joinGoals = parseJoinGoals(formData.getAll("goals"));
    // "Business owner" at signup means a card to build: /start and the
    // profile bar follow the business track (professionals share the role).
    if (parsed.data.role === "BUSINESS" && !joinGoals.includes("business-profile"))
      joinGoals.unshift("business-profile");

    const code = await signupCode(formData.get("refCode"));
    if ("error" in code) return { error: code.error };

    const role: Role = parsed.data.role === "CLIENT" ? "CLIENT" : "BUSINESS";
    const claimed = await claimedUsername(formData.get("username"));
    const cleanOptional = (key: string, max: number) =>
      String(formData.get(key) ?? "")
        .replace(/\r\n/g, "\n")
        .trim()
        .slice(0, max) || null;
    const signupLocation = cleanOptional("location", 120);
    const signupLookingFor = cleanOptional("lookingFor", 500);
    const signupBio = cleanOptional("bio", 500);
    const signupBornIn = cleanOptional("bornIn", 120);
    const account = {
      name: parsed.data.name.trim(),
      email,
      emailCanonical: canonicalEmail(email),
      signupIp: ip,
      role,
      passwordHash: await hashPassword(parsed.data.password),
      ...(signupLocation ? { location: signupLocation } : {}),
      ...(signupLookingFor ? { lookingFor: signupLookingFor } : {}),
      ...(signupBio ? { bio: signupBio } : {}),
      ...(signupBornIn ? { profileFacts: { bornIn: signupBornIn } } : {}),
      offerInterests,
      offerPhone,
      offerInterestsAt: offerInterests.length ? new Date() : null,
      offerContactOk,
      offerContactAt: offerContactOk ? new Date() : null,
      joinGoals,
      joinGoalsAt: joinGoals.length ? new Date() : null,
      pendingPromoCode: code.promo ?? null,
      morningEmailAt:
        formData.get("morningEmail") === "on" ? new Date() : null,
      // Everyone gets the morning email by default; unticking is an opt-out.
      morningOptOutAt:
        formData.get("morningEmail") === "on" ? null : new Date(),
    };

    // The name may be gone between the check and the insert. Losing that race
    // must not lose the signup, so the account is created without a name and
    // the member picks another one on their profile.
    let username = claimed;
    let user = await db.user
      .create({ data: { ...account, username } })
      .catch((error: unknown) => {
        if (username && uniqueViolation(error)) return null;
        throw error;
      });
    if (!user) {
      username = null;
      user = await db.user.create({ data: { ...account, username: null } });
    }
    await createSession(user.id);
    await assignMemberBrick(user.id);
    cookies().set("godesi_joined", "1", {
      path: "/",
      maxAge: 300,
      sameSite: "lax",
    });
    await creditReferral(user.id, code.referrer);
    await welcomeFoundingMember(user.id);
    await awardOfferPickPoints(user.id, offerInterests);
    // Promo coins wait for a verified email, so fake addresses earn nothing.
    if (!emailEnabled()) await payPendingPromoCode(user.id);

    const nextPath = safeNext(formData.get("next"));
    if (emailEnabled()) {
      await issueEmailOtp(email);
      if (nextPath) {
        cookies().set("godesi_after_verify", nextPath, {
          path: "/",
          maxAge: 1800,
          httpOnly: true,
          sameSite: "lax",
        });
      }
      target = "/verify-email";
    } else {
      target = nextPath ?? "/start";
    }
  } catch (error) {
    return fieldError(error);
  }
  revalidatePath("/", "layout");
  redirect(target);
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let target = "/";
  try {
    const email = String(formData.get("email") ?? "").toLowerCase();
    const password = String(formData.get("password") ?? "");
    if (isBlockedEmail(email)) {
      return { error: "This account is not permitted on GoDesi.com." };
    }
    const user = await db.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return {
        error:
          "Invalid email or password. Forgot it? Use the link below the password box — or if you joined with Google or Facebook, use that button above.",
      };
    }
    if (user.bannedAt) {
      return {
        error:
          "This account has been suspended. Email support if you think that is a mistake.",
      };
    }
    await createSession(user.id);
    target =
      safeNext(formData.get("next")) ??
      (user.role === "ADMIN"
        ? "/admin"
        : user.role === "MODERATOR"
          ? "/admin/content"
          : "/");
  } catch (error) {
    return fieldError(error);
  }
  revalidatePath("/", "layout");
  redirect(target);
}

export async function logoutAction() {
  destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}
