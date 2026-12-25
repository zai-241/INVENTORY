// What the screens use. The shop lives in this browser, or in Supabase when that is set up (see supabase.ts).
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { cloud, loadShop, loadStaff, type Member } from "./cloud";
import {
  deleteProduct, deleteSupplier, emptyInventory, inventorySchema, InventoryError, record, saveProduct, saveSupplier, voidTransaction,
  type Inventory, type Product, type ProductInput, type SupplierInput, type TransactionInput,
} from "./inventory";
import { photoBlob, photoText } from "./photo";
import { sampleInventory } from "./sample-data";
import { isShared, supabase } from "./supabase";

const KEY = "nexusstock.inventory";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const serverState = emptyInventory();
let state: Inventory | null = null;

// ── In this browser ───────────────────────────────────────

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

const current = () => (isShared ? (state ?? serverState) : (state ??= load()));

function save(next: Inventory) {
  localStorage.setItem(KEY, JSON.stringify(next)); // Throws when the browser is full, before anything changes on screen
  state = next;
  notify();
}

function subscribe(listener: () => void) {
  // Another tab may change the inventory too
  const onStorage = (e: StorageEvent) => {
    if (isShared || (e.key !== KEY && e.key !== null)) return;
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

// ── In Supabase ───────────────────────────────────────────

export interface Account {
  status: "loading" | "signed-out" | "not-staff" | "failed" | "ready";
  userId: string;
  email: string;
  isOwner: boolean;
  staff: Member[];
  problem: string;
}
const nobody: Account = { status: "loading", userId: "", email: "", isOwner: false, staff: [], problem: "" };
const firstAccount: Account = isShared ? nobody : { ...nobody, status: "ready", isOwner: true };
let account = firstAccount;
let latest = 0;

export const useAccount = () => useSyncExternalStore(subscribe, () => account, () => firstAccount);

/** Reads the whole shop again. Only the newest read counts, so a slow old one can't undo it. */
export async function refresh() {
  if (!isShared) return;
  const mine = ++latest;
  const { data, error: offline } = await supabase().auth.getSession();
  if (mine !== latest) return;
  if (offline && account.status === "ready") {
    // The sign-in couldn't be renewed right now. That is no reason to throw anyone out
    account = { ...account, problem: "No connection to the shop's database." };
    return notify();
  }
  const user = data.session?.user;
  let next: Account = { ...nobody, status: "signed-out" };
  let shop: Inventory | null = null;
  if (user) {
    next = { ...nobody, userId: user.id, email: user.email ?? "" };
    try {
      next.staff = await loadStaff();
      const me = next.staff.find((m) => m.user_id === user.id);
      next.isOwner = me?.role === "owner";
      next.status = me ? "ready" : "not-staff";
      if (me) shop = await loadShop();
    } catch (error) {
      if (!(error instanceof InventoryError)) console.error(error);
      const problem = error instanceof InventoryError ? error.message : "The shop couldn't be opened.";
      // Losing the connection keeps the last known list on screen for the same person
      if (mine === latest && account.status === "ready" && account.userId === user.id) {
        account = { ...account, problem };
        return notify();
      }
      next = { ...next, status: "failed", problem };
    }
  }
  if (mine !== latest) return;
  account = next;
  state = shop;
  notify();
}

/** Keeps the shop up to date while the app is open. Returns how to stop. */
export function connect() {
  if (!isShared) return () => {};
  const db = supabase();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 300); // One sale changes several tables: read once
  };
  const { data } = db.auth.onAuthStateChange(soon);
  const channel = db.channel("shop").on("postgres_changes", { event: "*", schema: "public" }, soon).subscribe();
  const onShow = () => document.visibilityState === "visible" && soon();
  document.addEventListener("visibilitychange", onShow);
  window.addEventListener("online", soon);
  return () => {
    clearTimeout(timer);
    data.subscription.unsubscribe();
    db.removeChannel(channel);
    document.removeEventListener("visibilitychange", onShow);
    window.removeEventListener("online", soon);
  };
}

export async function signIn(email: string, password: string): Promise<string> {
  const { error } = await supabase().auth.signInWithPassword({ email, password });
  if (!error) return "";
  if (error.code === "invalid_credentials") return "That email and password don't match.";
  return error.status ? error.message : "No reply from the server. Check your internet and try again.";
}

export async function signOut() {
  await supabase().auth.signOut({ scope: "local" });
}

// ── Changes ───────────────────────────────────────────────

/** Makes one change wherever the shop lives, tells the person how it went, and returns whether it worked. */
async function change(here: (s: Inventory) => Inventory | Promise<Inventory>, there: () => Promise<unknown>, done: string): Promise<boolean> {
  try {
    if (isShared) {
      await there();
      await refresh();
    } else {
      state = null; // Start from what is really saved, in case another tab just changed it
      save(await here(current()));
    }
    toast.success(done);
    return true;
  } catch (error) {
    if (error instanceof InventoryError) toast.error(error.message);
    else {
      console.error(error);
      toast.error(isShared ? "That couldn't be saved. Try again." : "That couldn't be saved. Your browser may be out of space.");
    }
    return false;
  }
}

export const shop = {
  saveProduct: async (input: ProductInput, photo: File | null, oldImage?: string) => {
    let text = input.image;
    let blob: Blob | null = null;
    try {
      if (photo && isShared) blob = await photoBlob(photo);
      else if (photo) text = await photoText(photo);
    } catch {
      toast.error("That photo couldn't be read. Choose a JPG, PNG or WebP picture.");
      return false;
    }
    return change((s) => saveProduct(s, { ...input, image: text }), () => cloud.saveProduct(input, blob, oldImage), "Product saved");
  },
  deleteProduct: (product: Product) => change((s) => deleteProduct(s, product.id), () => cloud.deleteProduct(product), "Product deleted"),
  record: (input: TransactionInput, request: string) => change((s) => record(s, input), () => cloud.record(input, request), "Recorded"),
  voidTransaction: (id: string) => change((s) => voidTransaction(s, id), () => cloud.voidTransaction(id), "Transaction cancelled"),
  saveSupplier: (input: SupplierInput) => change((s) => saveSupplier(s, input), () => cloud.saveSupplier(input), "Supplier saved"),
  deleteSupplier: (id: string) => change((s) => deleteSupplier(s, id), () => cloud.deleteSupplier(id), "Supplier deleted"),
  saveSettings: (settings: Inventory["settings"]) => change((s) => ({ ...s, settings }), () => cloud.saveSettings(settings), "Settings saved"),
  /** Puts a backup, or an empty shop, in place of everything. */
  replace: (next: Inventory, done: string) => change(() => next, () => cloud.replace(next), done),
  addStaff: (email: string, role: Member["role"]) => change((s) => s, () => cloud.addStaff(email, role), "Added to the staff list"),
  removeStaff: (id: string) => change((s) => s, () => cloud.removeStaff(id), "Removed from the staff list"),
};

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
