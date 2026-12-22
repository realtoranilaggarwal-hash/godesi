import type { Metadata } from "next";
import Link from "next/link";
import { HelpClipCard } from "@/components/HelpClipCard";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getCategoryTree } from "@/lib/directory";
import { EventForm } from "@/components/forms/EventForm";
import { Card } from "@/components/ui";
import { FeaturedEventRail } from "@/components/FeaturedEvents";
import { EventPostGuide } from "@/components/EventPostGuide";
import { PostingLeftRail } from "@/components/PostingLeftRail";
import { requestCountry, requestCurrency } from "@/lib/currency";
import { venueSuggestions } from "@/lib/venues";
import { organiserPaysFee, platformFeePercent } from "@/lib/connect";
import { organizerClubs } from "@/lib/clubQueries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Post a desi event — free listing and ticketing",
  description:
    "List your garba, concert, puja, workshop or community event free on Godesi, sell tickets, add coupons and feature it to reach more people in your city.",
  alternates: { canonical: "/events/new" },
};

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: {
    category?: string;
    subcategory?: string;
    club?: string;
    venue?: string;
    hall?: string;
  };
}) {
  const user = await getCurrentUser();
  if (!user) {
    const query = new URLSearchParams(
      Object.entries(searchParams).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ).toString();
    redirect(
      `/login?next=${encodeURIComponent(`/events/new${query ? `?${query}` : ""}`)}`,
    );
  }
  const [categories, venues, clubs] = await Promise.all([
    getCategoryTree(),
    venueSuggestions(),
    organizerClubs(user.id),
  ]);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div data-posting-left-rail className="w-full shrink-0 space-y-4 lg:w-64">
        <PostingLeftRail activeHref="/dashboard/post/event" />
        <div className="hidden space-y-4 lg:block">
          <EventPostGuide />
          <HelpClipCard categorySlug="section:event-organizers" sitewide={false} />
          <FeaturedEventRail />
        </div>
      </div>

      <div className="min-w-0 max-w-2xl flex-1 space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Post your event 🎟️</h1>
          <p className="text-sm text-slate-600">
            Free to list. Attendees book seats online and get a QR ticket you
            can scan at the gate. Paid tickets are collected securely by Stripe.{" "}
            <Link
              href="/events/how-it-works"
              className="font-semibold text-indigo-600"
            >
              Fees, categories, venues and where you get listed →
            </Link>
          </p>
          <p className="mt-2 rounded-xl bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
            🚀 Already listed on Sulekha, Eventbrite or Facebook?{" "}
            <Link href="/events/push" className="font-bold underline">
              Pull it in with GoDesi Push
            </Link>{" "}
            instead of typing it all again.
          </p>
        </div>
        <div className="space-y-4 lg:hidden">
          <EventPostGuide collapsible />
          <HelpClipCard
            categorySlug="section:event-organizers"
            sitewide={false}
            className="w-full max-w-[260px]"
          />
        </div>
        <Card>
          <EventForm
            categories={categories}
            defaultCurrency={requestCurrency()}
            defaultCategory={searchParams.category}
            defaultSubcategory={searchParams.subcategory}
            defaultCountry={requestCountry()}
            venues={venues}
            feePercent={platformFeePercent()}
            feeWaived={!organiserPaysFee(user)}
            clubs={clubs}
            defaultClub={searchParams.club}
            defaultVenue={searchParams.venue}
            defaultHall={searchParams.hall}
          />
        </Card>
      </div>
    </div>
  );
}
