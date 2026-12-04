import { NextResponse } from "next/server";
import { sendGoldPriceReminders } from "@/lib/goldReminder";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Daily 9 AM New York (see vercel.json): remind jewelers to type today's gold price. */
function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true, results: await sendGoldPriceReminders() });
}
