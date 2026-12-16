const POLICY_SECTIONS = [
  {
    number: "1",
    title: "All Sales Are Final",
    body: "All ticket purchases are final. Tickets are non-refundable and non-cancellable once purchased.",
  },
  {
    number: "2",
    title: "Personal Cancellations",
    body: "We understand that plans can change. However, refunds will not be issued due to personal circumstances, change of plans, illness, travel issues or inability to attend.",
  },
  {
    number: "3",
    title: "Ticket Transfers",
    body: "If you are unable to attend, you may transfer your ticket to another guest by contacting the event organizers in advance. Transfers must be approved and completed before the event.",
  },
  {
    number: "4",
    title: "Event Cancellation",
    body: "In the unlikely event that the organizers cancel the event without rescheduling, a full refund of the ticket price will be issued to the original purchaser.",
  },
  {
    number: "5",
    title: "Event Changes",
    body: "The organizers reserve the right to make reasonable changes to entertainment, performers, DJs, food selections and event arrangements when necessary. Significant changes to the event date or venue will be communicated to ticket holders, with applicable refund rights honored.",
  },
  {
    number: "6",
    title: "No-Show Policy",
    body: "No refunds or credits will be provided for purchased tickets that go unused or for guests who do not attend.",
  },
];

export function NyeRefundPolicy() {
  return (
    <section
      id="refund-policy"
      className="scroll-mt-44 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            NewYearEvesParty.com
          </p>
          <h2 className="text-lg font-extrabold text-slate-900">
            📜 Refund &amp; Cancellation Policy
          </h2>
        </div>
        <a
          href="https://www.newyearevesparty.com/refund-policy"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-indigo-600 hover:underline"
        >
          View on NewYearEvesParty.com ↗
        </a>
      </div>

      <div className="mt-3 space-y-1 text-xs text-slate-600">
        <p>Thank you for purchasing tickets to our New Year&apos;s Eve celebration!</p>
        <p>Please carefully review our refund policy before completing your purchase.</p>
      </div>

      <ol className="mt-4 grid gap-3 sm:grid-cols-2">
        {POLICY_SECTIONS.map((s) => (
          <li
            key={s.number}
            className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5"
          >
            <h3 className="text-xs font-extrabold text-slate-900">
              {s.number}. {s.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-4 space-y-1 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-slate-800">
        <p>
          By completing your ticket purchase, you acknowledge and agree to this Refund &amp; Cancellation Policy.
        </p>
        <p>
          Thank you for your understanding and for celebrating New Year&apos;s Eve with us!
        </p>
        <p className="pt-0.5 font-extrabold text-slate-900">
          NewYearEvesParty.com Management
        </p>
      </div>
    </section>
  );
}
