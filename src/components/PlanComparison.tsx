import type { Plan } from "@prisma/client";
import { PLAN_COMPARISON, PLAN_ORDER, PLANS, type PlanCell } from "@/lib/plans";

function Cell({ value }: { value: PlanCell }) {
  if (value === true) {
    return (
      <span
        aria-label="Included"
        className="text-lg font-bold text-emerald-600"
      >
        ✓
      </span>
    );
  }
  if (value === false) {
    return (
      <span aria-label="Not included" className="text-lg text-slate-300">
        ✕
      </span>
    );
  }
  return <span className="font-semibold text-slate-800">{value}</span>;
}

/** Free, Pro and Featured side by side, so a member sees what an upgrade adds. */
export function PlanComparison({
  prices,
  current,
}: {
  /** Monthly price label per plan, e.g. "$20/mo"; Free shows "Free". */
  prices: Record<Plan, string>;
  current: Plan | null;
}) {
  return (
    <section id="compare-plans" className="space-y-3">
      <div>
        <h2 className="text-xl font-bold">Compare plans</h2>
        <p className="text-sm text-slate-600">
          Everything in Free stays free forever. Featured has every tick.
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="p-2 sm:p-3 text-left font-semibold text-slate-500">
                What you get
              </th>
              {PLAN_ORDER.map((id) => (
                <th
                  key={id}
                  className={`w-[22%] p-2 text-center sm:p-3 ${id === "PREMIUM" ? "bg-indigo-600 text-white" : ""}`}
                >
                  <div className="text-sm font-bold sm:text-base">
                    {PLANS[id].name}
                  </div>
                  <div
                    className={`text-xs font-semibold ${id === "PREMIUM" ? "text-indigo-100" : "text-slate-500"}`}
                  >
                    {prices[id]}
                  </div>
                  {id === "PREMIUM" ? (
                    <div className="mt-1 inline-block rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-950">
                      Everything
                    </div>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PLAN_COMPARISON.map((row) => (
              <tr
                key={row.feature}
                className="border-b border-slate-100 last:border-0"
              >
                <th
                  scope="row"
                  className="p-2 sm:p-3 text-left font-medium text-slate-700"
                >
                  {row.feature}
                </th>
                {PLAN_ORDER.map((id) => (
                  <td
                    key={id}
                    className={`p-2 text-center sm:p-3 ${id === "PREMIUM" ? "bg-indigo-50" : ""}`}
                  >
                    <Cell value={row.cells[id]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200">
              <td className="p-2 sm:p-3" />
              {PLAN_ORDER.map((id) => (
                <td
                  key={id}
                  className={`p-2 text-center sm:p-3 ${id === "PREMIUM" ? "bg-indigo-50" : ""}`}
                >
                  {current === id ? (
                    <span className="text-xs font-semibold text-slate-500">
                      Your plan
                    </span>
                  ) : id === "FREE" ? null : (
                    <a
                      href={`#plan-${id}`}
                      className={`inline-block rounded-lg px-2 py-1.5 text-xs font-semibold sm:px-3 ${id === "PREMIUM" ? "bg-indigo-600 text-white hover:bg-indigo-700" : "border border-slate-300 text-slate-700 hover:bg-slate-50"}`}
                    >
                      Get {PLANS[id].name}
                    </a>
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
