import { NextResponse } from "next/server";
import { sendOrganizerInvites } from "@/lib/organizerOutreach";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Daily (see vercel.json): "push your event to GoDesi" emails to organisers, day 0/4/10. */
function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true, results: await sendOrganizerInvites() });
}
