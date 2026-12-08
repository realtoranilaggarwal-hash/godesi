"use client";

import { useEffect, useState } from "react";
import { SEDO_CAMPAIGN_ID } from "@/lib/domainPartners";

/** Sedo's domain search box (their widget is this iframe), tagged with our campaign. */
export function SedoSearch() {
  const [height, setHeight] = useState(125);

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
