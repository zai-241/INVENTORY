import { createFileRoute } from "@tanstack/react-router";
import { Mail, Phone, Package, Receipt } from "lucide-react";
import { suppliers } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/suppliers")({
  head: () => ({ meta: [{ title: "Suppliers — NexusStock" }] }),
  component: Suppliers,
});

function Suppliers() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-lg">Supplier Network</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{suppliers.length} active partners</p>
        </div>
        <Button size="sm" className="shadow-glow">Add Supplier</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
        {suppliers.map((s) => (
          <div
            key={s.id}
            className="bg-card rounded-2xl border border-border shadow-soft hover:shadow-card transition-all p-5"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-xl bg-gradient-to-br from-primary to-primary-glow text-primary-foreground font-bold grid place-items-center">
                  {s.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.contact}</p>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                  s.status === "active"
                    ? "bg-success/10 text-success"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {s.status}
              </span>
            </div>
            <div className="mt-5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="size-3.5" />
                <span className="truncate">{s.email}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="size-3.5" />
                {s.phone}
              </div>
            </div>
            <div className="mt-5 pt-4 border-t border-border grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <Package className="size-4 text-primary" />
                <div>
                  <p className="text-base font-bold leading-none">{s.products}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">
                    Products
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Receipt className="size-4 text-primary" />
                <div>
                  <p className="text-base font-bold leading-none">{s.totalOrders}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">
                    Orders
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
