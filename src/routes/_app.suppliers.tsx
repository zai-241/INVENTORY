import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Pencil, Phone, Package, Receipt, Trash2 } from "lucide-react";
import { Confirm, Empty, Field, FormDialog, text, type Question } from "@/components/Fields";
import { deleteSupplier, saveSupplier, type Supplier } from "@/lib/inventory";
import { change, useInventory } from "@/lib/store";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/suppliers")({
  head: () => ({ meta: [{ title: "Suppliers — NexusStock" }] }),
  component: Suppliers,
});

function Suppliers() {
  const { suppliers, products, transactions } = useInventory();
  const [editing, setEditing] = useState<Supplier | "new" | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const restocks = (s: Supplier) =>
    transactions.filter((t) => t.type === "restock" && !t.voided && (t.party ? t.party === s.name : products.some((p) => p.id === t.productId && p.supplierId === s.id))).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-lg">Supplier Network</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{suppliers.filter((s) => s.active).length} active of {suppliers.length}</p>
        </div>
        <Button size="sm" className="shadow-glow" onClick={() => setEditing("new")}>Add Supplier</Button>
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
                  s.active
                    ? "bg-success/10 text-success"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {s.active ? "active" : "inactive"}
              </span>
            </div>
            <div className="mt-5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="size-3.5" />
                {s.email ? <a href={`mailto:${s.email}`} className="truncate hover:text-foreground">{s.email}</a> : "—"}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="size-3.5" />
                {s.phone ? <a href={`tel:${s.phone.replace(/[^+\d]/g, "")}`} className="hover:text-foreground">{s.phone}</a> : "—"}
              </div>
            </div>
            <div className="mt-5 pt-4 border-t border-border grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <Package className="size-4 text-primary" />
                <div>
                  <p className="text-base font-bold leading-none">{products.filter((p) => p.supplierId === s.id).length}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">
                    Products
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Receipt className="size-4 text-primary" />
                <div>
                  <p className="text-base font-bold leading-none">{restocks(s)}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">
                    Restocks
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditing(s)}><Pencil className="size-3.5" /> Edit</Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${s.name}`}
                onClick={() =>
                  setQuestion({
                    title: `Delete ${s.name}?`,
                    description: "Its contact details are removed. Past transactions stay in your records.",
                    action: "Delete",
                    run: () => change((state) => deleteSupplier(state, s.id), "Supplier deleted"),
                  })
                }
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      {suppliers.length === 0 && <Empty>No suppliers yet.</Empty>}
      {editing && <SupplierDialog supplier={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}

function SupplierDialog({ supplier, onClose }: { supplier: Supplier | null; onClose: () => void }) {
  return (
    <FormDialog
      title={supplier ? "Edit supplier" : "New supplier"}
      description="Who you buy from, and how to reach them."
      onClose={onClose}
      onSave={(form) =>
        change(
          (s) =>
            saveSupplier(s, {
              id: supplier?.id,
              name: text(form, "name"),
              contact: text(form, "contact"),
              email: text(form, "email"),
              phone: text(form, "phone"),
              active: form.has("active"),
            }),
          "Supplier saved",
        )
      }
    >
      <Field label="Name" name="name" required defaultValue={supplier?.name} />
      <Field label="Contact person" name="contact" defaultValue={supplier?.contact} />
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Email" name="email" type="email" defaultValue={supplier?.email} />
        <Field label="Phone" name="phone" type="tel" defaultValue={supplier?.phone} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={supplier?.active ?? true} /> I still buy from them
      </label>
    </FormDialog>
  );
}
