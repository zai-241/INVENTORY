import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Package,
  AlertTriangle,
  XCircle,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { products, stats, salesData, recentActivity } from "@/lib/mock-data";
import { StatusBadge } from "@/components/StatusBadge";

export const Route = createFileRoute("/_app/")({
  head: () => ({
    meta: [{ title: "Dashboard — NexusStock" }],
  }),
  component: Dashboard,
});

interface StatCardProps {
  label: string;
  value: string;
  icon: typeof Package;
  trend?: { value: string; positive?: boolean; label?: string };
  tint?: "primary" | "warning" | "destructive" | "success";
}

const tintMap = {
  primary: "bg-primary/10 text-primary",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/10 text-destructive",
  success: "bg-success/10 text-success",
};

function StatCard({ label, value, icon: Icon, trend, tint = "primary" }: StatCardProps) {
  return (
    <div className="bg-card rounded-2xl border border-border p-5 shadow-soft hover:shadow-card transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            {label}
          </p>
          <p className="text-3xl font-bold mt-2 tracking-tight">{value}</p>
        </div>
        <div className={`size-10 rounded-xl grid place-items-center ${tintMap[tint]}`}>
          <Icon className="size-5" />
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-0.5 font-semibold px-1.5 py-0.5 rounded ${
              trend.positive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
            }`}
          >
            {trend.positive ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {trend.value}
          </span>
          {trend.label && <span className="text-muted-foreground">{trend.label}</span>}
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
        <StatCard
          label="Total Products"
          value={stats.totalProducts.toLocaleString()}
          icon={Package}
          tint="primary"
          trend={{ value: "+12%", positive: true, label: "from last month" }}
        />
        <StatCard
          label="Low Stock Alerts"
          value={String(stats.lowStock)}
          icon={AlertTriangle}
          tint="warning"
          trend={{ value: "+3", positive: false, label: "needs reorder" }}
        />
        <StatCard
          label="Out of Stock"
          value={String(stats.outOfStock)}
          icon={XCircle}
          tint="destructive"
          trend={{ value: "-2", positive: true, label: "vs last week" }}
        />
        <StatCard
          label="Monthly Volume"
          value={`$${(stats.monthlyVolume / 1000).toFixed(1)}k`}
          icon={TrendingUp}
          tint="success"
          trend={{ value: "+8.4%", positive: true, label: "on target" }}
        />
      </div>

      {/* Chart + Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-bold">Inventory Movement</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Sales vs restocks · last 7 days</p>
            </div>
            <div className="flex gap-1 text-[11px] font-medium">
              <button className="px-2.5 py-1 rounded-md bg-secondary text-foreground">7D</button>
              <button className="px-2.5 py-1 rounded-md text-muted-foreground hover:bg-secondary">
                30D
              </button>
              <button className="px-2.5 py-1 rounded-md text-muted-foreground hover:bg-secondary">
                90D
              </button>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData} margin={{ left: -20, right: 0, top: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.585 0.215 277)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="oklch(0.585 0.215 277)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="restockG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.66 0.2 295)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="oklch(0.66 0.2 295)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="oklch(0.92 0.01 258)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={11} stroke="oklch(0.55 0.03 258)" />
                <YAxis axisLine={false} tickLine={false} fontSize={11} stroke="oklch(0.55 0.03 258)" />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="oklch(0.585 0.215 277)"
                  strokeWidth={2.5}
                  fill="url(#salesG)"
                />
                <Area
                  type="monotone"
                  dataKey="restocks"
                  stroke="oklch(0.66 0.2 295)"
                  strokeWidth={2}
                  fill="url(#restockG)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Action Required</h2>
            <span className="text-[11px] text-muted-foreground">Live</span>
          </div>
          <div className="space-y-4">
            {recentActivity.map((a) => (
              <div key={a.id} className="flex gap-3">
                <div
                  className={`size-10 rounded-xl flex-shrink-0 grid place-items-center ${
                    a.type === "warning"
                      ? "bg-warning/15 text-warning"
                      : a.type === "info"
                      ? "bg-primary/10 text-primary"
                      : "bg-secondary text-muted-foreground"
                  }`}
                >
                  <Activity className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{a.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{a.description}</p>
                  <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">
                    {a.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent products */}
      <div className="bg-card rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="p-5 md:p-6 flex items-center justify-between border-b border-border">
          <div>
            <h2 className="font-bold">Recent Inventory</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Latest product movements</p>
          </div>
          <Link
            to="/inventory"
            className="text-xs font-semibold text-primary hover:underline"
          >
            View All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-secondary/40">
                <th className="px-6 py-3">Item</th>
                <th className="px-6 py-3 hidden md:table-cell">SKU</th>
                <th className="px-6 py-3 hidden lg:table-cell">Category</th>
                <th className="px-6 py-3 text-right">Stock</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {products.slice(0, 6).map((p) => (
                <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-6 py-4 font-medium">{p.name}</td>
                  <td className="px-6 py-4 text-muted-foreground hidden md:table-cell font-mono text-xs">
                    {p.sku}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground hidden lg:table-cell">
                    {p.category}
                  </td>
                  <td className="px-6 py-4 text-right font-mono">{p.stock}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
