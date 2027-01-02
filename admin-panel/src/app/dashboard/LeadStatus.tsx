"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const STATUSES = [
  { key: "new", label: "New", dot: "bg-blue-500" },
  { key: "contacted", label: "Contacted", dot: "bg-amber-500" },
  { key: "scheduled", label: "Scheduled", dot: "bg-violet-500" },
  { key: "completed", label: "Completed", dot: "bg-green-500" },
  { key: "lost", label: "Lost", dot: "bg-red-500" },
];

type Stats = { total: number; last7Days: number; byStatus: Record<string, number> };

export function LeadStatus() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.get("/api/leads/stats").then((res) => setStats(res.data)).catch(() => setFailed(true));
  }, []);

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Lead Status</h3>
          <p className="text-xs text-zinc-500">
            {failed ? "Lead figures could not be loaded." : stats ? `${stats.total} leads in total, ${stats.last7Days} in the last 7 days` : "Loading..."}
          </p>
        </div>
        <a href="/leads" className="text-sm text-blue-600 hover:text-blue-700">View all leads</a>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {STATUSES.map(({ key, label, dot }) => (
          <div key={key} className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-800/50">
            <p className="flex items-center gap-2 text-xs text-zinc-500">
              <span className={`h-2 w-2 rounded-full ${dot}`} /> {label}
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-white">{stats ? (stats.byStatus[key] ?? 0) : "-"}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
