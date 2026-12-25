import { emptyInventory, type Inventory, type Transaction } from "./inventory";

/** Made-up products, suppliers and sales, so a new visitor has something to look at. */
export function sampleInventory(now = new Date()): Inventory {
  const products = (
    [
      ["p1", "NVIDIA GeForce RTX 4090", "NV-4090-FE", "Electronics", "s1", 12, 5, 1599],
      ["p2", "MacBook Pro 16\" M3 Max", "APL-MBP-16-M3", "Computers", "s2", 3, 5, 3499],
      ["p3", "Logitech MX Master 3S", "LOG-MX-3S-GR", "Peripherals", "s3", 45, 10, 99],
      ["p4", "Keychron Q1 Mechanical", "KCH-Q1-V2", "Peripherals", "s4", 0, 5, 199],
      ["p5", "Sony WH-1000XM5", "SNY-WH1000-XM5", "Audio", "s5", 28, 10, 399],
      ["p6", "Samsung 49\" Odyssey G9", "SAM-G9-49", "Displays", "s7", 4, 5, 1299],
      ["p7", "Apple Studio Display", "APL-STD-27", "Displays", "s2", 18, 8, 1599],
      ["p8", "Herman Miller Aeron", "HM-AERON-B", "Furniture", "s6", 7, 3, 1795],
      ["p9", "iPad Pro 13\" M4", "APL-IPD-13-M4", "Tablets", "s2", 0, 5, 1299],
      ["p10", "Bose QuietComfort Ultra", "BOSE-QC-ULT", "Audio", "s8", 22, 10, 429],
    ] as const
  ).map(([id, name, sku, category, supplierId, stock, threshold, price]) => ({
    id, name, sku, category, supplierId, stock, threshold, price, cost: Math.round(price * 0.7), lastPrice: Math.round(price * 0.9), image: "",
  }));

  // [days ago, type, product number, quantity, customer]
  const history: [number, Transaction["type"], number, number, string][] = [
    [0, "sale", 1, 2, "Pixel Studios LLC"], [0, "sale", 3, 6, "Acme Co."], [1, "restock", 5, 25, ""],
    [1, "sale", 2, 1, "Vera Holdings"], [2, "return", 4, 1, "John Marsh"], [2, "sale", 10, 4, "Sound Labs"],
    [3, "sale", 7, 1, "Inkwell Design"], [4, "restock", 3, 40, ""], [5, "sale", 5, 5, "Sound Labs"],
    [6, "sale", 8, 2, "Acme Co."], [12, "sale", 6, 1, "Pixel Studios LLC"], [18, "restock", 1, 10, ""],
    [25, "sale", 9, 5, "Vera Holdings"], [40, "restock", 9, 20, ""], [60, "sale", 1, 3, "Inkwell Design"],
  ];
  const transactions = history.map(([daysAgo, type, n, quantity, customer], i): Transaction => {
    const p = products[n - 1];
    const date = new Date(now.getTime() - daysAgo * 86_400_000 - i * 60_000);
    return {
      id: `TXN-${String(history.length - i).padStart(4, "0")}`,
      date: date.toISOString(), type, productId: p.id, product: p.name, quantity,
      amount: quantity * (type === "restock" ? p.cost : p.price),
      party: customer, voided: false, by: "",
    };
  });

  return {
    ...emptyInventory(),
    sample: true,
    nextTransaction: history.length + 1,
    products,
    transactions,
    suppliers: [
      { id: "s1", name: "Global Tech", contact: "James Walker", email: "j.walker@example.com", phone: "+1 (415) 555-0142", active: true },
      { id: "s2", name: "Apple Distribution", contact: "Sarah Chen", email: "schen@example.com", phone: "+1 (408) 555-0199", active: true },
      { id: "s3", name: "Logitech Co.", contact: "Marc Dubois", email: "marc.d@example.com", phone: "+41 21 555 0100", active: true },
      { id: "s4", name: "Keychron Ltd", contact: "Wei Zhang", email: "wei@example.com", phone: "+852 5555 0177", active: true },
      { id: "s5", name: "Sony Trade", contact: "Akira Tanaka", email: "tanaka@example.com", phone: "+81 3 5555 0188", active: true },
      { id: "s6", name: "Herman Miller", contact: "Linda Park", email: "lpark@example.com", phone: "+1 (616) 555-0143", active: false },
      { id: "s7", name: "Samsung Distribution", contact: "", email: "", phone: "", active: true },
      { id: "s8", name: "Bose Corp", contact: "", email: "", phone: "", active: true },
    ],
    settings: { company: "Nexus Trading Co.", email: "ops@example.com", phone: "", currency: "USD", threshold: 5 },
  };
}
