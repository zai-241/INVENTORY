// The rules of the shop: plain functions with no screens and no storage, so they are easy to test.
import { z } from "zod";

export type StockStatus = "in-stock" | "low-stock" | "out-of-stock";

const product = z.object({
  id: z.string(),
  name: z.string(),
  sku: z.string(),
  category: z.string(),
  supplierId: z.string(),
  stock: z.number().int().min(0),
  threshold: z.number().int().min(0),
  price: z.number().min(0),
  /** What the shop pays for one. */
  cost: z.number().min(0),
  /** The lowest price the shop will accept, or 0 when there isn't one. */
  lastPrice: z.number().min(0).default(0),
  /** A web address, or the photo itself when the shop lives in the browser. */
  image: z.string().default(""),
});

const supplier = z.object({
  id: z.string(),
  name: z.string(),
  contact: z.string(),
  email: z.string(),
  phone: z.string(),
  active: z.boolean(),
});

const transaction = z.object({
  id: z.string(),
  date: z.string().datetime(),
  type: z.enum(["sale", "restock", "return", "adjustment"]),
  productId: z.string(),
  /** Kept as it was, so old receipts still make sense after a product is renamed or deleted. */
  product: z.string(),
  /** Always positive, except adjustments, which can go either way. */
  quantity: z.number().int(),
  amount: z.number().min(0),
  party: z.string(),
  voided: z.boolean(),
  by: z.string().default(""),
});

const activity = z.object({
  id: z.string(),
  date: z.string().datetime(),
  action: z.string(),
  item: z.string(),
  details: z.string(),
  by: z.string(),
});

const settings = z.object({
  company: z.string(),
  email: z.string(),
  phone: z.string(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  threshold: z.number().int().min(0),
});

export const inventorySchema = z.object({
  version: z.literal(1),
  sample: z.boolean(),
  nextTransaction: z.number().int().positive(),
  products: z.array(product),
  suppliers: z.array(supplier),
  transactions: z.array(transaction),
  activity: z.array(activity).default([]), // Backups made before there was a log don't have one
  settings,
});

export type Inventory = z.infer<typeof inventorySchema>;
export type Product = z.infer<typeof product>;
export type Supplier = z.infer<typeof supplier>;
export type Transaction = z.infer<typeof transaction>;
export type Activity = z.infer<typeof activity>;
export type TransactionType = Transaction["type"];
export type Settings = z.infer<typeof settings>;

export const emptyInventory = (): Inventory => ({
  version: 1,
  sample: false,
  nextTransaction: 1,
  products: [],
  suppliers: [],
  transactions: [],
  activity: [],
  settings: { company: "My Shop", email: "", phone: "", currency: "PHP", threshold: 5 },
});

/** A problem the person can fix. Its message is shown as it is. */
export class InventoryError extends Error {}
const refuse = (message: string): never => {
  throw new InventoryError(message);
};
const newId = () => crypto.randomUUID();
const cents = (n: number) => Math.round(n * 100) / 100 + 0; // "+ 0" turns -0 into 0

const log = (state: Inventory, now: Date, action: string, item: string, details = ""): Inventory => ({
  ...state,
  activity: [{ id: newId(), date: now.toISOString(), action, item, details, by: "You" }, ...state.activity].slice(0, 500),
});

export const stockStatus = (p: Pick<Product, "stock" | "threshold">): StockStatus =>
  p.stock <= 0 ? "out-of-stock" : p.stock <= p.threshold ? "low-stock" : "in-stock";

/** How a transaction changes the stock. */
export const stockChange = (t: Pick<Transaction, "type" | "quantity">) =>
  t.type === "sale" ? -t.quantity : t.quantity;

// ── Products ──────────────────────────────────────────────

export type ProductInput = Omit<Product, "id"> & { id?: string };


export function saveProduct(state: Inventory, input: ProductInput, now = new Date()): Inventory {
  const name = input.name.trim();
  const sku = input.sku.trim().toUpperCase();
  const category = input.category.trim() || "Other";
  if (!name) refuse("Enter a product name.");
  if (!sku) refuse("Enter a SKU.");
  if (state.products.some((p) => p.id !== input.id && p.sku.toUpperCase() === sku))
    refuse(`Another product already uses the SKU ${sku}.`);
  for (const [label, n] of [["Selling price", input.price], ["Wholesale price", input.cost], ["Last price", input.lastPrice]] as const)
    if (!Number.isFinite(n) || n < 0) refuse(`${label} must be 0 or more.`);
  if (!Number.isInteger(input.threshold) || input.threshold < 0) refuse("The reorder level must be a whole number.");

  const existing = state.products.find((p) => p.id === input.id);
  const details = {
    name, sku, category,
    supplierId: input.supplierId,
    threshold: input.threshold,
    price: cents(input.price),
    cost: cents(input.cost),
    lastPrice: cents(input.lastPrice),
    image: input.image,
  };
  if (existing) {
    // Stock only changes through transactions, so the history always adds up
    const changed = ([["SKU", "sku"], ["Price", "price"], ["Wholesale price", "cost"], ["Last price", "lastPrice"], ["Reorder level", "threshold"]] as const)
      .filter(([, key]) => existing[key] !== details[key])
      .map(([label, key]) => `${label} ${existing[key]} → ${details[key]}`);
    if (existing.name !== name) changed.unshift(`Name was ${existing.name}`);
    const next = { ...state, products: state.products.map((p) => (p.id === existing.id ? { ...p, ...details } : p)) };
    return log(next, now, "Product updated", name, changed.join(", "));
  }
  if (!Number.isInteger(input.stock) || input.stock < 0) refuse("Stock must be a whole number.");
  const added = { ...details, id: newId(), stock: 0 };
  const next = log({ ...state, products: [added, ...state.products] }, now, "Product added", name, `Starting stock: ${input.stock}`);
  return input.stock
    ? record(next, { type: "adjustment", productId: added.id, quantity: input.stock, party: "Starting stock" }, now)
    : next;
}

export function deleteProduct(state: Inventory, id: string, now = new Date()): Inventory {
  const item = state.products.find((p) => p.id === id);
  if (!item) return state;
  const next = { ...state, products: state.products.filter((p) => p.id !== id) };
  return log(next, now, "Product deleted", item.name, `SKU ${item.sku}, ${item.stock} in stock`);
}

// ── Transactions ──────────────────────────────────────────

export interface TransactionInput {
  type: TransactionType;
  productId: string;
  quantity: number;
  /** Price of one item. Left out, it is the product's price, or its cost for restocks. */
  unitPrice?: number;
  party?: string;
}

export function record(state: Inventory, input: TransactionInput, now = new Date()): Inventory {
  const item = state.products.find((p) => p.id === input.productId) ?? refuse("Choose a product.");
  const { quantity, type } = input;
  if (!Number.isInteger(quantity) || quantity === 0 || (quantity < 0 && type !== "adjustment"))
    refuse("Enter a whole number of items.");
  const stock = item.stock + stockChange(input);
  if (stock < 0) refuse(`Only ${item.stock} of ${item.name} in stock.`);
  const unit = type === "adjustment" ? 0 : (input.unitPrice ?? (type === "restock" ? item.cost : item.price));
  if (!Number.isFinite(unit) || unit < 0) refuse("The price must be 0 or more.");

  const entry: Transaction = {
    id: `TXN-${String(state.nextTransaction).padStart(4, "0")}`,
    date: now.toISOString(),
    type,
    productId: item.id,
    product: item.name,
    quantity,
    amount: cents(unit * quantity),
    party: input.party?.trim() ?? "",
    voided: false,
    by: "",
  };
  return {
    ...state,
    nextTransaction: state.nextTransaction + 1,
    transactions: [entry, ...state.transactions],
    products: state.products.map((p) => (p.id === item.id ? { ...p, stock } : p)),
  };
}

/** Cancels a mistake. The entry stays in the list, and the stock goes back. */
export function voidTransaction(state: Inventory, id: string, now = new Date()): Inventory {
  const entry = state.transactions.find((t) => t.id === id && !t.voided);
  if (!entry) return state;
  const item = state.products.find((p) => p.id === entry.productId);
  if (item && item.stock - stockChange(entry) < 0)
    refuse(`Can't cancel this: some of the ${item.name} it added has already been sold.`);
  const next = {
    ...state,
    transactions: state.transactions.map((t) => (t.id === id ? { ...t, voided: true } : t)),
    products: state.products.map((p) => (p.id === entry.productId ? { ...p, stock: p.stock - stockChange(entry) } : p)),
  };
  return log(next, now, "Transaction cancelled", entry.product, entry.id);
}

// ── Suppliers ─────────────────────────────────────────────

export type SupplierInput = Omit<Supplier, "id"> & { id?: string };

export function saveSupplier(state: Inventory, input: SupplierInput, now = new Date()): Inventory {
  const name = input.name.trim();
  if (!name) refuse("Enter a supplier name.");
  if (state.suppliers.some((s) => s.id !== input.id && s.name.toLowerCase() === name.toLowerCase()))
    refuse(`${name} is already in your list.`);
  const saved = { ...input, name, id: input.id ?? newId() };
  const next = {
    ...state,
    suppliers: input.id ? state.suppliers.map((s) => (s.id === input.id ? saved : s)) : [saved, ...state.suppliers],
  };
  return log(next, now, input.id ? "Supplier updated" : "Supplier added", name);
}

export function deleteSupplier(state: Inventory, id: string, now = new Date()): Inventory {
  const used = state.products.filter((p) => p.supplierId === id).length;
  if (used) refuse(`${used} product${used === 1 ? " uses" : "s use"} this supplier. Change them first, or mark the supplier inactive.`);
  const gone = state.suppliers.find((s) => s.id === id);
  if (!gone) return state;
  return log({ ...state, suppliers: state.suppliers.filter((s) => s.id !== id) }, now, "Supplier deleted", gone.name);
}

// ── Reports ───────────────────────────────────────────────

const dayKey = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

/** Everything that happened in the last `days` days, today included. Cancelled entries are left out. */
export function recentTransactions(state: Inventory, days: number, now = new Date()) {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
  return state.transactions.filter((t) => !t.voided && new Date(t.date) >= from);
}

const total = (list: Transaction[], type: TransactionType) =>
  cents(list.filter((t) => t.type === type).reduce((sum, t) => sum + t.amount, 0));

/** Sales with returns taken off, so a refund never counts as income. */
export const netSales = (list: Transaction[]) => cents(total(list, "sale") - total(list, "return"));
export const totalOf = total;

export function dailySeries(state: Inventory, days: number, now = new Date()) {
  const list = recentTransactions(state, days, now);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1 + i);
    const today = list.filter((t) => dayKey(new Date(t.date)) === dayKey(date));
    return {
      name: date.toLocaleDateString("en", days <= 7 ? { weekday: "short" } : { month: "short", day: "numeric" }),
      sales: netSales(today),
      restocks: total(today, "restock"),
    };
  });
}

export function categoryMix(state: Inventory) {
  const sums = new Map<string, number>();
  for (const p of state.products) sums.set(p.category, (sums.get(p.category) ?? 0) + p.stock);
  return [...sums].map(([name, value]) => ({ name, value })).filter((c) => c.value > 0).sort((a, b) => b.value - a.value);
}

export function topProducts(list: Transaction[], count = 5) {
  const sums = new Map<string, { name: string; quantity: number; amount: number }>();
  for (const t of list) {
    if (t.type !== "sale" && t.type !== "return") continue;
    const sign = t.type === "sale" ? 1 : -1;
    const row = sums.get(t.productId) ?? { name: t.product, quantity: 0, amount: 0 };
    sums.set(t.productId, { name: row.name, quantity: row.quantity + sign * t.quantity, amount: cents(row.amount + sign * t.amount) });
  }
  return [...sums.values()].filter((r) => r.quantity > 0).sort((a, b) => b.amount - a.amount).slice(0, count);
}

export const stockValue = (state: Inventory) => cents(state.products.reduce((sum, p) => sum + p.stock * p.cost, 0));

/** Opens in Excel. A leading quote stops a name like "=1+1" from running as a formula. */
export function toCsv(rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    const text = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

export const transactionRows = (list: Transaction[]) => [
  ["ID", "Date", "Type", "Product", "Customer or supplier", "Quantity", "Amount", "Status"],
  ...list.map((t) => [t.id, new Date(t.date).toLocaleString("sv"), t.type, t.product, t.party, t.quantity, t.amount, t.voided ? "cancelled" : "completed"]),
];
