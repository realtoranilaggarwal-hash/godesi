import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { LinkButton } from "@/components/ui";
import { closeLeadAction } from "@/app/actions/leads";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My requirements" };

export default async function DashboardRequirementsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/requirements");

  const myLeads = await db.lead.findMany({
    where: { clientId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">📋 My requirements</h1>
          <p className="text-sm text-slate-600">
            Requests you posted for quotes from local businesses.
          </p>
        </div>
        <LinkButton href="/leads/new">Post a requirement</LinkButton>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {myLeads.length ? (
          <ul className="divide-y divide-slate-100">
            {myLeads.map((lead) => (
              <li
                key={lead.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-medium">{lead.title}</p>
                  <p className="text-sm text-slate-500">
                    {lead.category} · {lead.city} · {lead.status}
                  </p>
                </div>
                {lead.status === "OPEN" ? (
                  <form action={closeLeadAction}>
                    <input type="hidden" name="leadId" value={lead.id} />
                    <button
                      type="submit"
                      className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      Close
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">
            You have not posted any requirements.
          </p>
        )}
      </div>
    </div>
  );
}
