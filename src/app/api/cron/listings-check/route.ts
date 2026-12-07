import { NextResponse } from "next/server";
import { sendListingAvailabilityChecks } from "@/lib/listingCheck";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Daily (see vercel.json): ask Buy & sell sellers if month-old items are still for sale. */
function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    ok: true,
    results: await sendListingAvailabilityChecks(),
  });
}
