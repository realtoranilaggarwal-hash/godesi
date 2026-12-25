"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import type { SiteMenuLink } from "@/lib/siteMenu";

/** C major pentatonic over three octaves, so any run of tiles sounds in tune. */
const NOTES = [
  261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

function pianoNote(ctx: AudioContext, freq: number) {
  const now = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, now);
  out.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
  out.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
  out.connect(ctx.destination);
  [1, 2, 3, 4].forEach((harmonic, k) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = k === 0 ? "triangle" : "sine";
    osc.frequency.value = freq * harmonic;
    gain.gain.value = [1, 0.4, 0.15, 0.06][k];
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 1.25);
  });
}

/** One context per page load, shared across remounts of the grid. */
let audio: AudioContext | null = null;

export function playPianoNote(i: number) {
  try {
    audio ??= new AudioContext();
    const ctx = audio;
    if (ctx.state === "suspended") void ctx.resume();
    if (ctx.state === "running") pianoNote(ctx, NOTES[i % NOTES.length]);
  } catch {
    // No Web Audio: the tiles still work as links.
  }
}

export type PianoCategoryItem = {
  href: string;
  icon: string;
  label: string;
  hint: string;
};

/** Colorful piano-key category buttons that play a C-major pentatonic note on hover/tap. */
export function PianoCategoryGrid({ items }: { items: PianoCategoryItem[] }) {
  return (
    <nav
      aria-label="Core GoDesi categories"
      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
    >
      {items.map((item, i) => (
        <Link
          key={item.href}
          href={item.href}
          onPointerEnter={(e) => e.pointerType === "mouse" && playPianoNote(i)}
          onPointerDown={(e) => e.pointerType !== "mouse" && playPianoNote(i)}
          style={{ "--disco-delay": `${-i * 1.55}s` } as CSSProperties}
          className="disco-tile group flex items-start gap-2.5 rounded-2xl border-b-4 border-black/25 p-3 text-white shadow-sm"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/90 text-lg shadow-sm"
          >
            {item.icon}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-black text-white">
              {item.label}
            </span>
            <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-white/90">
              {item.hint}
            </span>
          </span>
        </Link>
      ))}
    </nav>
  );
}

export function DiscoMenuGrid({ links }: { links: SiteMenuLink[] }) {
  return (
    <nav
      aria-label="All GoDesi sections"
      className="grid grid-cols-5 gap-1 text-[10px] font-semibold leading-[1.1] sm:grid-cols-8 sm:gap-1.5 sm:text-[11px] lg:grid-cols-10 2xl:grid-cols-12"
    >
      {links.map((link, i) => (
        <Link
          key={link.href}
          href={link.href}
          onPointerEnter={(e) => e.pointerType === "mouse" && playPianoNote(i)}
          onPointerDown={(e) => e.pointerType !== "mouse" && playPianoNote(i)}
          style={{ "--disco-delay": `${-i * 0.45}s` } as CSSProperties}
          className="disco-tile flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg border-b-2 border-black/25 px-0.5 py-1 text-center text-white"
        >
          <span aria-hidden className="text-base leading-none">
            {link.icon}
          </span>
          <span className="line-clamp-2 break-words">{link.label}</span>
        </Link>
      ))}
    </nav>
  );
}
