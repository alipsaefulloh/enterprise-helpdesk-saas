"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import TicketForm from "./TicketForm";

interface AuditLogEntry {
  action: string;
  timestamp: string;
}

interface Ticket {
  id: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  metadata?: {
    source?: string;
    auditLog?: AuditLogEntry[];
  };
}

interface DashboardStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  source: string;
}

const NEXT_STATUS: Record<string, string> = {
  OPEN: "IN_PROGRESS",
  IN_PROGRESS: "RESOLVED",
  RESOLVED: "OPEN",
};

const STATUS_META: Record<
  string,
  { label: string; icon: string; badgeClass: string; progress: string }
> = {
  OPEN: {
    label: "Open",
    icon: "fa-clock",
    badgeClass: "text-amber-600",
    progress: "w-[33%]",
  },
  IN_PROGRESS: {
    label: "In Progress",
    icon: "fa-bolt",
    badgeClass: "text-[#7C3AED]",
    progress: "w-[68%]",
  },
  RESOLVED: {
    label: "Resolved",
    icon: "fa-circle-check",
    badgeClass: "text-emerald-600",
    progress: "w-full",
  },
};

export default function DashboardClient({
  initialStats,
  initialTickets,
}: {
  initialStats: DashboardStats;
  initialTickets: Ticket[];
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flushing, setFlushing] = useState(false);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  const isRedis = String(initialStats.source).includes("redis");
  const total = initialStats.total || 0;
  const openCount = initialStats.open || 0;
  const inProgressCount = initialStats.inProgress || 0;
  const resolvedCount = initialStats.resolved || 0;

  const activeCount = openCount + inProgressCount;
  const completionRate = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const filteredTickets = initialTickets.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "ALL" ? true : t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  async function handleCycleStatus(ticketId: string, currentStatus: string) {
    setBusyId(ticketId);
    const nextStatus = NEXT_STATUS[currentStatus] || "OPEN";
    try {
      await fetch(`http://localhost:4000/api/tickets/${ticketId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(ticketId: string) {
    setBusyId(ticketId);
    try {
      await fetch(`http://localhost:4000/api/tickets/${ticketId}`, {
        method: "DELETE",
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleFlushCache() {
    setFlushing(true);
    try {
      await fetch("http://localhost:4000/api/cache/flush", { method: "POST" });
      router.refresh();
    } finally {
      setFlushing(false);
    }
  }

  function cycleFilterQuick() {
    const order = ["ALL", "OPEN", "IN_PROGRESS", "RESOLVED"];
    const nextIdx = (order.indexOf(statusFilter) + 1) % order.length;
    setStatusFilter(order[nextIdx]);
  }

  return (
    <div className="min-h-screen bg-[#EFEFF6] text-[#1E1E2D] pb-28 lg:pb-12">
      <div className="max-w-md md:max-w-2xl lg:max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* TOP HEADER (MOBILE-FIRST) */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => {
                setStatusFilter("ALL");
                setSearchQuery("");
              }}
              title="Reset Filters"
              className="neu-btn w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm text-[#1E1E2D] cursor-pointer"
            >
              AS
            </button>
            <div>
              <p className="text-[11px] font-medium text-[#76758C]">{todayFormatted}</p>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#1E1E2D]">
                Hello, Alip
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 neu-inset px-3.5 py-2 rounded-full text-[11px] font-medium text-[#76758C]">
              <i
                className={`fa-solid fa-circle text-[8px] ${
                  isRedis ? "text-emerald-500 animate-pulse" : "text-[#7C3AED]"
                }`}
              />
              {isRedis ? "Redis Cache (RAM)" : "PostgreSQL DB"}
            </span>

            <button
              onClick={() => router.refresh()}
              title="Sync Telemetry"
              className="neu-btn relative w-12 h-12 rounded-full flex items-center justify-center text-[#1E1E2D] cursor-pointer"
            >
              <i className="fa-regular fa-bell text-base" />
              <span
                className={`absolute top-3 right-3.5 w-2 h-2 rounded-full ${
                  isRedis ? "bg-emerald-500" : "bg-[#7C3AED]"
                }`}
              />
            </button>
          </div>
        </header>

        {/* RESPONSIVE GRID: 1 COLUMN ON MOBILE, 12 COLUMNS ON DESKTOP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (HERO SUMMARY + QUICK ACTIONS + DESKTOP FORM) */}
          <div className="lg:col-span-5 space-y-6">
            {/* HERO METRIC CARD */}
            <section className="neu-card rounded-[28px] p-6 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[#76758C]">Total Organization Tickets</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-4xl font-bold tracking-tight tabular-nums text-[#1E1E2D]">
                      {total}
                    </span>
                    <span className="text-xs font-medium text-[#76758C]">
                      {total === 1 ? "Ticket" : "Tickets"}
                    </span>
                  </div>
                </div>

                <span className="neu-inset px-3 py-1.5 rounded-full text-[11px] font-semibold text-[#7C3AED]">
                  {completionRate}% Resolved
                </span>
              </div>

              {/* INSET PROGRESS BAR */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-[#76758C]">
                  <span>
                    {activeCount} active {activeCount === 1 ? "ticket" : "tickets"}
                  </span>
                  <span>
                    {resolvedCount} / {total} resolved
                  </span>
                </div>
                <div className="neu-inset h-3 w-full rounded-full p-0.5">
                  <div
                    style={{ width: `${Math.max(completionRate, total > 0 ? 8 : 0)}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] transition-all duration-500"
                  />
                </div>
              </div>

              <div className="h-px bg-[#DFDEEC]" />

              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#76758C]">Active Data Source</span>
                <span className="font-bold text-[#1E1E2D] flex items-center gap-1.5">
                  <i
                    className={`fa-solid ${
                      isRedis ? "fa-bolt text-amber-500" : "fa-database text-[#7C3AED]"
                    }`}
                  />
                  {isRedis ? "Redis In-Memory" : "PostgreSQL 16"}
                </span>
              </div>
            </section>

            {/* 4 SQUIRCLE QUICK ACTION BUTTONS */}
            <section className="grid grid-cols-4 gap-3 text-center">
              <button
                onClick={() => setMobileModalOpen(true)}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <div className="neu-btn w-15 h-15 sm:w-16 sm:h-16 rounded-[22px] flex items-center justify-center text-[#1E1E2D] group-hover:text-[#7C3AED]">
                  <i className="fa-solid fa-plus text-lg" />
                </div>
                <span className="text-xs font-medium text-[#1E1E2D]">New</span>
              </button>

              <button
                onClick={cycleFilterQuick}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <div className="neu-btn w-15 h-15 sm:w-16 sm:h-16 rounded-[22px] flex items-center justify-center text-[#7C3AED]">
                  <i className="fa-solid fa-filter text-lg" />
                </div>
                <span className="text-xs font-medium text-[#1E1E2D]">Filter</span>
              </button>

              <button
                onClick={() => router.refresh()}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <div className="neu-btn w-15 h-15 sm:w-16 sm:h-16 rounded-[22px] flex items-center justify-center text-[#7C3AED]">
                  <i className="fa-solid fa-arrows-rotate text-lg" />
                </div>
                <span className="text-xs font-medium text-[#1E1E2D]">Sync</span>
              </button>

              <button
                onClick={handleFlushCache}
                disabled={flushing}
                className="flex flex-col items-center gap-2 group cursor-pointer disabled:opacity-60"
              >
                <div className="neu-btn w-15 h-15 sm:w-16 sm:h-16 rounded-[22px] flex items-center justify-center text-[#7C3AED]">
                  <i className={`fa-solid ${flushing ? "fa-spinner fa-spin" : "fa-broom"} text-lg`} />
                </div>
                <span className="text-xs font-medium text-[#1E1E2D]">Cache</span>
              </button>
            </section>

            {/* DESKTOP TICKET CREATION CARD */}
            <section className="hidden lg:block neu-card rounded-[28px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#1E1E2D]">Create New Ticket</h2>
                  <p className="text-xs text-[#76758C]">Dispatch incident to Redis queue worker</p>
                </div>
                <span className="neu-tile w-10 h-10 rounded-2xl flex items-center justify-center text-[#7C3AED]">
                  <i className="fa-solid fa-ticket" />
                </span>
              </div>
              <TicketForm />
            </section>
          </div>

          {/* RIGHT COLUMN (SEARCH + FILTERS + TICKET CARDS) */}
          <div className="lg:col-span-7 space-y-5">
            {/* TICKETS SECTION HEADER */}
            <div className="flex items-center justify-between px-1">
              <h2 className="text-base sm:text-lg font-bold text-[#1E1E2D]">
                Tickets ({filteredTickets.length})
              </h2>
              <button
                onClick={() => setStatusFilter("ALL")}
                className="text-xs font-semibold text-[#7C3AED] hover:underline cursor-pointer"
              >
                {statusFilter === "ALL" ? "All Statuses" : "Reset Filter"}
              </button>
            </div>

            {/* INSET SEARCH BAR */}
            <div className="neu-inset rounded-2xl flex items-center px-4 py-3 gap-3">
              <i className="fa-solid fa-magnifying-glass text-[#7C3AED] text-sm" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticket title, description, or UUID..."
                className="w-full bg-transparent text-xs sm:text-sm text-[#1E1E2D] placeholder:text-[#9A99B0] focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-xs font-bold text-[#76758C] hover:text-rose-500 cursor-pointer"
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              )}
            </div>

            {/* STATUS FILTER PILLS */}
            <div className="grid grid-cols-4 gap-2.5">
              {[
                { key: "ALL", label: "All", count: total },
                { key: "OPEN", label: "Open", count: openCount },
                { key: "IN_PROGRESS", label: "In Progress", count: inProgressCount },
                { key: "RESOLVED", label: "Resolved", count: resolvedCount },
              ].map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setStatusFilter(tab.key)}
                    className={`py-2.5 px-2 rounded-2xl text-xs font-semibold transition cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 ${
                      active
                        ? "neu-inset text-[#7C3AED]"
                        : "neu-btn text-[#76758C] hover:text-[#1E1E2D]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[11px] opacity-80">({tab.count})</span>
                  </button>
                );
              })}
            </div>

            {/* NEUMORPHIC TICKET CARDS LIST */}
            <div className="space-y-4">
              {filteredTickets.length === 0 ? (
                <div className="neu-card rounded-[26px] p-8 text-center space-y-3">
                  <div className="neu-inset w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-[#7C3AED]">
                    <i className="fa-solid fa-inbox text-xl" />
                  </div>
                  <p className="text-sm font-bold text-[#1E1E2D]">No Tickets Found</p>
                  <p className="text-xs text-[#76758C] max-w-xs mx-auto">
                    Press the <span className="font-semibold text-[#7C3AED]">+</span> button to
                    submit your first support incident.
                  </p>
                </div>
              ) : (
                filteredTickets.map((t) => {
                  const meta = STATUS_META[t.status] || STATUS_META.OPEN;
                  const auditLogs = Array.isArray(t.metadata?.auditLog)
                    ? t.metadata.auditLog
                    : [];
                  const isLogOpen = expandedLogId === t.id;
                  const isBusy = busyId === t.id;
                  const dateStr = new Date(t.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "2-digit",
                  });

                  return (
                    <article
                      key={t.id}
                      className="neu-card rounded-[26px] p-4 sm:p-5 space-y-4 transition-all"
                    >
                      <div className="flex items-start gap-3.5">
                        {/* LEFT SQUIRCLE ICON */}
                        <div className="neu-tile w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center text-[#7C3AED]">
                          <i className={`fa-solid ${meta.icon} text-base`} />
                        </div>

                        {/* MAIN TICKET CONTENT */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm sm:text-base font-bold text-[#1E1E2D] leading-snug break-words">
                              {t.title}
                            </h3>
                            <span className="shrink-0 text-xs font-bold text-[#1E1E2D] tabular-nums">
                              #{t.id.slice(0, 6)}
                            </span>
                          </div>
                          <p className="text-xs text-[#76758C] mt-0.5 line-clamp-2 leading-relaxed">
                            {t.description}
                          </p>
                        </div>
                      </div>

                      {/* STAGE PROGRESS BAR */}
                      <div className="neu-inset h-2 w-full rounded-full p-0.5">
                        <div
                          className={`h-full ${meta.progress} rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] transition-all duration-300`}
                        />
                      </div>

                      {/* BOTTOM CARD ACTION ROW */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="text-[11px] font-medium text-[#76758C] flex items-center gap-1.5">
                          <i className="fa-regular fa-calendar text-[#7C3AED]" />
                          {dateStr}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setExpandedLogId(isLogOpen ? null : t.id)}
                            className="neu-btn px-3 py-1.5 rounded-xl text-[11px] font-semibold text-[#76758C] hover:text-[#1E1E2D] flex items-center gap-1.5 cursor-pointer"
                          >
                            <i className="fa-solid fa-code-branch text-[#7C3AED]" />
                            <span>Log ({auditLogs.length})</span>
                          </button>

                          <button
                            onClick={() => handleCycleStatus(t.id, t.status)}
                            disabled={isBusy}
                            title="Click to advance ticket stage"
                            className={`neu-btn px-3 py-1.5 rounded-xl text-[11px] font-bold ${meta.badgeClass} flex items-center gap-1.5 cursor-pointer`}
                          >
                            <span>{isBusy ? "..." : meta.label}</span>
                            <i className="fa-solid fa-rotate text-[10px]" />
                          </button>

                          <button
                            onClick={() => handleDelete(t.id)}
                            disabled={isBusy}
                            title="Delete Ticket"
                            className="neu-btn w-8 h-8 rounded-xl text-[11px] text-[#76758C] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                          >
                            <i className="fa-solid fa-trash-can" />
                          </button>
                        </div>
                      </div>

                      {/* JSONB AUDIT LOG PANEL */}
                      {isLogOpen && (
                        <div className="neu-inset rounded-2xl p-3.5 space-y-2 text-[11px]">
                          <p className="font-bold text-[10px] uppercase tracking-wider text-[#7C3AED]">
                            PostgreSQL JSONB Audit Trail
                          </p>
                          {auditLogs.map((log, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between text-[#1E1E2D] font-mono text-[10px]"
                            >
                              <span>• {log.action}</span>
                              <span className="text-[#76758C]">
                                {new Date(log.timestamp).toLocaleTimeString("en-US")}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE-FIRST FLOATING BOTTOM NAVIGATION */}
      <nav className="lg:hidden neu-bottom-nav fixed bottom-0 inset-x-0 z-40 px-4 pt-2.5 pb-4">
        <div className="max-w-md mx-auto grid grid-cols-5 items-center text-center">
          <button
            onClick={() => setStatusFilter("ALL")}
            className={`flex flex-col items-center gap-1 cursor-pointer ${
              statusFilter === "ALL" ? "text-[#7C3AED]" : "text-[#76758C]"
            }`}
          >
            <i className="fa-solid fa-house text-base" />
            <span className="text-[10px] font-semibold">Home</span>
          </button>

          <button
            onClick={() => setStatusFilter("OPEN")}
            className={`flex flex-col items-center gap-1 cursor-pointer ${
              statusFilter === "OPEN" ? "text-[#7C3AED]" : "text-[#76758C]"
            }`}
          >
            <i className="fa-solid fa-clock text-base" />
            <span className="text-[10px] font-semibold">Open</span>
          </button>

          {/* CENTER ELEVATED PURPLE ACTION BUTTON */}
          <div className="flex flex-col items-center -mt-6">
            <button
              onClick={() => setMobileModalOpen(true)}
              aria-label="Create New Ticket"
              className="neu-btn-purple w-14 h-14 rounded-[20px] text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <i className="fa-solid fa-plus text-xl" />
            </button>
            <span className="text-[10px] font-bold text-[#7C3AED] mt-1">New</span>
          </div>

          <button
            onClick={() => setStatusFilter("IN_PROGRESS")}
            className={`flex flex-col items-center gap-1 cursor-pointer ${
              statusFilter === "IN_PROGRESS" ? "text-[#7C3AED]" : "text-[#76758C]"
            }`}
          >
            <i className="fa-solid fa-bolt text-base" />
            <span className="text-[10px] font-semibold">In Progress</span>
          </button>

          <button
            onClick={() => setStatusFilter("RESOLVED")}
            className={`flex flex-col items-center gap-1 cursor-pointer ${
              statusFilter === "RESOLVED" ? "text-[#7C3AED]" : "text-[#76758C]"
            }`}
          >
            <i className="fa-solid fa-circle-check text-base" />
            <span className="text-[10px] font-semibold">Resolved</span>
          </button>
        </div>
      </nav>

      {/* CREATE TICKET MODAL (MOBILE & QUICK ACTION) */}
      {mobileModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1E1E2D]/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="neu-card w-full max-w-md rounded-[30px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#1E1E2D]">Create New Ticket</h2>
                <p className="text-xs text-[#76758C]">
                  Incident processed asynchronously via Redis Worker
                </p>
              </div>
              <button
                onClick={() => setMobileModalOpen(false)}
                className="neu-btn w-9 h-9 rounded-full flex items-center justify-center text-[#76758C] hover:text-rose-500 cursor-pointer"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <TicketForm onSuccessClose={() => setMobileModalOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}