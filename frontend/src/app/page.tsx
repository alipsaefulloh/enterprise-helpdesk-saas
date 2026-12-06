import { Suspense } from "react";
import DashboardClient from "./DashboardClient";

async function getStats() {
  try {
    const res = await fetch("http://localhost:4000/api/tickets/stats", { cache: "no-store" });
    const json = await res.json();
    return json.data;
  } catch {
    return { total: 0, open: 0, inProgress: 0, resolved: 0, source: "offline" };
  }
}

async function getTickets() {
  try {
    const res = await fetch("http://localhost:4000/api/tickets", { cache: "no-store" });
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

async function DashboardDataLoader() {
  const [stats, tickets] = await Promise.all([getStats(), getTickets()]);
  return <DashboardClient initialStats={stats} initialTickets={tickets} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#EFEFF6] flex items-center justify-center text-sm font-semibold text-[#1E1E2D]">
          Loading telemetry from Redis & PostgreSQL...
        </div>
      }
    >
      <DashboardDataLoader />
    </Suspense>
  );
}