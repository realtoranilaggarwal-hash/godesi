"use client";

import { useEffect, useState } from "react";

/** Floating "Buy tickets" pill on long event pages, hidden while the ticket section is on screen. */
export function StickyTicketButton({ label }: { label: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const tickets = document.getElementById("tickets");
    if (!tickets) return;
    let ticketsOnScreen = false;
    const update = () => setShow(!ticketsOnScreen && window.scrollY > 400);
    const observer = new IntersectionObserver(([entry]) => {
      ticketsOnScreen = entry.isIntersecting;
      update();
    });
    observer.observe(tickets);
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, []);

  if (!show) return null;

  return (
    <a
      href="#tickets"
      onClick={(event) => {
        const tickets = document.getElementById("tickets");
        if (!tickets) return;
        event.preventDefault();
        tickets.scrollIntoView({ behavior: "smooth", block: "start" });
        if (!tickets.hasAttribute("tabindex")) tickets.tabIndex = -1;
        tickets.focus({ preventScroll: true });
        history.replaceState(null, "", "#tickets");
      }}
      className="fab-anchor fixed bottom-20 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-rose-600 to-indigo-600 px-6 py-3 text-sm font-black text-white shadow-xl ring-2 ring-white hover:brightness-110 sm:bottom-6"
    >
      🎟️ {label}
    </a>
  );
}
