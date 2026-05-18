import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, Plus, Filter, MoreHorizontal } from "lucide-react";
import { products } from "@/lib/mock-data";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/inventory")({
  head: () => ({ meta: [{ title: "Inventory — NexusStock" }] }),
  component: Inventory,
});

const categories = ["All", "Electronics", "Computers", "Peripherals", "Audio", "Displays", "Furniture", "Tablets"];

function Inventory() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");

  const filtered = useMemo(
    () =>
      products.filter((p) => {
        const matchQ =
          !q ||
          p.name.toLowerCase().includes(q.toLowerCase()) ||
          p.sku.toLowerCase().includes(q.toLowerCase());
        const matchC = cat === "All" || p.category === cat;
        return matchQ && matchC;
      }),
    [q, cat]
  );

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6">
        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div>
            <h2 className="font-bold text-lg">Products</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {filtered.length} of {products.length} items
            </p>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name or SKU…"
                className="w-full pl-9 pr-3 py-2 bg-secondary border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>
            <Button variant="outline" size="sm">
              <Filter className="size-4" /> Filter
            </Button>
            <Button size="sm" className="shadow-glow">
              <Plus className="size-4" /> Add
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-5">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                cat === c
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-secondary/40">
                <th className="px-6 py-3">Product</th>
                <th className="px-6 py-3 hidden md:table-cell">SKU</th>
                <th className="px-6 py-3 hidden lg:table-cell">Category</th>
                <th className="px-6 py-3 hidden lg:table-cell">Supplier</th>
                <th className="px-6 py-3 text-right">Stock</th>
                <th className="px-6 py-3 text-right hidden sm:table-cell">Price</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-lg bg-gradient-to-br from-primary/15 to-primary-glow/15 text-primary grid place-items-center text-xs font-bold">
                        {p.name.charAt(0)}
                      </div>
                      <span className="font-medium">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground hidden md:table-cell font-mono text-xs">
                    {p.sku}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground hidden lg:table-cell">{p.category}</td>
                  <td className="px-6 py-4 text-muted-foreground hidden lg:table-cell">{p.supplier}</td>
                  <td className="px-6 py-4 text-right font-mono">{p.stock}</td>
                  <td className="px-6 py-4 text-right hidden sm:table-cell font-medium">
                    ${p.price.toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      aria-label="More"
                      className="size-8 grid place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <MoreHorizontal className="size-4" />
                    </button>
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
