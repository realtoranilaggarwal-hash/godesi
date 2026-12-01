"use client";

import { useEffect, useState, type ReactNode } from "react";

type TabId = "payments" | "tickets" | "events";

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="currentColor"
      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
        open ? "rotate-180" : ""
      }`}
    >
      <path
        fillRule="evenodd"
        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/**
 * Tabbed layout for /dashboard/tickets: pending offline payments (when any),
 * tickets booked by the member, and events organised by the member.
 */
export function TicketsDashboardTabs({
  paymentsCount,
  ticketsCount,
  eventsCount,
  defaultTab,
  paymentsPanel,
  ticketsPanel,
  eventsPanel,
}: {
  paymentsCount: number;
  ticketsCount: number;
  eventsCount: number;
  defaultTab?: TabId;
  paymentsPanel: ReactNode;
  ticketsPanel: ReactNode;
  eventsPanel: ReactNode;
}) {
  const hasPayments = paymentsCount > 0;
  const [activeTab, setActiveTab] = useState<TabId>(
    defaultTab ?? (hasPayments ? "payments" : "tickets"),
  );

  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash !== "#offline-payments") return;
      if (hasPayments) {
        setActiveTab("payments");
        requestAnimationFrame(() => {
          document
            .getElementById("offline-payments")
            ?.scrollIntoView({ block: "start" });
        });
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [hasPayments]);

  const tabs: { id: TabId; label: string; count: number; highlight?: boolean }[] =
    [
      ...(hasPayments
        ? [
            {
              id: "payments" as const,
              label: "Payments to approve",
              count: paymentsCount,
              highlight: true,
            },
          ]
        : []),
      { id: "tickets", label: "Tickets I booked", count: ticketsCount },
      { id: "events", label: "Events I organise", count: eventsCount },
    ];

  const currentTab: TabId =
    activeTab === "payments" && !hasPayments ? "tickets" : activeTab;

  return (
    <div
      id={hasPayments ? undefined : "offline-payments"}
      className="scroll-mt-24 space-y-4"
    >
      <div
        role="tablist"
        aria-label="Tickets and events sections"
        className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
      >
        {tabs.map((tab) => {
          const active = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tickets-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`tickets-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`ml-2 inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold ${
                  active
                    ? "bg-white/20 text-white"
                    : tab.highlight
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {hasPayments && currentTab === "payments" ? (
        <div
          id="tickets-panel-payments"
          role="tabpanel"
          aria-labelledby="tickets-tab-payments"
        >
          {paymentsPanel}
        </div>
      ) : null}

      {currentTab === "tickets" ? (
        <div
          id="tickets-panel-tickets"
          role="tabpanel"
          aria-labelledby="tickets-tab-tickets"
        >
          {ticketsPanel}
        </div>
      ) : null}

      {currentTab === "events" ? (
        <div
          id="tickets-panel-events"
          role="tabpanel"
          aria-labelledby="tickets-tab-events"
        >
          {eventsPanel}
        </div>
      ) : null}
    </div>
  );
}

function CollapsibleSubSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-100/80 rounded-2xl transition"
      >
        <span className="min-w-0 truncate">
          {title}
          {hint ? (
            <span className="ml-2 font-normal text-xs text-slate-500">
              {hint}
            </span>
          ) : null}
        </span>
        <Chevron open={open} />
      </button>
      {open ? <div className="px-3 pb-3">{children}</div> : null}
    </div>
  );
}

/**
 * Expandable event row inside "Events I organise". Collapsed by default;
 * expanding reveals two nested collapsible sections (Zelle/Venmo & Ticket types).
 */
export function OrganisedEventRow({
  header,
  actions,
  offlinePayConfigured,
  tiersCount,
  offlinePayContent,
  ticketTypesContent,
}: {
  header: ReactNode;
  actions: ReactNode;
  offlinePayConfigured: boolean;
  tiersCount: number;
  offlinePayContent: ReactNode;
  ticketTypesContent: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <li className="py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="min-w-0 break-words">{header}</div>
        <div className="flex flex-wrap shrink-0 items-center gap-2">
          {actions}
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>{open ? "Hide" : "Manage"}</span>
            <Chevron open={open} />
          </button>
        </div>
      </div>

      {open ? (
        <div className="mt-3 space-y-2">
          <CollapsibleSubSection
            title="Zelle / Venmo settings"
            hint={offlinePayConfigured ? "Configured" : "Optional"}
          >
            {offlinePayContent}
          </CollapsibleSubSection>
          <CollapsibleSubSection
            title="Ticket types"
            hint={tiersCount ? `${tiersCount} set` : undefined}
          >
            {ticketTypesContent}
          </CollapsibleSubSection>
        </div>
      ) : null}
    </li>
  );
}
