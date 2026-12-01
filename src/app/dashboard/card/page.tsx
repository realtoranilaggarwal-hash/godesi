import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { effectivePlan } from "@/lib/plans";
import { siteUrl } from "@/lib/format";
import { liveDealWhere } from "@/lib/deals";
import { DigitalCardFace } from "@/components/DigitalCardFace";
import { CardShareButton } from "@/components/CardShareButton";
import { Card, EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My digital card" };

export default async function DashboardCardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/card");

  const business = await db.business.findUnique({
    where: { ownerId: user.id },
    include: {
      categoryRef: true,
      subcategoryRef: true,
      deals: {
        where: liveDealWhere(),
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true },
      },
    },
  });

  if (!business) {
    return (
      <Card>
        <EmptyState
          title="No digital business card yet"
          body="Create your free business card first and it will appear right here."
        />
        <div className="mt-4 text-center">
          <LinkButton href="/dashboard/profile">Create my business card</LinkButton>
        </div>
      </Card>
    );
  }

  const ownerPlan = effectivePlan(user);
  const paidContact = business.featured || ownerPlan !== "FREE";
  const publicUrl = `${siteUrl()}/business/${business.slug}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">🪪 My digital card</h1>
          <p className="text-sm text-slate-600">
            Preview how customers see your card on GoDesi.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/profile"
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            ✏️ Edit card
          </Link>
          <a
            href={`/business/${business.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Open public page ↗
          </a>
        </div>
      </div>

      <div className="mx-auto max-w-md space-y-3">
        <DigitalCardFace
          business={business}
          featured={paidContact}
          paidContact={paidContact}
        />

        <div className="grid grid-cols-2 gap-2">
          <a
            href={`/card/${business.slug}/vcf`}
            className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            ⬇️ Save contact
          </a>
          <CardShareButton
            url={publicUrl}
            name={business.name}
            className="flex items-center justify-center gap-2 rounded-2xl border-2 border-indigo-200 bg-white px-3 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
          />
          <Link
            href={`/card/${business.slug}/poster`}
            className="col-span-2 flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            🖨️ Print shop poster
          </Link>
        </div>
      </div>
    </div>
  );
}
