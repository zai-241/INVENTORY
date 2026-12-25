// Runs supabase-schema.sql in a real Postgres (PGlite), with small stand-ins for the parts Supabase provides.
import { beforeAll, describe, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { emptyInventory, record, saveProduct, saveSupplier } from "../src/lib/inventory";
import { sampleInventory } from "../src/lib/sample-data";

const schema = await Bun.file(new URL("../supabase-schema.sql", import.meta.url)).text();
const OWNER = "00000000-0000-4000-8000-000000000001";
const STAFF = "00000000-0000-4000-8000-000000000002";
const STRANGER = "00000000-0000-4000-8000-000000000003";

const supabaseParts = `
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  grant usage on schema auth, storage, public to anon, authenticated;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id serial primary key, bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated;
  grant all on all sequences in schema storage to anon, authenticated;
  create publication supabase_realtime;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
  insert into auth.users values ('${OWNER}', 'owner@example.com'), ('${STAFF}', 'staff@example.com'), ('${STRANGER}', 'stranger@example.com');
`;

async function newShop(before = "") {
  const db = new PGlite();
  await db.exec(supabaseParts + before);
  await db.exec(schema);
  await db.exec(`insert into public.staff (user_id, email, role) values ('${OWNER}', 'owner@example.com', 'owner'), ('${STAFF}', 'staff@example.com', 'staff')`);
  /** Runs SQL the way the app would: as this person, or as a visitor who isn't signed in. */
  const as = async (user: string | null, sql: string, params: unknown[] = []) =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('test.user', $1, true)", [user ?? ""]);
      await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
      return (await tx.query<Record<string, any>>(sql, params)).rows;
    });
  const add = async (over = {}, user = STAFF): Promise<string> =>
    (await as(user, "select save_product($1) as id", [{ name: "Soap", sku: "soap-1", category: "Bath", price: 25.5, cost: 20, lastPrice: 23, threshold: 3, stock: 10, ...over }]))[0].id;
  const stock = async (id: string) => (await as(STAFF, "select stock from products where id = $1", [id]))[0].stock;
  return { db, as, add, stock };
}
type Shop = Awaited<ReturnType<typeof newShop>>;

describe("who can do what", () => {
  let shop: Shop;
  let id: string;
  beforeAll(async () => {
    shop = await newShop();
    id = await shop.add();
  });
  const tables = ["products", "transactions", "suppliers", "shop_settings", "activity_logs", "staff"];

  test("a visitor who isn't signed in can't read or change anything", async () => {
    for (const t of tables) await expect(shop.as(null, `select * from ${t}`)).rejects.toThrow("permission denied");
    await expect(shop.as(null, "select save_product('{}')")).rejects.toThrow("permission denied");
    await expect(shop.as(null, "select record_transaction('sale', $1, 1)", [id])).rejects.toThrow("permission denied");
  });
  test("a signed-in stranger sees nothing and can't change anything", async () => {
    for (const t of tables) expect(await shop.as(STRANGER, `select * from ${t}`)).toEqual([]);
    await expect(shop.add({ sku: "x" }, STRANGER)).rejects.toThrow("staff list");
    await expect(shop.as(STRANGER, "select record_transaction('sale', $1, 1)", [id])).rejects.toThrow("staff list");
    await expect(shop.as(STRANGER, "select delete_product($1)", [id])).rejects.toThrow("staff list");
    await expect(shop.as(STRANGER, "select add_staff('stranger@example.com', 'owner')")).rejects.toThrow("owner");
  });
  test("nobody can write to the tables directly, not even the owner", async () => {
    for (const sql of [
      "update products set stock = 999", "delete from activity_logs", "update activity_logs set \"user\" = 'x'",
      "update staff set role = 'owner'", "delete from transactions", "insert into suppliers (name) values ('x')", "update shop_settings set company = 'x'",
    ]) for (const user of [STAFF, OWNER]) await expect(shop.as(user, sql)).rejects.toThrow("permission denied");
    await expect(shop.as(OWNER, "select shop_log('Fake', 'x')")).rejects.toThrow("permission denied");
  });
  test("staff can't do the owner's jobs", async () => {
    for (const sql of [
      "select save_settings('{}')", "select add_staff('stranger@example.com')", `select remove_staff('${OWNER}')`, `select import_shop('{}')`,
    ]) await expect(shop.as(STAFF, sql)).rejects.toThrow("owner");
  });
  test("only staff can add or remove photos, and only product photos", async () => {
    const put = "insert into storage.objects (bucket_id, name) values ($1, 'a.jpg')";
    await expect(shop.as(null, put, ["product-images"])).rejects.toThrow("row-level security");
    await expect(shop.as(STRANGER, put, ["product-images"])).rejects.toThrow("row-level security");
    await expect(shop.as(STAFF, put, ["other"])).rejects.toThrow("row-level security");
    await shop.as(STAFF, put, ["product-images"]);
    for (const user of [null, STRANGER]) await shop.as(user, "delete from storage.objects where true");
    expect((await shop.db.query("select * from storage.objects")).rows).toHaveLength(1);
  });
  test("the owner adds and removes staff, but never themselves", async () => {
    await expect(shop.as(OWNER, "select add_staff('nobody@example.com')")).rejects.toThrow("Add user");
    await shop.as(OWNER, "select add_staff(' Stranger@example.com ')");
    expect(await shop.as(STRANGER, "select id from products")).toHaveLength(1);
    await shop.as(OWNER, "select remove_staff($1)", [STRANGER]);
    expect(await shop.as(STRANGER, "select id from products")).toEqual([]);
    await expect(shop.as(OWNER, "select remove_staff($1)", [OWNER])).rejects.toThrow("yourself");
  });
});

describe("the shop's rules, same as in the browser version", () => {
  let shop: Shop;
  beforeAll(async () => void (shop = await newShop()));

  test("starting stock is written down, and editing never changes the stock", async () => {
    const id = await shop.add({ sku: "a1" });
    expect(await shop.as(STAFF, "select type, quantity, by_whom from transactions where product_id = $1", [id])).toEqual([{ type: "adjustment", quantity: 10, by_whom: "staff@example.com" }]);
    await shop.add({ id, sku: "a1", name: "Bar soap", price: 30, stock: 999 });
    expect(await shop.stock(id)).toBe(10);
    const [log] = await shop.as(STAFF, `select product, details, "user" from activity_logs where action = 'Product updated'`);
    expect(log).toEqual({ product: "Bar soap", details: "Name was Soap, Price 25.50 → 30.00", user: "staff@example.com" });
  });
  test("the same SKU can't be used twice, and bad numbers are refused", async () => {
    await shop.add({ sku: "dup" });
    await expect(shop.add({ sku: " DUP " })).rejects.toThrow("already uses the SKU DUP");
    for (const bad of [{ price: -1 }, { cost: null }, { cost: "NaN" }, { stock: 1.5 }, { threshold: -2 }, { name: " " }, { sku: "" }])
      await expect(shop.add({ sku: "bad", ...bad })).rejects.toThrow();
  });
  test("sales, restocks, returns and corrections move the stock", async () => {
    const id = await shop.add({ sku: "b1" });
    for (const [type, quantity, stock, amount] of [["sale", 4, 6, 102], ["restock", 5, 11, 100], ["return", 1, 12, 25.5], ["adjustment", -2, 10, 0]] as const) {
      const [{ t }] = await shop.as(STAFF, "select record_transaction($1, $2, $3) as t", [type, id, quantity]);
      expect(await shop.stock(id)).toBe(stock);
      expect(Number((await shop.as(STAFF, "select amount from transactions where id = $1", [t]))[0].amount)).toBe(amount);
    }
    await expect(shop.as(STAFF, "select record_transaction('sale', $1, 11)", [id])).rejects.toThrow("Only 10 of Soap");
    for (const q of [0, -1]) await expect(shop.as(STAFF, "select record_transaction('sale', $1, $2)", [id, q])).rejects.toThrow("whole number");
  });
  test("sending the same form twice sells once", async () => {
    const id = await shop.add({ sku: "c1" });
    const sell = () => shop.as(STAFF, "select record_transaction('sale', $1, 1, null, '', $2) as t", [id, STRANGER]);
    expect(await sell()).toEqual(await sell());
    expect(await shop.stock(id)).toBe(9);
  });
  test("cancelling puts the stock back once, and never below zero", async () => {
    const id = await shop.add({ sku: "d1" });
    const [{ t }] = await shop.as(STAFF, "select record_transaction('sale', $1, 4) as t", [id]);
    const [{ first }] = await shop.as(STAFF, "select min(id) as first from transactions where product_id = $1", [id]);
    await expect(shop.as(STAFF, "select void_transaction($1)", [first])).rejects.toThrow("already been sold");
    for (let i = 0; i < 2; i++) await shop.as(STAFF, "select void_transaction($1)", [t]);
    expect(await shop.stock(id)).toBe(10);
  });
  test("a supplier in use can't be deleted", async () => {
    const [{ s }] = await shop.as(STAFF, `select save_supplier('{"name":"Acme"}') as s`);
    await expect(shop.as(STAFF, `select save_supplier('{"name":"acme"}')`)).rejects.toThrow("already in your list");
    const id = await shop.add({ sku: "e1", supplierId: s });
    await expect(shop.as(STAFF, "select delete_supplier($1)", [s])).rejects.toThrow("1 product uses");
    await shop.as(STAFF, "select delete_product($1)", [id]);
    await shop.as(STAFF, "select delete_supplier($1)", [s]);
    expect(await shop.as(STAFF, "select id from transactions where product_id = $1", [id])).toHaveLength(1);
  });
});

describe("moving a shop from the browser", () => {
  test("a backup arrives complete, and new entries continue its numbering", async () => {
    const shop = await newShop();
    await shop.add({ sku: "old" });
    const sample = sampleInventory();
    const backup = { ...sample, products: sample.products.slice(1) }; // One product deleted, its sales kept
    await shop.as(OWNER, "select import_shop($1)", [backup]);
    const products = await shop.as(OWNER, "select p.*, s.name as supplier from products p left join suppliers s on s.id = p.\"supplierId\" order by created_at desc");
    expect(products.map((p) => [p.sku, p.stock, p.supplier])).toEqual(
      backup.products.map((p) => [p.sku, p.stock, backup.suppliers.find((s) => s.id === p.supplierId)!.name]));
    const list = await shop.as(OWNER, "select id, amount, product_id, product from transactions order by id desc");
    expect(list.map((t) => Number(t.amount))).toEqual([...backup.transactions].sort((a, b) => b.id.localeCompare(a.id)).map((t) => t.amount));
    expect(new Set(list.filter((t) => t.product === sample.products[0].name).map((t) => t.product_id)).size).toBe(1);
    const [{ t }] = await shop.as(STAFF, "select record_transaction('sale', $1, 1) as t", [products[0].id]);
    expect(Number(t)).toBe(backup.nextTransaction);
  });
  test("a backup that breaks a rule changes nothing", async () => {
    const shop = await newShop();
    await shop.add();
    let bad = saveSupplier(emptyInventory(), { name: "S", contact: "", email: "", phone: "", active: true });
    bad = saveProduct(bad, { name: "A", sku: "A", category: "", supplierId: "", stock: 5, threshold: 1, price: 1, cost: 1, lastPrice: 0, image: "" });
    bad = record(bad, { type: "sale", productId: bad.products[0].id, quantity: 1 });
    bad.products[0].stock = -1;
    await expect(shop.as(OWNER, "select import_shop($1)", [bad])).rejects.toThrow();
    expect((await shop.as(OWNER, "select sku from products")).map((p) => p.sku)).toEqual(["SOAP-1"]);
  });
  test("erasing works", async () => {
    const shop = await newShop();
    await shop.add();
    await shop.as(OWNER, "select import_shop($1)", [emptyInventory()]);
    expect(await shop.as(OWNER, "select * from products")).toEqual([]);
    expect(await shop.as(OWNER, "select action from activity_logs where action = 'Shop replaced'")).toHaveLength(1);
  });
});

describe("a project that used the first Supabase version", () => {
  const firstVersion = `
    create table public.products (id uuid default gen_random_uuid() primary key, name text not null, sku text unique not null, category text not null,
      "wholesalePrice" numeric not null, "lastPrice" numeric not null, stock integer not null, threshold integer not null, price numeric not null,
      status text not null, image_url text, created_at timestamptz default now() not null);
    alter table public.products enable row level security;
    create policy "Old read" on public.products for select using (true);
    create policy "Old update" on public.products for update using (true);
    create policy "Old delete" on public.products for delete using (true);
    create policy "Old uploads" on storage.objects for insert with check (bucket_id = 'product-images');
    create policy "Another bucket" on storage.objects for insert with check (bucket_id = 'other');
    grant all on public.products to anon, authenticated;
    create table public.activity_logs (id uuid default gen_random_uuid() primary key, action text not null, product text not null, details text,
      "user" text default 'Admin', date text, created_at timestamptz default now() not null);
    alter table public.activity_logs enable row level security;
    create policy "Old insert" on public.activity_logs for insert with check (true);
    grant all on public.activity_logs to anon, authenticated;
    insert into public.products (name, sku, category, "wholesalePrice", "lastPrice", stock, threshold, price, status) values ('Mouse', 'ms-1', 'Peripherals', 70, 90, 4, 5, 99, 'low-stock');
    insert into public.activity_logs (action, product, date) values ('Product Added', 'Mouse', 'Just now');`;

  test("keeps its products and activity, and closes the old open rules", async () => {
    const shop = await newShop(firstVersion);
    await shop.db.exec(schema); // Running it again is harmless
    const [mouse] = await shop.as(STAFF, "select * from products");
    expect(mouse).toMatchObject({ name: "Mouse", stock: 4, wholesalePrice: "70", lastPrice: "90" });
    expect(await shop.as(STAFF, "select * from activity_logs")).toHaveLength(1);
    await expect(shop.as(null, "select * from products")).rejects.toThrow("permission denied");
    await expect(shop.as(null, "delete from products where true")).rejects.toThrow("permission denied");
    await expect(shop.as(null, "insert into storage.objects (bucket_id, name) values ('product-images', 'x')")).rejects.toThrow("row-level security");
    await shop.as(null, "insert into storage.objects (bucket_id, name) values ('other', 'x')"); // Not ours to change
    await shop.as(STAFF, "select record_transaction('sale', $1, 1)", [mouse.id]);
    expect(await shop.stock(mouse.id)).toBe(3);
  });
});
