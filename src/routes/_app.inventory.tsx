import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Search, Plus, MoreHorizontal } from "lucide-react";
import { Choice, Confirm, Empty, Field, FormDialog, number, text, type Question } from "@/components/Fields";
import { TransactionDialog } from "@/components/TransactionDialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { stockStatus, type Product, type TransactionType } from "@/lib/inventory";
import { money, shop, useInventory } from "@/lib/store";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/inventory")({
  head: () => ({ meta: [{ title: "Inventory — NexusStock" }] }),
  validateSearch: z.object({
    q: z.coerce.string().optional().catch(undefined),
    status: z.enum(["attention", "in-stock", "low-stock", "out-of-stock"]).optional().catch(undefined),
    add: z.boolean().optional().catch(undefined),
  }),
  component: Inventory,
});

function Inventory() {
  const { products, suppliers, settings } = useInventory();
  const { q = "", status, add } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [cat, setCat] = useState("All");
  const [editing, setEditing] = useState<Product | null>(null);
  const [moving, setMoving] = useState<{ productId: string; type: TransactionType } | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const categories = ["All", ...[...new Set(products.map((p) => p.category))].sort()];
  const words = q.toLowerCase();
  const filtered = products.filter((p) => {
    const s = stockStatus(p);
    return (
      (p.name.toLowerCase().includes(words) || p.sku.toLowerCase().includes(words)) &&
      (!categories.includes(cat) || cat === "All" || p.category === cat) &&
      (!status || s === status || (status === "attention" && s !== "in-stock"))
    );
  });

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
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-40 flex-1 md:w-64">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => navigate({ search: (s) => ({ ...s, q: e.target.value || undefined }), replace: true })}
                aria-label="Search products"
                placeholder="Search by name or SKU…"
                className="w-full pl-9 pr-3 py-2 bg-secondary border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>
            <select
              aria-label="Filter by stock"
              value={status ?? ""}
              onChange={(e) => navigate({ search: (s) => ({ ...s, status: (e.target.value || undefined) as typeof status }), replace: true })}
              className="min-h-9 rounded-lg bg-secondary px-2 text-sm outline-none focus:ring-2 focus:ring-ring/30"
            >
              <option value="">Any stock</option>
              <option value="attention">Needs restocking</option>
              <option value="in-stock">In stock</option>
              <option value="low-stock">Low stock</option>
              <option value="out-of-stock">Out of stock</option>
            </select>
            <Button size="sm" className="shadow-glow" onClick={() => navigate({ search: (s) => ({ ...s, add: true }) })}>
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
                <th className="px-2.5 sm:px-6 py-3">Product</th>
                <th className="px-2.5 sm:px-6 py-3 hidden md:table-cell">SKU</th>
                <th className="px-2.5 sm:px-6 py-3 hidden lg:table-cell">Category</th>
                <th className="px-2.5 sm:px-6 py-3 hidden xl:table-cell">Supplier</th>
                <th className="px-2.5 sm:px-6 py-3 text-right hidden xl:table-cell">Wholesale</th>
                <th className="px-2.5 sm:px-6 py-3 text-right hidden lg:table-cell">Last price</th>
                <th className="px-2.5 sm:px-6 py-3 text-right">Stock</th>
                <th className="px-2.5 sm:px-6 py-3 text-right hidden sm:table-cell">Price</th>
                <th className="px-2.5 sm:px-6 py-3">Status</th>
                <th className="px-2.5 sm:px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-2.5 sm:px-6 py-4">
                    <div className="flex items-center gap-3">
                      {p.image ? (
                        <img src={p.image} alt="" loading="lazy" className="size-9 shrink-0 rounded-lg border border-border object-cover" />
                      ) : (
                        <div className="size-9 shrink-0 rounded-lg bg-gradient-to-br from-primary/15 to-primary-glow/15 text-primary grid place-items-center text-xs font-bold">
                          {p.name.charAt(0)}
                        </div>
                      )}
                      <span className="font-medium">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-2.5 sm:px-6 py-4 text-muted-foreground hidden md:table-cell font-mono text-xs">
                    {p.sku}
                  </td>
                  <td className="px-2.5 sm:px-6 py-4 text-muted-foreground hidden lg:table-cell">{p.category}</td>
                  <td className="px-2.5 sm:px-6 py-4 text-muted-foreground hidden xl:table-cell">
                    {suppliers.find((s) => s.id === p.supplierId)?.name ?? "—"}
                  </td>
                  <td className="px-2.5 sm:px-6 py-4 text-right text-muted-foreground hidden xl:table-cell">{money(p.cost, settings.currency)}</td>
                  <td className="px-2.5 sm:px-6 py-4 text-right text-muted-foreground hidden lg:table-cell">
                    {p.lastPrice ? money(p.lastPrice, settings.currency) : "—"}
                  </td>
                  <td className="px-2.5 sm:px-6 py-4 text-right font-mono">{p.stock}</td>
                  <td className="px-2.5 sm:px-6 py-4 text-right hidden sm:table-cell font-medium">
                    {money(p.price, settings.currency)}
                  </td>
                  <td className="px-2.5 sm:px-6 py-4">
                    <StatusBadge status={stockStatus(p)} />
                  </td>
                  <td className="px-2.5 sm:px-6 py-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        aria-label={`Actions for ${p.name}`}
                        className="size-8 grid place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                      >
                        <MoreHorizontal className="size-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setMoving({ productId: p.id, type: "sale" })}>Sell</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setMoving({ productId: p.id, type: "restock" })}>Restock</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setMoving({ productId: p.id, type: "adjustment" })}>Correct the count</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => setEditing(p)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onSelect={() =>
                            setQuestion({
                              title: `Delete ${p.name}?`,
                              description: `Its ${p.stock} items leave your stock count. Past transactions stay in your records.`,
                              action: "Delete",
                              run: () => shop.deleteProduct(p),
                            })
                          }
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <Empty>{products.length ? "No products match." : "No products yet. Add your first one."}</Empty>}
        </div>
      </div>

      {(add || editing) && (
        <ProductDialog
          key={editing?.id}
          product={editing}
          onClose={() => {
            setEditing(null);
            if (add) navigate({ search: (s) => ({ ...s, add: undefined }), replace: true });
          }}
        />
      )}
      {moving && <TransactionDialog {...moving} onClose={() => setMoving(null)} />}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}

const usualCategories = ["Electronics", "Computers", "Peripherals", "Audio", "Displays", "Furniture", "Tablets", "Other"];

function ProductDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { products, suppliers, settings } = useInventory();
  const [photo, setPhoto] = useState<File | null>(null);
  const [image, setImage] = useState(product?.image ?? "");
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!photo) return setPreview("");
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  return (
    <FormDialog
      title={product ? "Edit product" : "New product"}
      description={product ? "To change the stock, record a transaction instead." : `Prices are in ${settings.currency}.`}
      onClose={onClose}
      onSave={(form) =>
        shop.saveProduct(
          {
            id: product?.id,
            name: text(form, "name"),
            sku: text(form, "sku"),
            category: text(form, "category"),
            supplierId: text(form, "supplierId"),
            stock: product?.stock ?? number(form, "stock"),
            threshold: number(form, "threshold"),
            price: number(form, "price"),
            cost: number(form, "cost"),
            lastPrice: number(form, "lastPrice") || 0,
            image,
          },
          photo,
          product?.image,
        )
      }
    >
      <div className="flex items-center gap-4">
        {preview || image ? (
          <img src={preview || image} alt="Product photo" className="size-20 rounded-lg border border-border object-cover" />
        ) : (
          <div className="size-20 grid place-items-center rounded-lg border border-border bg-secondary text-xs text-muted-foreground">No photo</div>
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <Field label="Photo (optional)" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          {image && !photo && (
            <button type="button" className="text-xs font-semibold text-destructive hover:underline" onClick={() => setImage("")}>Remove photo</button>
          )}
        </div>
      </div>
      <Field label="Name" name="name" required defaultValue={product?.name} />
      <div className="grid grid-cols-2 gap-4">
        <Field label="SKU" name="sku" required defaultValue={product?.sku} />
        <Field label="Category" name="category" list="categories" defaultValue={product?.category} />
        <Field label="Selling price" name="price" type="number" min={0} step="0.01" required defaultValue={product?.price} />
        <Field label="Wholesale price (what you pay)" name="cost" type="number" min={0} step="0.01" required defaultValue={product?.cost} />
        <Field label="Last price (lowest you accept)" name="lastPrice" type="number" min={0} step="0.01" defaultValue={product?.lastPrice || ""} />
        {!product && <Field label="Stock now" name="stock" type="number" min={0} step="1" required defaultValue={0} />}
        <Field label="Reorder level" name="threshold" type="number" min={0} step="1" required defaultValue={product?.threshold ?? settings.threshold} />
      </div>
      <datalist id="categories">
        {[...new Set([...products.map((p) => p.category), ...usualCategories])].map((c) => <option key={c} value={c} />)}
      </datalist>
      <Choice label="Supplier" name="supplierId" defaultValue={product?.supplierId}>
        <option value="">None</option>
        {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </Choice>
    </FormDialog>
  );
}
