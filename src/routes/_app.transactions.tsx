import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, RotateCcw, Printer } from "lucide-react";
import { transactions, type Transaction } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/transactions")({
  head: () => ({ meta: [{ title: "Transactions — NexusStock" }] }),
  component: Transactions,
});

const typeStyles = {
  sale: { icon: ArrowUpRight, bg: "bg-success/10 text-success" },
  restock: { icon: ArrowDownLeft, bg: "bg-primary/10 text-primary" },
  return: { icon: RotateCcw, bg: "bg-warning/15 text-warning" },
} as const;

const statusStyles: Record<Transaction["status"], string> = {
  completed: "bg-success/10 text-success",
  pending: "bg-warning/15 text-warning",
  refunded: "bg-destructive/10 text-destructive",
};

function Transactions() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Today's Sales", value: "$4,798", trend: "+12%" },
          { label: "This Week", value: "$24,802", trend: "+8.4%" },
          { label: "Pending", value: "3", trend: "" },
          { label: "Refunds", value: "$199", trend: "-2%" },
        ].map((s) => (
          <div key={s.label} className="bg-card rounded-2xl border border-border shadow-soft p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {s.label}
            </p>
            <p className="text-2xl font-bold mt-2">{s.value}</p>
            {s.trend && <p className="text-xs text-success font-semibold mt-1">{s.trend}</p>}
          </div>
        ))}
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="p-5 md:p-6 flex items-center justify-between border-b border-border">
          <div>
            <h2 className="font-bold">All Transactions</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Sales, restocks and returns
            </p>
          </div>
          <Button variant="outline" size="sm">Export</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-secondary/40">
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3 hidden sm:table-cell">Type</th>
                <th className="px-6 py-3">Product</th>
                <th className="px-6 py-3 hidden md:table-cell">Customer</th>
                <th className="px-6 py-3 hidden md:table-cell">Date</th>
                <th className="px-6 py-3 text-right">Qty</th>
                <th className="px-6 py-3 text-right">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {transactions.map((t) => {
                const Icon = typeStyles[t.type].icon;
                return (
                  <tr key={t.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{t.id}</td>
                    <td className="px-6 py-4 hidden sm:table-cell">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium ${typeStyles[t.type].bg}`}
                      >
                        <Icon className="size-3" /> {t.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium">{t.product}</td>
                    <td className="px-6 py-4 text-muted-foreground hidden md:table-cell">
                      {t.customer ?? "—"}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground hidden md:table-cell text-xs">
                      {t.date}
                    </td>
                    <td className="px-6 py-4 text-right font-mono">{t.quantity}</td>
                    <td className="px-6 py-4 text-right font-semibold">
                      ${t.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${statusStyles[t.status]}`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => toast.success(`Receipt ${t.id} sent to printer`)}
                        aria-label="Print receipt"
                        className="size-8 grid place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                      >
                        <Printer className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
