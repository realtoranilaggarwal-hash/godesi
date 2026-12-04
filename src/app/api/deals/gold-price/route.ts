import { NextResponse } from "next/server";
import { goldPriceForBusiness } from "@/lib/deals";

export const dynamic = "force-dynamic";

const HEADERS = {
  "access-control-allow-origin": "*",
  "cache-control": "public, s-maxage=120, stale-while-revalidate=600",
};

/** A jeweler's daily 1 oz gold bar price, for network sites: ?business=<slug>. */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("business")?.trim();
  const price = slug ? await goldPriceForBusiness(slug) : null;
  if (!price) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: HEADERS });
  }
  return NextResponse.json(price, { headers: HEADERS });
}
