import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, Search } from "lucide-react";
import { Empty } from "@/components/Fields";
import { useInventory } from "@/lib/store";

export const Route = createFileRoute("/_app/activity-logs")({
  head: () => ({ meta: [{ title: "Activity Logs — NexusStock" }] }),
  component: ActivityLogs,
});

function ActivityLogs() {
  const { activity } = useInventory();
  const [q, setQ] = useState("");
  const words = q.toLowerCase();
  const filtered = activity.filter((a) => [a.action, a.item, a.details, a.by].some((t) => t.toLowerCase().includes(words)));

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div>
          <h2 className="font-bold text-lg">Activity Logs</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Who changed what: the latest 500 changes. Sales and restocks are under Transactions.
          </p>
        </div>
        <div className="relative md:w-64">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search activity"
            placeholder="Search activity…"
            className="w-full pl-9 pr-3 py-2 bg-secondary border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-ring/30"
          />
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-secondary/40">
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Action</th>
                <th className="px-6 py-3">Item</th>
                <th className="px-6 py-3 hidden md:table-cell">Details</th>
                <th className="px-6 py-3 hidden sm:table-cell">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(a.date).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                      <Activity className="size-3" /> {a.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-medium">{a.item}</td>
                  <td className="px-6 py-4 text-muted-foreground hidden md:table-cell">{a.details || "—"}</td>
                  <td className="px-6 py-4 text-muted-foreground hidden sm:table-cell">{a.by || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <Empty>{activity.length ? "Nothing matches." : "Nothing has changed yet."}</Empty>}
        </div>
      </div>
    </div>
  );
}
