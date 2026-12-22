import { Suspense, type ReactNode } from "react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isAgentCard } from "@/lib/agents";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { ListingHelp } from "@/components/ListingHelp";
import { SignOutButton } from "@/components/SignOutButton";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) return <>{children}</>;

  const business = await db.business.findUnique({
    where: { ownerId: user.id },
    select: { slug: true, categorySlug: true, subcategorySlug: true },
  });

  const isAgent = Boolean(
    business &&
      (business.categorySlug === "real-estate" ||
        isAgentCard(business.subcategorySlug)),
  );

  return (
    <div
      data-dashboard-shell
      className="flex flex-col gap-6 lg:flex-row lg:items-start"
    >
      <Suspense fallback={<div className="w-full shrink-0 lg:w-64" />}>
        <DashboardSidebar
          businessSlug={business?.slug ?? null}
          isAgent={isAgent}
          overviewHref={
            user.role === "MODERATOR" ? "/dashboard?me=1" : "/dashboard"
          }
          signOut={<SignOutButton className="w-full" fullWidth />}
          profileHelp={<ListingHelp username={user.username} />}
        />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
