import { NextResponse } from "next/server";
import {
  findAvailableEliteSpeakers,
  findBusinessesByName,
  findProfilesByName,
} from "@/lib/peopleLookup";

export const dynamic = "force-dynamic";

/** Live "is this person, business or available Elite speaker on GoDesi?" lookup. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") ?? "").slice(0, 80);
  const city = (params.get("city") ?? "").slice(0, 80);
  const category = (params.get("category") ?? "").slice(0, 80);
  const suggested = params.get("suggested") === "1";

  if (suggested && !q.trim()) {
    const elite = await findAvailableEliteSpeakers({
      city,
      category,
      take: 8,
    });
    return NextResponse.json({ matches: [], businesses: [], elite });
  }

  const [matches, businesses, elite] = await Promise.all([
    findProfilesByName(q),
    findBusinessesByName(q),
    findAvailableEliteSpeakers({ query: q, city, category, take: 5 }),
  ]);
  return NextResponse.json({ matches, businesses, elite });
}
