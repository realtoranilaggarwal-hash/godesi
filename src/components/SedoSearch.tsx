"use client";

import { useEffect, useState } from "react";
import { SEDO_CAMPAIGN_ID } from "@/lib/domainPartners";

const CONSENT_KEY = "godesi_cookie_consent";

/**
 * Sedo's domain search box (their widget is this iframe), tagged with our
 * campaign. It sets Sedo's affiliate cookie, so it loads only after "Accept all".
 */
export function SedoSearch() {
  const [height, setHeight] = useState(125);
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

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://sedo.com") return;
      const [name, value] =
        typeof event.data === "string"
          ? event.data.split(",")
          : Array.isArray(event.data)
            ? event.data
            : [];
      const next = Number(value);
      if (name === "setHeight" && next > 0) setHeight(next);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!accepted) {
    return (
      <a
        href={`https://sedo.com/search/?campaignId=${SEDO_CAMPAIGN_ID}`}
        target="_blank"
        rel="noopener noreferrer sponsored nofollow"
        className="mt-2 inline-block rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700"
      >
        Search domains for sale on Sedo →
      </a>
    );
  }

  return (
    <iframe
      title="Search domains for sale on Sedo"
      src={`https://sedo.com/plugins/search.php?locale=en-us&campaignId=${SEDO_CAMPAIGN_ID}`}
      loading="lazy"
      className="w-full border-0"
      style={{ height }}
    />
  );
}
