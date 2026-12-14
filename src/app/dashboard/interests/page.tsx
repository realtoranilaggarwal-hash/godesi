import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { upcomingSinglesMingleEvents } from "@/lib/singlesEvents";
import { Card } from "@/components/ui";
import { OfferInterestsForm } from "@/components/forms/OfferInterestsForm";
import { OpenSpinButton } from "@/components/OpenSpinButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My interests" };

export default async function DashboardInterestsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/interests");

  const [singlesEvents, rishtaProfile] = await Promise.all([
    upcomingSinglesMingleEvents(4),
    db.rishtaProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">⚙️ Your interests and contact choice</h1>
        <p className="text-sm text-slate-600">
          Pick the topics you care about to personalize deals and earn bonus
          spins. Decide separately whether you want a GoDesi professional to
          contact you.
        </p>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <p>
            🎁 <strong>Each interest you pick = one bonus spin</strong> of the
            GoDesi wheel for points, on top of your free daily spin.
          </p>
          <OpenSpinButton>🎡 Spin now</OpenSpinButton>
        </div>
        <OfferInterestsForm
          selected={user.offerInterests}
          phone={user.offerPhone ?? ""}
          contactOk={user.offerContactOk}
          singlesEvents={singlesEvents}
          hasRishtaProfile={Boolean(rishtaProfile)}
        />
      </Card>
    </div>
  );
}
