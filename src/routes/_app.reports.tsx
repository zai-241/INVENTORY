import { createFileRoute } from "@tanstack/react-router";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Download, FileText } from "lucide-react";
import { salesData, categoryBreakdown } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/reports")({
  head: () => ({ meta: [{ title: "Reports — NexusStock" }] }),
  component: Reports,
});

const COLORS = [
  "oklch(0.585 0.215 277)",
  "oklch(0.66 0.2 295)",
  "oklch(0.7 0.18 250)",
  "oklch(0.75 0.16 200)",
  "oklch(0.7 0.16 155)",
  "oklch(0.78 0.16 75)",
];

function Reports() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="font-bold text-lg">Analytics & Reports</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Insights across stock, sales and suppliers
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => toast.success("Exporting PDF…")}>
            <FileText className="size-4" /> PDF
          </Button>
          <Button size="sm" className="shadow-glow" onClick={() => toast.success("Exporting Excel…")}>
            <Download className="size-4" /> Excel
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6">
          <h3 className="font-bold mb-1">Weekly Sales vs Restocks</h3>
          <p className="text-xs text-muted-foreground mb-5">Last 7 days · USD</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesData} margin={{ left: -20, right: 0, top: 10, bottom: 0 }}>
                <CartesianGrid stroke="oklch(0.92 0.01 258)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={11} stroke="oklch(0.55 0.03 258)" />
                <YAxis axisLine={false} tickLine={false} fontSize={11} stroke="oklch(0.55 0.03 258)" />
                <Tooltip
                  cursor={{ fill: "oklch(0.95 0.01 260 / 0.5)" }}
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="sales" fill="oklch(0.585 0.215 277)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="restocks" fill="oklch(0.66 0.2 295)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6">
          <h3 className="font-bold mb-1">Category Mix</h3>
          <p className="text-xs text-muted-foreground mb-5">Inventory by category</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {categoryBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11 }}
                  iconType="circle"
                  layout="horizontal"
                  align="center"
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: "Avg. order value", value: "$842" },
          { label: "Inventory turnover", value: "4.2x" },
          { label: "Stock accuracy", value: "98.6%" },
        ].map((m) => (
          <div key={m.label} className="bg-card rounded-2xl border border-border shadow-soft p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {m.label}
            </p>
            <p className="text-2xl font-bold mt-2">{m.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
