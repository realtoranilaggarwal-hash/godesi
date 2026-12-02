import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { AdvertiseContent } from "@/components/AdvertiseContent";
import { DashboardAdvertiseRedirect } from "@/components/DashboardAdvertiseRedirect";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Advertise to desi buyers on Godesi",
  description:
    "Reach desi buyers across the Godesi directory with billboard, leaderboard, in-content, sidebar and small banners — all rotating, with live view and click reporting.",
};

export default async function AdvertisePage({
  searchParams,
}: {
  searchParams: { error?: string; slot?: string; months?: string };
}) {
  const user = await getCurrentUser();
  if (user) {
    const query = new URLSearchParams();
    if (searchParams.error) query.set("error", searchParams.error);
    if (searchParams.slot) query.set("slot", searchParams.slot);
    if (searchParams.months) query.set("months", searchParams.months);
    const suffix = query.toString();
    const target = suffix ? `/dashboard/advertise?${suffix}` : "/dashboard/advertise";
    return <DashboardAdvertiseRedirect target={target} />;
  }

  return <AdvertiseContent searchParams={searchParams} />;
}
