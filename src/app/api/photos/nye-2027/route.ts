import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import {
  getDriveFolderPhotos,
  getDrivePhotoToken,
} from "@/lib/googleDrivePhotos";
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

  const photos = await getDriveFolderPhotos(NYE_2027_DRIVE_FOLDER_ID);
  cookies().set(NYE_2027_REVIEW_COOKIE, user.id, {
    path: "/photos/nye-2027",
    maxAge: 60 * 60 * 24 * 90,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return NextResponse.json({
    photos: photos.map((p) => ({
      ...p,
      key: getDrivePhotoToken(p.id),
    })),
    pixiesetUrl: NYE_2027_PIXIESET_URL,
  });
}
