import type { Settings, Transaction } from "./inventory";
import { money } from "./store";

const titles = { sale: "Receipt", restock: "Restock record", return: "Refund receipt", adjustment: "Stock correction" };

export function printReceipt(t: Transaction, shop: Settings) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  document.body.append(frame);
  const doc = frame.contentDocument!;
  doc.title = t.id;
  doc.body.style.cssText = "font:14px/1.5 system-ui;max-width:300px;margin:auto";
  // textContent, never innerHTML: names are typed by people
  const line = (left: string, right = "", bold = false) => {
    const row = doc.createElement("div");
    row.style.cssText = `display:flex;justify-content:space-between;gap:16px;${bold ? "font-weight:700;" : ""}`;
    for (const text of [left, right]) row.append(Object.assign(doc.createElement("span"), { textContent: text }));
    doc.body.append(row);
  };
  line(shop.company, "", true);
  for (const contact of [shop.email, shop.phone]) if (contact) line(contact);
  doc.body.append(doc.createElement("hr"));
  line(titles[t.type], t.id);
  line(new Date(t.date).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" }));
  if (t.party) line(t.party);
  doc.body.append(doc.createElement("hr"));
  line(t.product, `× ${t.quantity}`);
  if (t.type !== "adjustment") line("Total", money(t.amount, shop.currency), true);
  if (t.voided) line("CANCELLED", "", true);
  frame.contentWindow!.onafterprint = () => frame.remove();
  frame.contentWindow!.print();
}
