import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewListingView } from "@/components/NewListingView";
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
  searchParams: {
    kind?: string;
    category?: string;
    all?: string;
    group?: string;
  };
}) {
  const shared = {
    all: searchParams.all,
    group: searchParams.group,
    category: searchParams.category,
  };
  switch (params.item) {
    case "property-sale":
      return (
        <NewListingView
          searchParams={{ ...shared, kind: searchParams.kind ?? "PROPERTY_SALE" }}
          showSidebar={false}
        />
      );
    case "property-rent":
      return (
        <NewListingView
          searchParams={{ ...shared, kind: searchParams.kind ?? "PROPERTY_RENT" }}
          showSidebar={false}
        />
      );
    case "room-offered":
      return (
        <NewListingView
          searchParams={{ ...shared, kind: searchParams.kind ?? "ROOM_OFFERED" }}
          showSidebar={false}
        />
      );
    case "room-wanted":
      return (
        <NewListingView
          searchParams={{ ...shared, kind: searchParams.kind ?? "ROOM_WANTED" }}
          showSidebar={false}
        />
      );
    case "marketplace":
      return (
        <NewListingView
          searchParams={{ ...shared, kind: searchParams.kind ?? "MARKETPLACE" }}
          showSidebar={false}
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
