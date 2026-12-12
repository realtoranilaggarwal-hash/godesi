import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/format";
import { normalizeUsername, RESERVED_USERNAMES } from "@/lib/profiles";
import { vCard } from "@/lib/vcard";

/** "Save contact" on a scanned personal QR: name, WhatsApp and public links. */
export async function GET(
  _request: Request,
  { params }: { params: { username: string } },
) {
  const username = normalizeUsername(decodeURIComponent(params.username));
  const user = RESERVED_USERNAMES.has(username)
    ? null
    : await db.user.findUnique({
        where: { username },
        select: {
          username: true,
          name: true,
          headline: true,
          location: true,
          whatsappNumber: true,
          websiteUrl: true,
          personalProfileHidden: true,
          bannedAt: true,
        },
      });
  if (!user?.username || user.personalProfileHidden || user.bannedAt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const cardUrl = `${siteUrl()}/${user.username}`;
  const file = vCard({
    name: user.name,
    phone: user.whatsappNumber,
    website: user.websiteUrl,
    cardUrl,
    address: user.location,
    note: `${user.headline ? `${user.headline} — ` : ""}saved from GoDesi (${cardUrl})`,
  });
  return new NextResponse(file, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${user.username}.vcf"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
