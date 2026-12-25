import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { emptyInventory, inventorySchema, InventoryError, type Inventory } from "./inventory";
import { sampleInventory } from "./sample-data";

const KEY = "nexusstock.inventory";
const listeners = new Set<() => void>();
const serverState = emptyInventory();
let state: Inventory | null = null;

function load(): Inventory {
  const saved = localStorage.getItem(KEY);
  if (!saved) return sampleInventory();
  try {
    return inventorySchema.parse(JSON.parse(saved));
  } catch {
    // Never overwrite something we can't read: keep a copy, so it can still be rescued
    localStorage.setItem(`${KEY}.unreadable`, saved);
    return emptyInventory();
  }
}

const current = () => (state ??= load());

function save(next: Inventory) {
  localStorage.setItem(KEY, JSON.stringify(next)); // Throws when the browser is full, before anything changes on screen
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  // Another tab may change the inventory too
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    state = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useInventory = () => useSyncExternalStore(subscribe, current, () => serverState);

/** Applies a change, tells the person how it went, and returns whether it worked. */
export function change(apply: (state: Inventory) => Inventory, done?: string): boolean {
  try {
    state = null; // Start from what is really saved, in case another tab just changed it
    save(apply(current()));
    if (done) toast.success(done);
    return true;
  } catch (error) {
    if (error instanceof InventoryError) toast.error(error.message);
    else {
      console.error(error);
      toast.error("That couldn't be saved. Your browser may be out of space.");
    }
    return false;
  }
}

export function readBackup(text: string): Inventory {
  try {
    return inventorySchema.parse(JSON.parse(text));
  } catch {
    throw new InventoryError("That file isn't a NexusStock backup.");
  }
}

export function download(name: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const money = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};
