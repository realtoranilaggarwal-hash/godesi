import type { Metadata } from "next";
import { AdvertiseContent } from "@/components/AdvertiseContent";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Advertise on GoDesi" };

export default function DashboardAdvertisePage({
  searchParams,
}: {
  searchParams: { error?: string; slot?: string; months?: string };
}) {
  return <AdvertiseContent searchParams={searchParams} />;
}
