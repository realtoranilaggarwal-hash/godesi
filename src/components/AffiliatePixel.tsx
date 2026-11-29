"use client";

import { useEffect, useState } from "react";

const CONSENT_KEY = "godesi_cookie_consent";

/** CJ impression pixel, loaded only after the visitor taps "Accept all". */
export function AffiliatePixel({ src }: { src: string }) {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    const read = () => {
      try {
        setAccepted(window.localStorage.getItem(CONSENT_KEY) === "accepted");
      } catch {
        setAccepted(false);
      }
    };
    read();
    window.addEventListener("godesi:cookie-consent", read);
    return () => window.removeEventListener("godesi:cookie-consent", read);
  }, []);

  if (!accepted) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      width="1"
      height="1"
      alt=""
      aria-hidden
      className="inline-block h-px w-px"
    />
  );
}
