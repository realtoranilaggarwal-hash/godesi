"use client";

import { useFormState, useFormStatus } from "react-dom";
import {
  removeTicketTypeAction,
  saveTicketTypeAction,
} from "@/app/actions/events";
import { emptyState } from "@/lib/actions";
import { Alert, inputClass } from "@/components/ui";

export type TicketTypeRow = {
  id: string;
  name: string;
  price: number;
  seatsTotal: number;
  seatsBooked: number;
  /** Optional YYYY-MM-DD start date in the event's timezone. */
  salesStartDate?: string | null;
  /** Optional YYYY-MM-DD inclusive last day on sale in the event's timezone. */
  salesEndDate?: string | null;
  /** Human-readable window status (e.g. "Sale ended Dec 19" or "Until Dec 25"). */
  saleStatusLabel?: string | null;
  saleEnded?: boolean;
};

function SaveButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

function AddButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
    >
      {pending ? "Adding…" : "+ Add ticket type"}
    </button>
  );
}

function RemoveButton({ seatsBooked }: { seatsBooked: number }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      title={
        seatsBooked > 0
          ? "Removes this ticket type from the event page while keeping existing buyers' tickets"
          : "Delete this ticket type"
      }
      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}

function TicketTierRow({
  eventId,
  currency,
  tier,
  needsPayoutTerms,
}: {
  eventId: string;
  currency: string;
  tier: TicketTypeRow;
  needsPayoutTerms: boolean;
}) {
  const [saved, save] = useFormState(saveTicketTypeAction, emptyState);
  const [removed, remove] = useFormState(removeTicketTypeAction, emptyState);
  const state = removed.error || removed.success ? removed : saved;
  const seatsAvailable = Math.max(0, tier.seatsTotal - tier.seatsBooked);

  return (
    <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-2.5">
      <div className="flex flex-wrap items-end gap-2">
        <form
          action={save}
          className="flex flex-wrap items-end gap-2"
        >
          <input type="hidden" name="eventId" value={eventId} />
          <input type="hidden" name="tierId" value={tier.id} />
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Ticket name</span>
            <input
              name="name"
              required
              defaultValue={tier.name}
              aria-label="Ticket type name"
              className={`${inputClass} w-44`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Price ({currency})</span>
            <input
              name="price"
              type="number"
              required
              min={0}
              step={1}
              defaultValue={tier.price}
              aria-label="Price"
              className={`${inputClass} w-28`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Total seats</span>
            <input
              name="seatsTotal"
              type="number"
              required
              min={tier.seatsTotal === 0 ? 0 : 1}
              step={1}
              defaultValue={tier.seatsTotal}
              aria-label="Total seats"
              title="Increase this number and click Save to add more seats"
              className={`${inputClass} w-28`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Sale starts</span>
            <input
              name="salesStart"
              type="date"
              defaultValue={tier.salesStartDate ?? ""}
              aria-label="Sale start date"
              title="Optional: date ticket goes on sale (blank = immediately)"
              className={`${inputClass} w-36`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Sale ends (through)</span>
            <input
              name="salesEnd"
              type="date"
              defaultValue={tier.salesEndDate ?? ""}
              aria-label="Sale end date"
              title="Optional: last day ticket is on sale (blank = no end date)"
              className={`${inputClass} w-36`}
            />
          </label>
          <SaveButton label="Save" pendingLabel="Saving…" />
          {needsPayoutTerms && tier.price === 0 ? (
            <label className="flex basis-full items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" name="acceptPayoutTerms" />
              For a paid type: I understand how ticket money and fees are handled.
            </label>
          ) : null}
        </form>
        <div className="flex flex-wrap items-center gap-2 py-1 text-xs">
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700">
            {tier.seatsBooked} sold
          </span>
          <span
            className={`rounded-lg px-2 py-1 font-semibold ${
              seatsAvailable > 0
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {seatsAvailable} available
          </span>
          {tier.saleStatusLabel ? (
            <span
              className={`rounded-lg px-2 py-1 font-semibold ${
                tier.saleEnded
                  ? "bg-rose-50 text-rose-700"
                  : "bg-indigo-50 text-indigo-700"
              }`}
            >
              {tier.saleStatusLabel}
            </span>
          ) : null}
        </div>
        <form action={remove}>
          <input type="hidden" name="eventId" value={eventId} />
          <input type="hidden" name="tierId" value={tier.id} />
          <RemoveButton seatsBooked={tier.seatsBooked} />
        </form>
      </div>
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
    </div>
  );
}

/**
 * Ticket types on an event that is already live: an organiser adds a second
 * batch, an online seat or a free RSVP row here rather than reposting.
 */
export function TicketTypesForm({
  eventId,
  currency,
  tiers,
  needsPayoutTerms = false,
}: {
  eventId: string;
  currency: string;
  tiers: TicketTypeRow[];
  /** No payout terms on record yet (a free online event): ask with the first paid type. */
  needsPayoutTerms?: boolean;
}) {
  const [added, add] = useFormState(saveTicketTypeAction, emptyState);

  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-sm font-bold text-slate-900">
        Ticket types{" "}
        <span className="font-normal text-slate-500">
          (price in {currency}; 0 = free RSVP seat)
        </span>
      </p>

      {tiers.map((tier) => (
        <TicketTierRow
          key={tier.id}
          eventId={eventId}
          currency={currency}
          tier={tier}
          needsPayoutTerms={needsPayoutTerms}
        />
      ))}

      <form
        action={add}
        key={added.success ?? "new"}
        className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-white p-2.5"
      >
        <div className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="eventId" value={eventId} />
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>New ticket name</span>
            <input
              name="name"
              required
              placeholder="e.g. Online seat"
              aria-label="New ticket type name"
              className={`${inputClass} w-44`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Price ({currency})</span>
            <input
              name="price"
              type="number"
              required
              min={0}
              step={1}
              placeholder="0"
              aria-label="New ticket type price"
              className={`${inputClass} w-28`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Number of seats</span>
            <input
              name="seatsTotal"
              type="number"
              required
              min={1}
              step={1}
              placeholder="50"
              aria-label="New ticket type seats"
              className={`${inputClass} w-28`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Sale starts</span>
            <input
              name="salesStart"
              type="date"
              aria-label="New ticket type sale start date"
              className={`${inputClass} w-36`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Sale ends (through)</span>
            <input
              name="salesEnd"
              type="date"
              aria-label="New ticket type sale end date"
              className={`${inputClass} w-36`}
            />
          </label>
          <AddButton />
          {needsPayoutTerms ? (
            <label className="flex basis-full items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" name="acceptPayoutTerms" />
              For a paid type: I understand how ticket money and fees are handled.
            </label>
          ) : null}
        </div>
        {added.error ? <Alert tone="error">{added.error}</Alert> : null}
        {added.success ? <Alert tone="success">{added.success}</Alert> : null}
      </form>
    </div>
  );
}
