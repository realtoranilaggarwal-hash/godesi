import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import {
  getDriveFolderPhotos,
  getDrivePhotoToken,
} from "@/lib/googleDrivePhotos";
import { getNye2027PhotoStats } from "@/lib/nye2027PhotoState";
import {
  NYE_2027_DRIVE_FOLDER_ID,
  NYE_2027_PIXIESET_URL,
  NYE_2027_REVIEW_COOKIE,
} from "@/lib/nye2028";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Login required." }, { status: 401 });
  }

  const [photos, { hiddenKeys }] = await Promise.all([
    getDriveFolderPhotos(NYE_2027_DRIVE_FOLDER_ID),
    getNye2027PhotoStats(user.id),
  ]);
  cookies().set(NYE_2027_REVIEW_COOKIE, user.id, {
    path: "/photos/nye-2027",
    maxAge: 60 * 60 * 24 * 90,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  const visiblePhotos = photos
    .map((p) => ({
      ...p,
      key: getDrivePhotoToken(p.id),
    }))
    .filter((p) => !hiddenKeys.has(p.key));

  return NextResponse.json({
    photos: visiblePhotos,
    pixiesetUrl: NYE_2027_PIXIESET_URL,
  });
}
