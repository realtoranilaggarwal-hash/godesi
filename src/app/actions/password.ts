"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, hashPassword, isBlockedEmail } from "@/lib/auth";
import { type ActionState, fieldError } from "@/lib/actions";
import { emailEnabled, noAccountEmail, sendEmail } from "@/lib/email";
import { consumeEmailOtp, issueEmailOtp } from "@/lib/otp";
import { canonicalEmail } from "@/lib/signupGuard";
import { publishAfterVerification } from "@/lib/autoApprove";
import { ensureUsername } from "@/lib/profiles";
import { payPendingPromoCode } from "@/lib/promoCodes";

async function findAccount(email: string) {
  return db.user.findFirst({
    where: { OR: [{ email }, { emailCanonical: canonicalEmail(email) }] },
    select: { id: true, email: true, bannedAt: true, emailVerifiedAt: true },
  });
}

/** Step 1: email a reset code. Says the same thing whether the account exists or not. */
export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!z.string().email().safeParse(email).success) {
    return { error: "Enter the email you joined with." };
  }
  if (!emailEnabled()) {
    return {
      error:
        "Password reset emails are not switched on yet — email us and we will sort it out.",
    };
  }

  try {
    const account = await findAccount(email);
    if (account && !account.bannedAt && !isBlockedEmail(account.email)) {
      // A cooldown refusal falls through: the code sent a moment ago is
      // still valid, and the page must read the same for every address.
      const result = await issueEmailOtp(account.email, "reset");
      if (result.ok && !result.delivered) {
        return {
          error:
            "We could not send the email just now — please try again shortly.",
        };
      }
    } else {
      const { subject, html } = noAccountEmail();
      await sendEmail({ to: email, subject, html });
    }
  } catch (error) {
    return fieldError(error);
  }
  redirect(`/forgot-password?email=${encodeURIComponent(email)}&sent=1`);
}

/** Step 2: code + new password, then signed straight in. */
export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (code.length !== 6)
    return { error: "Enter the 6-digit code from the email." };
  if (password.length < 8)
    return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "The two passwords do not match." };

  try {
    const account = await findAccount(email);
    if (!account || account.bannedAt || isBlockedEmail(account.email)) {
      return {
        error: "That code is not right — check the email and try again.",
      };
    }
    const passwordHash = await hashPassword(password);
    const result = await consumeEmailOtp(account.email, code);
    if (!result.ok) return { error: result.error };

    await db.user.update({
      where: { id: account.id },
      data: { passwordHash, emailVerifiedAt: new Date() },
    });
    if (!account.emailVerifiedAt) await publishAfterVerification(account.id);
    await ensureUsername(account.id);
    await payPendingPromoCode(account.id);
    await createSession(account.id);
  } catch (error) {
    return fieldError(error);
  }
  redirect("/dashboard?password=reset");
}
