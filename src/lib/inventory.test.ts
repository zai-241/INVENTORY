import { describe, expect, test } from "bun:test";
import {
  categoryMix, dailySeries, deleteProduct, deleteSupplier, emptyInventory, inventorySchema, netSales, record,
  recentTransactions, saveProduct, saveSupplier, stockStatus, toCsv, topProducts, voidTransaction,
} from "./inventory";
import { sampleInventory } from "./sample-data";

const now = new Date(2026, 5, 15, 12);
const input = { name: "Soap", sku: "soap-1", category: "Bath", supplierId: "", stock: 10, threshold: 3, price: 25.5, cost: 20, lastPrice: 23, image: "" };
const shop = () => saveProduct(emptyInventory(), input, now);
const id = (s = shop()) => s.products[0].id;

describe("products", () => {
  test("starting stock is written down as a transaction", () => {
    const s = shop();
    expect(s.products[0]).toMatchObject({ sku: "SOAP-1", stock: 10 });
    expect(s.transactions[0]).toMatchObject({ type: "adjustment", quantity: 10, amount: 0 });
  });
  test("the same SKU can't be used twice, and bad numbers are refused", () => {
    expect(() => saveProduct(shop(), { ...input, name: "Other" })).toThrow("already uses the SKU");
    for (const bad of [{ price: -1 }, { cost: NaN }, { stock: 1.5 }, { threshold: -2 }, { name: " " }])
      expect(() => saveProduct(emptyInventory(), { ...input, ...bad })).toThrow();
  });
  test("editing details never changes the stock", () => {
    const s = shop();
    expect(saveProduct(s, { ...input, id: id(s), name: "Bar soap", stock: 999 }).products[0]).toMatchObject({ name: "Bar soap", stock: 10 });
  });
  test("stock status", () => {
    expect([0, 3, 4].map((stock) => stockStatus({ stock, threshold: 3 }))).toEqual(["out-of-stock", "low-stock", "in-stock"]);
  });
});

describe("transactions", () => {
  test("sales, restocks, returns and corrections move the stock", () => {
    let s = shop();
    const steps = [["sale", 4, 6], ["restock", 5, 11], ["return", 1, 12], ["adjustment", -2, 10]] as const;
    for (const [type, quantity, stock] of steps) {
      s = record(s, { type, productId: id(s), quantity }, now);
      expect(s.products[0].stock).toBe(stock);
    }
    expect(s.transactions.map((t) => t.amount)).toEqual([0, 25.5, 100, 102, 0]);
    expect(new Set(s.transactions.map((t) => t.id)).size).toBe(5);
  });
  test("you can't sell what you don't have", () => {
    const s = shop();
    expect(() => record(s, { type: "sale", productId: id(s), quantity: 11 })).toThrow("Only 10");
    for (const quantity of [0, -1, 1.5]) expect(() => record(s, { type: "sale", productId: id(s), quantity })).toThrow();
  });
  test("cancelling puts the stock back once, and never below zero", () => {
    const first = shop();
    const sold = record(first, { type: "sale", productId: id(first), quantity: 4 }, now);
    const undone = voidTransaction(sold, sold.transactions[0].id);
    expect(undone.products[0].stock).toBe(10);
    expect(voidTransaction(undone, sold.transactions[0].id).products[0].stock).toBe(10);
    expect(() => voidTransaction(sold, first.transactions[0].id)).toThrow("already been sold");
  });
});

test("every change to a product is written in the activity log, and old backups without one still open", () => {
  let s = shop();
  s = saveProduct(s, { ...input, id: id(s), price: 30 }, now);
  s = deleteProduct(s, id(s), now);
  expect(s.activity.map((a) => [a.action, a.details])).toEqual([
    ["Product deleted", "SKU SOAP-1, 10 in stock"], ["Product updated", "Price 25.5 → 30"], ["Product added", "Starting stock: 10"],
  ]);
  const { activity: _, ...old } = shop();
  expect(inventorySchema.parse(old).activity).toEqual([]);
});

test("a supplier in use can't be deleted", () => {
  let s = saveSupplier(emptyInventory(), { name: "Acme", contact: "", email: "", phone: "", active: true });
  expect(() => saveSupplier(s, { name: "acme", contact: "", email: "", phone: "", active: true })).toThrow("already in your list");
  s = saveProduct(s, { ...input, supplierId: s.suppliers[0].id });
  expect(() => deleteSupplier(s, s.suppliers[0].id)).toThrow("1 product uses");
});

test("reports leave out cancelled entries and take off returns", () => {
  let s = shop();
  const productId = id(s);
  s = record(s, { type: "sale", productId, quantity: 9 }, new Date(2026, 5, 1));
  s = record(s, { type: "restock", productId, quantity: 9 }, new Date(2026, 5, 9, 0, 0, 1));
  s = record(s, { type: "sale", productId, quantity: 3 }, now);
  s = record(s, { type: "return", productId, quantity: 1 }, now);
  s = record(s, { type: "sale", productId, quantity: 2 }, now);
  s = voidTransaction(s, s.transactions[0].id);
  const week = recentTransactions(s, 7, now);
  expect(netSales(week)).toBe(51);
  const days = dailySeries(s, 7, now);
  expect(days).toHaveLength(7);
  expect(days[0].restocks).toBe(180);
  expect(days[6].sales).toBe(51);
  expect(topProducts(week)).toEqual([{ name: "Soap", quantity: 2, amount: 51 }]);
  expect(categoryMix(s)).toEqual([{ name: "Bath", value: 8 }]);
});

test("exports are safe to open in Excel", () => {
  expect(toCsv([["=1+1", 'a "b"', "x,y", -5]])).toBe("\uFEFF'=1+1,\"a \"\"b\"\"\",\"x,y\",-5");
});

test("the sample data and an empty shop are both valid", () => {
  for (const s of [sampleInventory(), emptyInventory()]) expect(inventorySchema.safeParse(s).success).toBe(true);
});
