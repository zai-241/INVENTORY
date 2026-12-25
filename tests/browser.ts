// Uses the built app the way people do, in a real browser.
//   bun run build && bun tests/browser.ts            the shop in this browser
//   (with a Supabase set up, see test.yml)  shared   one shop, two people
// BROWSER picks an installed browser: chrome (default) or msedge. SHOTS=folder saves pictures.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { chromium, type BrowserContext, type Page } from "playwright-core";
import { emptyInventory } from "../src/lib/inventory";
import { sampleInventory } from "../src/lib/sample-data";

const shared = process.argv[2] === "shared";
const root = new URL("../dist/client/", import.meta.url);
const server = Bun.serve({
  port: 0,
  async fetch(request) {
    const file = Bun.file(new URL(`.${new URL(request.url).pathname}`, root));
    return new Response((await file.exists()) ? file : Bun.file(new URL("index.html", root))); // As firebase.json does
  },
});
const home = `http://localhost:${server.port}`;
const photo = { name: "soap.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") };
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
const problems: string[] = [];

async function open(context: BrowserContext) {
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto(home);
  return page;
}
const go = (page: Page, name: string) => page.locator("aside").getByRole("link", { name }).click();
const row = (page: Page, name: string) => page.getByRole("row", { name: new RegExp(name) });
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
};
const step = (name: string) => console.log("✓", name);

async function addProduct(page: Page) {
  await page.getByRole("link", { name: "New Product" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Photo").setInputFiles(photo);
  await form.getByLabel("Name").fill("Bar soap");
  await form.getByLabel("SKU").fill("soap-1");
  await form.getByLabel("Category").fill("Bath");
  await form.getByLabel("Selling price").fill("25.50");
  await form.getByLabel("Wholesale price").fill("20");
  await form.getByLabel("Last price").fill("23");
  await form.getByLabel("Stock now").fill("10");
  await shot(page, "product-form");
  await form.getByRole("button", { name: "Save" }).click();
  await form.waitFor({ state: "hidden" });
  const picture = row(page, "Bar soap").locator("img");
  await picture.waitFor();
  await page.waitForFunction((img) => (img as HTMLImageElement).naturalWidth > 0, await picture.elementHandle());
  assert.match(await row(page, "Bar soap").innerText(), /23\.00[\s\S]*10[\s\S]*25\.50/);
}

async function sell(page: Page, quantity: number) {
  await page.getByRole("button", { name: "Actions for Bar soap" }).click();
  await page.getByRole("menuitem", { name: "Sell" }).click();
  await page.getByLabel("Quantity").fill(String(quantity));
  await page.getByRole("button", { name: "Record" }).click();
}
const stockIs = (page: Page, n: number) => row(page, "Bar soap").getByRole("cell", { name: String(n), exact: true }).waitFor();

async function inThisBrowser() {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await open(context);
  for (const width of [390, 768, 1024, 1360, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${home}/inventory`);
    const menu = await page.getByRole("button", { name: 'Actions for MacBook Pro 16" M3 Max' }).boundingBox();
    assert.ok(menu && menu.x + menu.width <= width - 16, `the product menu is cut off at ${width}px`);
    const hidden = await page.locator("table").evaluate((t) => t.scrollWidth - t.parentElement!.clientWidth);
    if (width >= 1024) assert.ok(hidden <= 0, `${hidden}px of the product list is hidden at ${width}px`);
  }
  await page.setViewportSize({ width: 1400, height: 900 });
  step("the product list fits on phones, tablets and laptops");
  await page.getByRole("button", { name: "Start my own shop" }).click();
  await page.getByRole("button", { name: "Start empty" }).click();
  await page.getByText("Your shop is ready").waitFor();
  await addProduct(page);
  step("a product with a photo and all its prices");
  await sell(page, 2);
  await stockIs(page, 8);
  await sell(page, 9);
  await page.getByText("Only 8 of Bar soap in stock.").waitFor();
  await page.getByRole("button", { name: "Cancel" }).click();
  step("selling, but never more than there is");
  await go(page, "Activity Logs");
  await page.getByRole("cell", { name: "Starting stock: 10" }).waitFor();
  await page.reload();
  await page.getByRole("cell", { name: "Starting stock: 10" }).waitFor();
  await go(page, "Inventory");
  await stockIs(page, 8);
  await row(page, "Bar soap").locator("img").waitFor();
  step("activity log, and everything is still there after a reload");
  await page.getByRole("button", { name: "Actions for Bar soap" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Remove photo" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await row(page, "Bar soap").locator("img").waitFor({ state: "detached" });
  await go(page, "Settings");
  assert.equal(await page.getByRole("heading", { name: "Staff" }).count(), 0);
  await page.getByLabel("Shop name").fill("Aling Nena");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.locator("aside").getByText("Aling Nena").waitFor();
  step("removing a photo, and settings");
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["", "inventory", "transactions", "suppliers", "reports", "settings", "activity-logs"]) {
      await page.goto(`${home}/${path}`);
      await page.getByRole("heading", { level: 1 }).waitFor();
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(extra <= 0, `/${path} is ${extra}px too wide at ${width}px`);
      if (path === "inventory" && width > 320) {
        const menu = await page.getByRole("button", { name: "Actions for Bar soap" }).boundingBox();
        assert.ok(menu && menu.x + menu.width <= width, `the Sell menu is off the screen at ${width}px`);
      }
      if (width === 390) await shot(page, `phone-${path || "home"}`);
    }
  }
  step("every page fits on phones");
}

async function sharedShop() {
  const { API_URL, PUBLIC_KEY, ADMIN_KEY } = process.env as Record<string, string>;
  const admin = createClient(API_URL, ADMIN_KEY, { auth: { persistSession: false } });
  const password = crypto.randomUUID(); // Only for this throwaway database
  const people = { owner: "owner@example.com", staff: "staff@example.com" };
  for (const email of Object.values(people)) assert.ifError((await admin.auth.admin.createUser({ email, password, email_confirm: true })).error);
  // The line at the bottom of supabase-schema.sql, with the owner's email filled in
  const line = (await Bun.file(new URL("../supabase-schema.sql", import.meta.url)).text()).match(/^-- (insert into public\.staff .*)$/m)![1];
  const psql = Bun.spawnSync(["psql", process.env.DB_URL!, "-v", "ON_ERROR_STOP=1", "-c", line.replace("you@example.com", people.owner)]);
  assert.equal(psql.exitCode, 0, psql.stderr.toString());

  const signIn = async (email: string) => {
    const page = await open(await browser.newContext({ viewport: { width: 1400, height: 900 } }));
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("wrong");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByText("That email and password don't match.").waitFor();
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    return page;
  };
  const owner = await signIn(people.owner);
  await owner.getByRole("heading", { name: "Dashboard" }).waitFor();
  await addProduct(owner);
  step("the owner signs in and adds a product, with its photo in Supabase");

  const staff = await signIn(people.staff);
  await staff.getByText("You're not on the staff list").waitFor();
  await go(owner, "Settings");
  await owner.getByLabel("Email of their account").fill(people.staff);
  await owner.getByRole("button", { name: "Add", exact: true }).click();
  await owner.getByText("Added to the staff list").waitFor();
  await staff.getByRole("button", { name: "Check again" }).click();
  await go(staff, "Inventory");
  await stockIs(staff, 10);
  step("a stranger sees nothing until the owner adds them");

  await go(owner, "Inventory");
  await stockIs(owner, 10);
  await sell(staff, 2);
  await stockIs(staff, 8);
  await stockIs(owner, 8);
  step("a sale by one person shows up on the other's screen by itself");

  await go(owner, "Transactions");
  await owner.getByText(`by ${people.staff}`).waitFor();
  await go(staff, "Settings");
  assert.ok(await staff.getByLabel("Shop name").isDisabled());
  assert.equal(await staff.getByRole("button", { name: /Erase|Restore|^Add$|Remove/ }).count(), 0);
  step("records show who did it, and staff can't change the settings");

  // What someone could try with only the key that is in the web page
  const visitor = createClient(API_URL, PUBLIC_KEY, { auth: { persistSession: false } });
  for (const table of ["products", "staff", "transactions", "activity_logs"]) assert.equal((await visitor.from(table).select("*")).error?.code, "42501", table);
  assert.ok((await visitor.from("products").delete().neq("name", "")).error);
  assert.ok((await visitor.rpc("import_shop", { p: emptyInventory() })).error);
  assert.ok((await visitor.storage.from("product-images").upload("x.jpg", new Blob(["x"], { type: "image/jpeg" }))).error);
  step("the public key alone opens nothing");

  await go(staff, "Inventory");
  await staff.context().setOffline(true);
  await sell(staff, 1);
  await staff.getByText("No reply from the shop's database.").first().waitFor({ timeout: 30_000 });
  await staff.context().setOffline(false);
  await staff.getByRole("button", { name: "Record" }).click();
  await stockIs(staff, 7);
  step("losing the internet says so, and trying again sells once");

  await go(owner, "Settings");
  await owner.locator("input[type=file]").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(sampleInventory())) });
  await owner.getByRole("alertdialog").getByRole("button", { name: "Restore backup" }).click();
  await owner.getByText("Backup restored").waitFor();
  await staff.getByRole("row", { name: /Sony WH-1000XM5/ }).waitFor();
  await go(owner, "Activity Logs");
  await owner.getByRole("cell", { name: "10 products, 15 transactions" }).waitFor();
  step("a shop kept in a browser moves in");

  await go(owner, "Settings");
  await owner.getByRole("button", { name: `Remove ${people.staff}` }).click();
  await owner.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await owner.getByText("Removed from the staff list").waitFor();
  await staff.reload();
  await staff.getByText("You're not on the staff list").waitFor();
  await owner.getByRole("button", { name: "Sign out" }).click();
  await owner.getByRole("heading", { name: "Sign in to your shop" }).waitFor();
  step("removed staff lose access, and signing out works");
}

try {
  await (shared ? sharedShop() : inThisBrowser());
  assert.deepEqual(problems, [], "errors in the page");
  console.log("All good.");
} catch (error) {
  for (const [i, page] of browser.contexts().flatMap((c) => c.pages()).entries())
    console.error(`--- screen ${i + 1} (${page.url()})\n${(await page.locator("body").innerText().catch(() => "")).slice(0, 1500)}`);
  if (problems.length) console.error("Errors in the page:", problems);
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.stop(true);
}
