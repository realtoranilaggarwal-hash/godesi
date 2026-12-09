"use client";

import { useEffect, useState } from "react";
import { IconHeading } from "@/components/IconHeading";

type Network = {
  key: string;
  label: string;
  glyph: string;
  style: string;
  href: (url: string, title: string, message: string) => string;
};

const NETWORKS: Network[] = [
  {
    key: "facebook",
    label: "Facebook",
    glyph: "f",
    style: "bg-[#1877F2] text-white",
    href: (url) => `https://www.facebook.com/sharer/sharer.php?u=${url}`,
  },
  {
    key: "x",
    label: "X (Twitter)",
    glyph: "𝕏",
    style: "bg-black text-white",
    href: (url, title) => `https://twitter.com/intent/tweet?url=${url}&text=${title}`,
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    glyph: "in",
    style: "bg-[#0A66C2] text-white",
    href: (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
  },
  {
    key: "telegram",
    label: "Telegram",
    glyph: "✈",
    style: "bg-[#26A5E4] text-white",
    href: (url, title) => `https://t.me/share/url?url=${url}&text=${title}`,
  },
  {
    key: "reddit",
    label: "Reddit",
    glyph: "👾",
    style: "bg-[#FF4500] text-white",
    href: (url, title) => `https://www.reddit.com/submit?url=${url}&title=${title}`,
  },
  {
    key: "pinterest",
    label: "Pinterest",
    glyph: "P",
    style: "bg-[#E60023] text-white",
    href: (url, title) =>
      `https://pinterest.com/pin/create/button/?url=${url}&description=${title}`,
  },
  {
    key: "tumblr",
    label: "Tumblr",
    glyph: "t",
    style: "bg-[#35465C] text-white",
    href: (url, title) =>
      `https://www.tumblr.com/widgets/share/tool?canonicalUrl=${url}&caption=${title}`,
  },
  {
    key: "sms",
    label: "SMS",
    glyph: "📱",
    style: "bg-slate-700 text-white",
    href: (_url, _title, message) => `sms:?&body=${message}`,
  },
  {
    key: "email",
    label: "Email",
    glyph: "✉",
    style: "bg-slate-500 text-white",
    href: (_url, title, message) => `mailto:?subject=${title}&body=${message}`,
  },
];

/** Share to any major network, used on profiles, listings, events and rewards. */
export function ShareButtons({
  url,
  title,
  heading,
  className = "",
}: {
  url: string;
  title: string;
  heading?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const message = `${title} — ${url}`;
  const encoded = {
    url: encodeURIComponent(url),
    title: encodeURIComponent(title),
    message: encodeURIComponent(message),
  };

  useEffect(() => {
    setCanNativeShare(typeof navigator.share === "function");
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, text: title, url });
    } catch {
      /* the visitor cancelled the sheet */
    }
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {heading ? <IconHeading icon="📣">{heading}</IconHeading> : null}
      {heading ? null : (
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encoded.message}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-[#25D366] px-3 py-2 text-sm font-semibold text-white hover:brightness-95"
          >
            <span aria-hidden>💬</span> Share on WhatsApp
          </a>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span aria-hidden>🔗</span> {copied ? "Link copied!" : "Copy link"}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {heading ? (
          <a
            href={`https://wa.me/?text=${encoded.message}`}
            target="_blank"
            rel="noreferrer"
            title="Share on WhatsApp"
            aria-label="Share on WhatsApp"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#25D366] text-white hover:brightness-110"
          >
            <WhatsAppGlyph />
          </a>
        ) : null}
        {NETWORKS.map((network) => (
          <a
            key={network.key}
            href={network.href(encoded.url, encoded.title, encoded.message)}
            target="_blank"
            rel="noreferrer"
            title={`Share on ${network.label}`}
            aria-label={`Share on ${network.label}`}
            className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold leading-none hover:brightness-110 ${network.style}`}
          >
            <span aria-hidden>{network.glyph}</span>
          </a>
        ))}
        {heading ? (
          <button
            type="button"
            onClick={copy}
            title="Copy link"
            aria-label={copied ? "Link copied" : "Copy link"}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span aria-hidden>🔗</span> {copied ? "Copied!" : "Copy link"}
          </button>
        ) : null}
        {canNativeShare ? (
          <button
            type="button"
            onClick={nativeShare}
            className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span aria-hidden>📤</span> More apps
          </button>
        ) : null}
      </div>
    </div>
  );
}

function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
      <path d="M12.04 2c-5.46 0-9.9 4.44-9.9 9.9 0 1.75.46 3.45 1.32 4.95L2 22l5.3-1.39a9.86 9.86 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.44 9.9-9.9 0-2.64-1.03-5.13-2.9-7C17.18 3.03 14.69 2 12.04 2Zm0 18.02h-.01a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.15.83.84-3.07-.2-.31a8.19 8.19 0 0 1-1.26-4.36c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.41a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.22-8.23 8.22Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-1.99-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.74 2.66 4.22 3.73.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29Z" />
    </svg>
  );
}
