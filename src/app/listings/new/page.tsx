import type { Metadata } from "next";
import {
  NewListingView,
  type NewListingSearchParams,
} from "@/components/NewListingView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Post a property, room or item — free listing",
  description:
    "List a home for sale or rent, a room to share or something to sell. Free, with photos, video and WhatsApp contact. Fair housing rules apply.",
  alternates: { canonical: "/listings/new" },
};

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: NewListingSearchParams;
}) {
  return <NewListingView searchParams={searchParams} showSidebar />;
}
