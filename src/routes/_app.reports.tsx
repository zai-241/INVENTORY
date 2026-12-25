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
import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { Empty } from "@/components/Fields";
import {
  categoryMix, dailySeries, netSales, recentTransactions, stockValue, toCsv, topProducts, totalOf, transactionRows,
} from "@/lib/inventory";
import { download, money, useInventory } from "@/lib/store";
import { Button } from "@/components/ui/button";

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
  const inventory = useInventory();
  const [days, setDays] = useState(7);
  const { settings } = inventory;
  const cash = (n: number) => money(n, settings.currency);
  const list = recentTransactions(inventory, days);
  const sales = list.filter((t) => t.type === "sale");
  const mix = categoryMix(inventory);
  const top = topProducts(list);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="font-bold text-lg">Analytics & Reports</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Insights across stock, sales and suppliers
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <select
            aria-label="Period"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-lg bg-secondary px-2 text-sm outline-none focus:ring-2 focus:ring-ring/30"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="size-4" /> Print or PDF
          </Button>
          <Button size="sm" className="shadow-glow" onClick={() => download(`report-${days}-days.csv`, toCsv(transactionRows(list)))}>
            <Download className="size-4" /> Excel
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6">
          <h3 className="font-bold mb-1">Sales vs Restocks</h3>
          <p className="text-xs text-muted-foreground mb-5">Last {days} days · {settings.currency}</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries(inventory, days)} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
                <CartesianGrid stroke="oklch(0.92 0.01 258)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" minTickGap={24} axisLine={false} tickLine={false} fontSize={11} stroke="oklch(0.55 0.03 258)" />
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
          <p className="text-xs text-muted-foreground mb-5">Items in stock, by category</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={mix}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {mix.map((_, i) => (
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
          { label: "Net sales", value: cash(netSales(list)) },
          { label: "Average sale", value: sales.length ? cash(totalOf(list, "sale") / sales.length) : "—" },
          { label: "Stock value at cost", value: cash(stockValue(inventory)) },
        ].map((m) => (
          <div key={m.label} className="bg-card rounded-2xl border border-border shadow-soft p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {m.label}
            </p>
            <p className="text-2xl font-bold mt-2">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6">
        <h3 className="font-bold mb-3">Best sellers</h3>
        {top.length === 0 && <Empty>No sales in this period.</Empty>}
        <ol className="divide-y divide-border text-sm">
          {top.map((p) => (
            <li key={p.name} className="flex justify-between gap-4 py-2.5">
              <span className="font-medium">{p.name}</span>
              <span className="text-muted-foreground">{p.quantity} sold · {cash(p.amount)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
