import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Ban, Download, Plus, RotateCcw, Printer, SlidersHorizontal } from "lucide-react";
import { Confirm, Empty, type Question } from "@/components/Fields";
import { TransactionDialog } from "@/components/TransactionDialog";
import { netSales, recentTransactions, toCsv, totalOf, transactionRows } from "@/lib/inventory";
import { printReceipt } from "@/lib/receipt";
import { download, money, shop, useInventory } from "@/lib/store";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/transactions")({
  head: () => ({ meta: [{ title: "Transactions — NexusStock" }] }),
  component: Transactions,
});

const typeStyles = {
  sale: { icon: ArrowUpRight, bg: "bg-success/10 text-success" },
  restock: { icon: ArrowDownLeft, bg: "bg-primary/10 text-primary" },
  return: { icon: RotateCcw, bg: "bg-warning/15 text-warning" },
  adjustment: { icon: SlidersHorizontal, bg: "bg-secondary text-muted-foreground" },
} as const;

function Transactions() {
  const inventory = useInventory();
  const { transactions, settings } = inventory;
  const [adding, setAdding] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const cash = (n: number) => money(n, settings.currency);
  const month = recentTransactions(inventory, 30);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Today's sales", value: cash(netSales(recentTransactions(inventory, 1))) },
          { label: "Last 7 days", value: cash(netSales(recentTransactions(inventory, 7))) },
          { label: "Last 30 days", value: cash(netSales(month)) },
          { label: "Refunds, 30 days", value: cash(totalOf(month, "return")) },
        ].map((s) => (
          <div key={s.label} className="bg-card rounded-2xl border border-border shadow-soft p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {s.label}
            </p>
            <p className="text-2xl font-bold mt-2">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="p-5 md:p-6 flex items-center justify-between border-b border-border">
          <div>
            <h2 className="font-bold">All Transactions</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Sales, restocks, returns and corrections
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => download("transactions.csv", toCsv(transactionRows(transactions)))}>
              <Download className="size-4" /> Export
            </Button>
            <Button size="sm" className="shadow-glow" onClick={() => setAdding(true)}>
              <Plus className="size-4" /> New
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-secondary/40">
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3 hidden sm:table-cell">Type</th>
                <th className="px-6 py-3">Product</th>
                <th className="px-6 py-3 hidden md:table-cell">Customer / supplier</th>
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
                  <tr key={t.id} className={`hover:bg-secondary/40 transition-colors ${t.voided ? "text-muted-foreground line-through" : ""}`}>
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{t.id}</td>
                    <td className="px-6 py-4 hidden sm:table-cell">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium ${typeStyles[t.type].bg}`}
                      >
                        <Icon className="size-3" /> {t.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium">
                      {t.product}
                      {t.by && <span className="block text-xs font-normal text-muted-foreground">by {t.by}</span>}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground hidden md:table-cell">
                      {t.party || "—"}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground hidden md:table-cell text-xs">
                      {new Date(t.date).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
                    </td>
                    <td className="px-6 py-4 text-right font-mono">{t.quantity}</td>
                    <td className="px-6 py-4 text-right font-semibold">
                      {t.type === "adjustment" ? "—" : cash(t.amount)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${t.voided ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"}`}
                      >
                        {t.voided ? "cancelled" : "completed"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end">
                      <button
                        onClick={() => printReceipt(t, settings)}
                        aria-label={`Print receipt ${t.id}`}
                        className="size-8 grid place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                      >
                        <Printer className="size-4" />
                      </button>
                      {!t.voided && (
                        <button
                          onClick={() =>
                            setQuestion({
                              title: `Cancel ${t.id}?`,
                              description: "The stock goes back to what it was, and the amount leaves your reports. The entry stays in this list.",
                              action: "Cancel transaction",
                              run: () => shop.voidTransaction(t.id),
                            })
                          }
                          aria-label={`Cancel ${t.id}`}
                          className="size-8 grid place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-destructive"
                        >
                          <Ban className="size-4" />
                        </button>
                      )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {transactions.length === 0 && <Empty>No transactions yet.</Empty>}
        </div>
      </div>
      {adding && <TransactionDialog onClose={() => setAdding(false)} />}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}
