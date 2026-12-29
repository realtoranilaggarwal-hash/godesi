"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageDropzone } from "@/components/ImageDropzone";
import { staffUpdateAvatarAction } from "@/app/actions/profile";

export function StaffAvatarEditor({
  userId,
  memberName,
  currentAvatarUrl,
  businessLogoUrl,
}: {
  userId: string;
  memberName: string;
  currentAvatarUrl: string | null;
  businessLogoUrl: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(currentAvatarUrl ?? "");
  const [urlInput, setUrlInput] = useState(currentAvatarUrl ?? "");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function saveUrl(nextUrl: string | null, successMsg: string) {
    setError(null);
    setStatus(null);
    startTransition(async () => {
      const res = await staffUpdateAvatarAction(userId, nextUrl);
      if (res.error) {
        setError(res.error);
        return;
      }
      const saved = res.avatarUrl ?? "";
      setAvatarUrl(saved);
      setUrlInput(saved);
      setStatus(successMsg);
      router.refresh();
    });
  }

  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold">
          🛡️ Staff tools · Profile photo for {memberName}
          {!avatarUrl ? (
            <span className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-xs font-black text-amber-900">
              No photo yet
            </span>
          ) : null}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {businessLogoUrl && businessLogoUrl !== avatarUrl ? (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                saveUrl(businessLogoUrl, "Updated profile photo from business photo.")
              }
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {pending ? "Saving…" : "✨ Use business photo"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setOpen((v) => !v);
              setError(null);
              setStatus(null);
            }}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            {open ? "Close photo uploader" : "📷 Update profile photo"}
          </button>
        </div>
      </div>

      {status ? (
        <p className="mt-2 text-xs font-bold text-emerald-700">✓ {status}</p>
      ) : null}
      {error ? (
        <p className="mt-2 text-xs font-bold text-red-700">{error}</p>
      ) : null}

      {open ? (
        <div className="mt-3 flex flex-col gap-3 border-t border-amber-200 pt-3 sm:flex-row sm:items-start">
          <div className="w-full sm:w-56">
            <ImageDropzone
              purpose="avatar"
              compact
              label="Upload member photo"
              hint="Saves immediately to this profile"
              onUploaded={(uploadedUrl) =>
                saveUrl(uploadedUrl, "Profile photo uploaded and saved.")
              }
            />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <label className="block text-xs font-bold text-amber-900">
              Or paste an image URL
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://…"
                className="min-w-0 flex-1 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs text-slate-900"
              />
              <button
                type="button"
                disabled={pending || !urlInput.trim()}
                onClick={() => saveUrl(urlInput.trim(), "Profile photo saved.")}
                className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {pending ? "Saving…" : "Save URL"}
              </button>
              {avatarUrl ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => saveUrl(null, "Profile photo removed.")}
                  className="rounded-xl border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  Remove photo
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
