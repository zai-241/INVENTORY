// Reads and changes the shared shop in Supabase. The rules are enforced there, by supabase-schema.sql.
import { emptyInventory, InventoryError, type Inventory, type Product, type ProductInput, type Supplier, type SupplierInput, type Transaction, type TransactionInput } from "./inventory";
import { supabase } from "./supabase";

export interface Member {
  user_id: string;
  email: string;
  role: "owner" | "staff";
}

type Failure = { message: string; code?: string } | null;
const NO_REPLY = "No reply from the shop's database. Check your internet, then check the list before you try again.";

/** Turns a Supabase failure into a message a person can act on. */
function check(error: Failure) {
  if (!error) return;
  if (error.code === "P0001") throw new InventoryError(error.message); // Our own messages, from the database functions
  if (["PGRST202", "PGRST205", "42P01", "42883"].includes(error.code ?? ""))
    throw new InventoryError("This Supabase project isn't set up for NexusStock yet. Run supabase-schema.sql in its SQL Editor.");
  if (!error.code) throw new InventoryError(NO_REPLY);
  console.error(error);
  throw new InventoryError("The database refused that. Check what you typed and try again.");
}

async function call(name: string, args: Record<string, unknown> = {}) {
  const { data, error } = await supabase().rpc(name, args);
  check(error);
  return data;
}

const txnId = (n: number) => `TXN-${String(n).padStart(4, "0")}`;
const txnNumber = (id: string) => Number(id.replace("TXN-", ""));

/** Supabase sends at most 1,000 rows at a time, so this asks until there are no more. Newest first. */
async function allRows(table: string, newest = "created_at") {
  const rows: Record<string, any>[] = [];
  for (;;) {
    const { data, error } = await supabase().from(table).select("*").order(newest, { ascending: false }).order("id").range(rows.length, rows.length + 999);
    check(error);
    rows.push(...data!);
    // A row added while reading can show up on two pages
    if (data!.length < 1000) return [...new Map(rows.map((r) => [r.id, r])).values()];
  }
}

/** Everyone on the staff list, or an empty list when this person isn't on it. */
export async function loadStaff(): Promise<Member[]> {
  const { data, error } = await supabase().from("staff").select("user_id, email, role").order("created_at");
  check(error);
  return data as Member[];
}

export async function loadShop(): Promise<Inventory> {
  const db = supabase();
  const [products, suppliers, settings, activity, transactions] = await Promise.all([
    allRows("products"),
    allRows("suppliers"),
    db.from("shop_settings").select("company, email, phone, currency, threshold").single(),
    db.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(500),
    allRows("transactions", "id"),
  ]);
  for (const { error } of [settings, activity]) check(error);
  const iso = (date: string) => new Date(date).toISOString();
  return {
    ...emptyInventory(),
    nextTransaction: (transactions[0]?.id ?? 0) + 1,
    products: products.map((p): Product => ({
      id: p.id, name: p.name, sku: p.sku, category: p.category, supplierId: p.supplierId ?? "", stock: p.stock, threshold: p.threshold,
      price: Number(p.price), cost: Number(p.wholesalePrice), lastPrice: Number(p.lastPrice), image: p.image_url ?? "",
    })),
    suppliers: suppliers.map(({ id, name, contact, email, phone, active }) => ({ id, name, contact, email, phone, active }) as Supplier),
    transactions: transactions.map((t): Transaction => ({
      id: txnId(t.id), date: iso(t.date), type: t.type, productId: t.product_id, product: t.product, quantity: t.quantity,
      amount: Number(t.amount), party: t.party, voided: t.voided, by: t.by_whom,
    })),
    activity: activity.data!.map((a) => ({ id: a.id, date: iso(a.created_at), action: a.action, item: a.product, details: a.details ?? "", by: a.user ?? "" })),
    settings: settings.data!,
  };
}

const BUCKET = "product-images";

async function removePhoto(url: string) {
  const path = url.split(`/public/${BUCKET}/`)[1];
  // Not worth stopping anyone for: the worst case is one unused photo
  if (path) await supabase().storage.from(BUCKET).remove([decodeURIComponent(path)]).catch(console.error);
}

export const cloud = {
  async saveProduct(input: ProductInput, photo: Blob | null, oldImage = "") {
    let image = input.image;
    if (photo) {
      const path = `${crypto.randomUUID()}.jpg`;
      const { error } = await supabase().storage.from(BUCKET).upload(path, photo, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (error) {
        console.error(error);
        throw new InventoryError("The photo couldn't be uploaded, so nothing was saved. Try again, or save without a photo.");
      }
      image = supabase().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    }
    try {
      await call("save_product", { p: { ...input, image } });
    } catch (error) {
      // Only when the database said no. Without a reply, the product may have been saved with this photo
      if (photo && (error as Error).message !== NO_REPLY) await removePhoto(image);
      throw error;
    }
    if (oldImage && oldImage !== image) await removePhoto(oldImage);
  },
  async deleteProduct(product: Product) {
    await call("delete_product", { p_id: product.id });
    if (product.image) await removePhoto(product.image);
  },
  record: (t: TransactionInput, request: string) =>
    call("record_transaction", { p_type: t.type, p_product: t.productId || null, p_quantity: t.quantity, p_unit_price: t.unitPrice ?? null, p_party: t.party ?? "", p_request: request }),
  voidTransaction: (id: string) => call("void_transaction", { p_id: txnNumber(id) }),
  saveSupplier: (input: SupplierInput) => call("save_supplier", { p: input }),
  deleteSupplier: (id: string) => call("delete_supplier", { p_id: id }),
  saveSettings: (settings: Inventory["settings"]) => call("save_settings", { p: settings }),
  replace: (backup: Inventory) => call("import_shop", { p: backup }),
  addStaff: (email: string, role: Member["role"]) => call("add_staff", { p_email: email, p_role: role }),
  removeStaff: (id: string) => call("remove_staff", { p_user: id }),
};
