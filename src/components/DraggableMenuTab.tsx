"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

const KEY = "godesi-menu-tab-y";
type Mood = "door" | "crying" | "relaxed";

/**
 * The MENU tab on the right edge. A doorman waits by an open door; drag the tab
 * up or down and he cries while being pulled, then relaxes once dropped.
 */
export function DraggableMenuTab({ onOpen }: { onOpen: () => void }) {
  const [wanted, setWanted] = useState<number | null>(null);
  const [bounds, setBounds] = useState({ min: 120, max: 10_000 });
  const [mood, setMood] = useState<Mood>("door");
  const start = useRef<{ pointerY: number; top: number } | null>(null);
  const dragged = useRef(false);
  const relaxTimer = useRef<ReturnType<typeof setTimeout>>();

  const clamp = (y: number) => Math.min(Math.max(y, bounds.min), bounds.max);
  const top = wanted === null ? null : clamp(wanted);

  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (saved) setWanted(saved);
    // Keep the tab below the sticky header, whose height changes as the page scrolls.
    const measure = () => {
      const header = document.querySelector("header")?.getBoundingClientRect();
      const min = Math.max(120, (header?.bottom ?? 0) + 36);
      setBounds((old) =>
        old.min === min && old.max === window.innerHeight - 70
          ? old
          : { min, max: Math.max(min, window.innerHeight - 70) },
      );
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
      clearTimeout(relaxTimer.current);
    };
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    start.current = { pointerY: event.clientY, top: box.top + box.height / 2 };
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!start.current) return;
    const delta = event.clientY - start.current.pointerY;
    if (!dragged.current && Math.abs(delta) < 6) return;
    dragged.current = true;
    clearTimeout(relaxTimer.current);
    setMood("crying");
    setWanted(clamp(start.current.top + delta));
  };

  const onPointerUp = () => {
    if (!start.current) return;
    start.current = null;
    if (!dragged.current) return;
    if (top !== null) localStorage.setItem(KEY, String(Math.round(top)));
    setMood("relaxed");
    relaxTimer.current = setTimeout(() => setMood("door"), 1800);
  };

  return (
    <button
      type="button"
      onClick={() => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        onOpen();
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      aria-label="Open menu: all pages and categories. Drag to move."
      style={top === null ? undefined : { top }}
      className={`menu-tab fixed right-0 z-30 flex -translate-y-1/2 touch-none select-none flex-col items-center gap-0.5 rounded-l-2xl bg-gradient-to-b from-amber-400 to-orange-500 px-1.5 py-1.5 text-[10px] font-black uppercase leading-none text-white shadow-lg hover:brightness-110 print:hidden ${
        top === null ? "top-[max(50%,11rem)]" : ""
      } ${mood === "crying" ? "menu-tab-pulled cursor-grabbing" : "cursor-grab"} ${
        mood === "relaxed" ? "menu-tab-relax" : ""
      }`}
    >
      {mood === "door" ? <Doorman /> : <Face mood={mood} />}
      Menu
    </button>
  );
}

function Doorman() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className="h-7 w-7">
      <rect x="15" y="3" width="14" height="27" rx="1" fill="#7c2d12" />
      <rect x="16.5" y="4.5" width="11" height="24" fill="#fde68a" />
      <g className="menu-door">
        <path d="M16.5 4.5 L23 6.5 L23 26.5 L16.5 28.5 Z" fill="#b45309" />
        <circle cx="21.5" cy="17" r="0.9" fill="#fde047" />
      </g>
      <g className="menu-doorman">
        <circle cx="8" cy="8" r="3" fill="#fde7d4" stroke="#1e293b" strokeWidth="0.8" />
        <path d="M5 6.4 h6 l-0.6 -2 h-4.8 Z" fill="#1e293b" />
        <circle cx="7" cy="8" r="0.45" fill="#1e293b" />
        <circle cx="9" cy="8" r="0.45" fill="#1e293b" />
        <path d="M7 9.4 q1 0.8 2 0" stroke="#1e293b" strokeWidth="0.6" fill="none" />
        <rect x="5.2" y="11.5" width="5.6" height="9" rx="1.5" fill="#1d4ed8" />
        <path d="M10.6 13 L15.5 16.5" stroke="#1d4ed8" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6.6 20.5 v7 M9.4 20.5 v7" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Face({ mood }: { mood: "crying" | "relaxed" }) {
  const crying = mood === "crying";
  return (
    <span aria-hidden className="relative block h-7 w-7">
      <svg viewBox="0 0 32 32" className="h-7 w-7">
        <circle cx="16" cy="16" r="13" fill="#fde047" stroke="#b45309" strokeWidth="1.2" />
        {crying ? (
          <>
            <path d="M8.5 12 l5 2 M23.5 12 l-5 2" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M10 15 q-1 5 0 9 M22 15 q1 5 0 9" stroke="#38bdf8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <ellipse cx="16" cy="23" rx="4.5" ry="3" fill="#7f1d1d" />
          </>
        ) : (
          <>
            <path d="M9 14 q2.5 -2.5 5 0 M18 14 q2.5 -2.5 5 0" stroke="#1e293b" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M11 20 q5 4.5 10 0" stroke="#1e293b" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <circle cx="9" cy="18.5" r="1.8" fill="#fb7185" opacity="0.6" />
            <circle cx="23" cy="18.5" r="1.8" fill="#fb7185" opacity="0.6" />
          </>
        )}
      </svg>
      {crying ? (
        <>
          <span className="menu-tear left-[6px]" />
          <span className="menu-tear left-[18px] [animation-delay:0.35s]" />
          <span className="menu-tear left-[9px] [animation-delay:0.7s]" />
        </>
      ) : null}
    </span>
  );
}
