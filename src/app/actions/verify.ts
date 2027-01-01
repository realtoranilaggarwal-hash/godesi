"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { invalidateDirectory } from "@/lib/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { emailEnabled } from "@/lib/email";
import { consumeEmailOtp, issueEmailOtp } from "@/lib/otp";
import { publishAfterVerification } from "@/lib/autoApprove";
import { ensureUsername } from "@/lib/profiles";
import { payPendingPromoCode } from "@/lib/promoCodes";
import { type ActionState, fieldError } from "@/lib/actions";

export async function sendEmailOtpAction(): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in first." };
  if (user.emailVerifiedAt)
    return { success: "Your email is already verified." };
  if (!emailEnabled()) return { error: "Email sending is not configured yet." };

  const result = await issueEmailOtp(user.email);
  if (!result.ok) return { error: result.error };
  return result.delivered
    ? { success: `We sent a 6-digit code to ${user.email}.` }
    : {
        error:
          "We could not send the email just now — please try again shortly.",
      };
}

export async function verifyEmailOtpAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in first." };

  if (!user.emailVerifiedAt) {
    const code = String(formData.get("code") ?? "").replace(/\D/g, "");
    if (code.length !== 6)
      return { error: "Enter the 6-digit code from the email." };

    try {
      const result = await consumeEmailOtp(user.email, code);
      if (!result.ok) return { error: result.error };
      await db.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      });
      await publishAfterVerification(user.id);
      await ensureUsername(user.id);
      await payPendingPromoCode(user.id);
    } catch (error) {
      return fieldError(error);
    }
  }

  revalidatePath("/dashboard");
  invalidateDirectory();
  const afterVerify = cookies().get("godesi_after_verify")?.value;
  if (afterVerify) {
    cookies().delete("godesi_after_verify");
  }
  let safeRedirect = "/start?verified=1";
  if (
    afterVerify &&
    afterVerify.startsWith("/") &&
    !afterVerify.startsWith("//") &&
    !afterVerify.includes("\\")
  ) {
    try {
      const parsed = new URL(afterVerify, "https://godesi.com");
      if (parsed.origin === "https://godesi.com") {
        safeRedirect = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
    } catch {
      // Fall back to default onboarding redirect on malformed URL.
    }
  }
  // New members land on their requested destination (e.g. photo gallery) or the onboarding guide.
  redirect(safeRedirect);
}
