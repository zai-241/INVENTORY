import { useState } from "react";
import { Choice, Field, FormDialog, number, text } from "@/components/Fields";
import type { TransactionType } from "@/lib/inventory";
import { money, shop, useInventory } from "@/lib/store";

const hints: Record<TransactionType, string> = {
  sale: "Takes items off the shelf.",
  restock: "Adds items you bought from a supplier.",
  return: "Puts back items a customer returned, and takes the refund off your sales.",
  adjustment: "Corrects a count. Use a minus sign for lost or damaged items.",
};

export function TransactionDialog({ productId = "", type: firstType = "sale", onClose }: {
  productId?: string;
  type?: TransactionType;
  onClose: () => void;
}) {
  const { products, suppliers, settings } = useInventory();
  const [type, setType] = useState(firstType);
  const [id, setId] = useState(productId);
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState<string | null>(null); // null means the product's own price
  const [request] = useState(() => crypto.randomUUID()); // One form, one transaction, even if it is sent twice
  const product = products.find((p) => p.id === id);
  const unit = price ?? String(product ? (type === "restock" ? product.cost : product.price) : "");
  const total = Number(quantity) * Number(unit);

  return (
    <FormDialog
      title="New transaction"
      description={hints[type]}
      saveLabel="Record"
      onClose={onClose}
      onSave={(form) =>
        shop.record(
          { type, productId: id, quantity: number(form, "quantity"), unitPrice: type === "adjustment" ? undefined : number(form, "price"), party: text(form, "party") },
          request,
        )
      }
    >
      <Choice label="Type" value={type} onChange={(e) => { setType(e.target.value as TransactionType); setPrice(null); }}>
        <option value="sale">Sale</option>
        <option value="restock">Restock</option>
        <option value="return">Customer return</option>
        <option value="adjustment">Stock correction</option>
      </Choice>
      <Choice label="Product" required value={id} onChange={(e) => { setId(e.target.value); setPrice(null); }}>
        <option value="">Choose a product</option>
        {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock)</option>)}
      </Choice>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Quantity" name="quantity" type="number" step="1" required min={type === "adjustment" ? undefined : 1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        {type !== "adjustment" && (
          <Field label={type === "restock" ? "Cost each" : "Price each"} name="price" type="number" step="0.01" min={0} required value={unit} onChange={(e) => setPrice(e.target.value)} />
        )}
      </div>
      <Field
        key={type}
        label={type === "restock" ? "Supplier" : type === "adjustment" ? "Reason" : "Customer (optional)"}
        name="party"
        defaultValue={type === "restock" ? suppliers.find((s) => s.id === product?.supplierId)?.name : ""}
      />
      {type !== "adjustment" && total > 0 && (
        <p className="text-sm font-semibold">Total: {money(total, settings.currency)}</p>
      )}
    </FormDialog>
  );
}
