"use client";

import { useState } from "react";
import { setDealPhotoAction } from "@/app/actions/deals";
import { ImageDropzone } from "@/components/ImageDropzone";

/** "Add photo" on an existing deal: uploads (compressed) then attaches the URL. */
export function DealPhotoButton({ id, hasPhoto }: { id: string; hasPhoto: boolean }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs font-semibold text-indigo-700 hover:underline"
      >
        {hasPhoto ? "Change photo" : "Add photo"}
      </button>
    );
  }
  return (
    <div className="w-full">
      <ImageDropzone
        purpose="logo"
        compact
        onUploaded={async (url) => {
          await setDealPhotoAction(id, url);
          setOpen(false);
        }}
      />
    </div>
  );
}
