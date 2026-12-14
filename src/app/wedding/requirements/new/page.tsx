import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { weddingServiceName } from "@/lib/wedding";
import { WeddingRequirementForm } from "@/components/forms/WeddingRequirementForm";
import { PostingSidebar } from "@/components/PostingSidebar";
import { PostingLeftRail } from "@/components/PostingLeftRail";
import { Card } from "@/components/ui";
import { displayCurrency } from "@/lib/displayCurrency";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Post your wedding requirement — get vendor quotes",
  description:
    "Brides, grooms and families: tick the wedding services you need, add your city, date and budget, and desi wedding vendors will reach out on WhatsApp.",
  alternates: { canonical: "/wedding/requirements/new" },
};

export default async function NewWeddingRequirementPage({
  searchParams,
}: {
  searchParams: { service?: string; city?: string };
}) {
  const user = await getCurrentUser();
  if (!user) {
    // Keep what they asked for on /wedding, so signing up does not lose it.
    const query = new URLSearchParams();
    if (searchParams.service) query.set("service", searchParams.service);
    if (searchParams.city) query.set("city", searchParams.city);
    const next = query.size
      ? `/wedding/requirements/new?${query.toString()}`
      : "/wedding/requirements/new";
    redirect(`/signup?role=CLIENT&next=${encodeURIComponent(next)}`);
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div className="w-full shrink-0 space-y-4 lg:w-64">
        <PostingLeftRail activeHref="/dashboard/post/requirement" />
        <PostingSidebar className="w-full" />
      </div>

      <div className="min-w-0 max-w-2xl flex-1 space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Post your wedding requirement 💍</h1>
          <p className="text-sm text-slate-600">
            Tell vendors what you need and they will come to you. Your phone number
            stays hidden — only Featured vendors can unlock it, and they reply on
            WhatsApp.
          </p>
        </div>

        <Card>
          <WeddingRequirementForm
            defaultName={user.name}
            defaultEmail={user.email}
            defaultService={
              searchParams.service ? weddingServiceName(searchParams.service) : undefined
            }
            defaultCity={searchParams.city}
            currency={displayCurrency()}
          />
        </Card>
      </div>
    </div>
  );
}
