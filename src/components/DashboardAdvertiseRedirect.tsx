"use client";

import { useEffect } from "react";

export function DashboardAdvertiseRedirect({ target }: { target: string }) {
  useEffect(() => {
    const hash = window.location.hash || "";
    window.location.replace(`${target}${hash}`);
  }, [target]);

  return (
    <div className="py-12 text-center text-sm text-slate-500">
      Opening Advertise in your dashboard…
    </div>
  );
}
