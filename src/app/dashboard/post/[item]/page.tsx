import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NewListingPage from "@/app/listings/new/page";
import NewLeadPage from "@/app/leads/new/page";
import NewJobPage from "@/app/jobs/new/page";
import NewEventPage from "@/app/events/new/page";
import NewClubPage from "@/app/clubs/new/page";
import ConnectProfilePage from "@/app/connect/new/page";
import NewWorshipPage from "@/app/religious/new/page";
import ReportNewsPage from "@/app/news/report/page";
import NewRishtaPage from "@/app/rishta/new/page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Post on GoDesi" };

export default async function DashboardPostItemPage({
  params,
  searchParams,
}: {
  params: { item: string };
  searchParams: { kind?: string; category?: string };
}) {
  switch (params.item) {
    case "property-sale":
      return <NewListingPage searchParams={{ kind: searchParams.kind ?? "PROPERTY_SALE" }} />;
    case "property-rent":
      return <NewListingPage searchParams={{ kind: searchParams.kind ?? "PROPERTY_RENT" }} />;
    case "room-offered":
      return <NewListingPage searchParams={{ kind: searchParams.kind ?? "ROOM_OFFERED" }} />;
    case "room-wanted":
      return <NewListingPage searchParams={{ kind: searchParams.kind ?? "ROOM_WANTED" }} />;
    case "marketplace":
      return (
        <NewListingPage
          searchParams={{
            kind: searchParams.kind ?? "MARKETPLACE",
            category: searchParams.category,
          }}
        />
      );
    case "requirement":
      return <NewLeadPage searchParams={{}} />;
    case "job":
      return <NewJobPage />;
    case "event":
      return <NewEventPage searchParams={{}} />;
    case "club":
      return <NewClubPage />;
    case "connect":
      return <ConnectProfilePage searchParams={{}} />;
    case "worship":
      return <NewWorshipPage searchParams={{}} />;
    case "news":
      return <ReportNewsPage searchParams={{}} />;
    case "rishta":
      return <NewRishtaPage />;
    default:
      notFound();
  }
}
