"use client";

import { useId, useState, type ReactNode } from "react";
import { inputClass } from "@/components/ui";
import { ImageDropzone, type UploadPurpose } from "@/components/ImageDropzone";

/**
 * Form field backed by an uploaded image: drag & drop writes the blob URL into
 * a hidden input, and pasting a URL still works for people with hosted images.
 */
export function ImageField({
  name,
  label,
  purpose,
  defaultValue = "",
  hint,
  previewClassName = "h-24 w-24 rounded-xl object-cover",
  square = false,
}: {
  name: string;
  label: string;
  purpose: UploadPurpose;
  defaultValue?: string;
  hint?: ReactNode;
  previewClassName?: string;
  /** Square drop box — signals the image itself should be square (logos). */
  square?: boolean;
}) {
  const [url, setUrl] = useState(defaultValue);
  const inputId = useId();

  return (
    <div className="block text-sm">
      <label
        htmlFor={inputId}
        className="mb-1 block font-medium text-slate-700"
      >
        {label}
      </label>
      <div className="space-y-2">
        {url ? (
          <div className="flex flex-wrap items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt=""
              className={`min-w-0 border border-slate-200 ${previewClassName}`}
            />
            <button
              type="button"
              onClick={() => setUrl("")}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Remove
            </button>
          </div>
        ) : null}
        <ImageDropzone purpose={purpose} square={square} onUploaded={setUrl} />
        <input
          id={inputId}
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="…or paste an image URL"
          className={inputClass}
        />
      </div>
      {hint ? (
        <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      ) : null}
      <input type="hidden" name={name} value={url} />
    </div>
  );
}
