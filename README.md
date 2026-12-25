<div align="center">

# 📦 NexusStock

**Know what's on the shelf before the shelf is empty.**

![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![TanStack Start](https://img.shields.io/badge/TanStack-Start-FF4154)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Status](https://img.shields.io/badge/status-ready%20to%20use-brightgreen)

<img src="docs/screenshots/dashboard.png" alt="The dashboard, with stock counts, sales and what needs restocking" width="820">

</div>

An inventory dashboard for a shop or warehouse: stock levels, suppliers, transactions and reports in one clean, indigo interface.

## 🚦 Stock at a glance

| Status | What it means |
|---|---|
| 🟢 **In stock** | Plenty left |
| 🟡 **Low stock** | At or below the reorder level, time to restock |
| 🔴 **Out of stock** | Gone |

## 🧭 The pages

```mermaid
flowchart TD
    D[📊 Dashboard] --> I[📦 Inventory]
    D --> T[🧾 Transactions]
    D --> S[🚚 Suppliers]
    D --> R[📈 Reports]
    D --> G[⚙️ Settings]
    D --> A[🕘 Activity Logs]
```

- **Dashboard:** sales, stock movement and what needs restocking
- **Inventory:** add, edit, search, sell and restock products, with a photo, wholesale price, last price and selling price
- **Transactions:** sales, restocks, returns and corrections, with receipts to print and a file for Excel
- **Suppliers:** who you buy from, and how to reach them
- **Reports:** sales against restocks, best sellers and the value of your stock
- **Settings:** shop details, currency, staff and backups
- **Activity Logs:** who added, changed, deleted or cancelled what

<table>
  <tr>
    <td width="73%"><img src="docs/screenshots/inventory.png" alt="The product list, with prices, stock and status"></td>
    <td width="27%"><img src="docs/screenshots/phone.png" alt="The same list on a phone"></td>
  </tr>
</table>

<img src="docs/screenshots/reports.png" alt="Reports: sales against restocks, category mix and totals">

*The pictures show the app's built-in sample data.*

## 🚀 Run it

```bash
bun install
bun run dev
```

The app opens with sample data. Press **Start my own shop** when you're ready to use it for real.

## 💾 Where your data lives

| | In this browser | Shared, in Supabase |
|---|---|---|
| Set up | Nothing to do | About 10 minutes, below |
| Devices | One | Any number, and screens update by themselves |
| Sign-in | None | Yes, with a staff list |
| Works offline | Yes, while the page is open | No |
| If the browser is cleared | The shop is gone, unless you have a backup | Nothing is lost |

In both, **Settings → Download backup** saves the whole shop as a file. Do it often if your shop lives in the browser.

## 👥 Share one shop

1. Create a project at [supabase.com](https://supabase.com).
2. In its **SQL Editor**, run all of [`supabase-schema.sql`](supabase-schema.sql). It keeps any products the project already has.
3. Under **Authentication → Users → Add user**, create your own account. Then run the last line of the same file with your email in it, which makes you the owner.
4. Under **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**.
5. Copy `.env.example` to `.env` and fill in the project's URL and **publishable** key. Never use the secret key here: everything in this file ends up in the web page.
6. Start the app again and sign in.

To add someone, create their account as in step 3, then add their email under **Settings → Staff**. Staff can do everything except change the settings, change the staff list, and restore or erase the shop.

Already have a shop in a browser? Download its backup first, then restore it in the shared one. That replaces what the shared shop has.

**How it's protected:** the key in the web page opens nothing by itself. The database checks the staff list on every request, and every change goes through a function that applies the shop's rules, so two people can't both sell the last item. Photos are the exception: anyone who has a photo's address can see it.

The app reads the whole shop each time something changes. That is fine for thousands of transactions, but it will slow down with tens of thousands.

## 🌐 Put it online

```bash
bun run build
```

This makes plain files in `dist/client` that any static host can serve. For Firebase Hosting, `firebase.json` is ready: run `firebase use --add` once to choose your project, then `firebase deploy --only hosting`.

## 🧪 Tests

```bash
bun test
bun run typecheck
bun run build && bun tests/browser.ts
```

- `src/lib/inventory.test.ts`: the shop's rules
- `tests/database.test.ts`: the same rules and all access rules in `supabase-schema.sql`, in a real Postgres
- `tests/browser.ts`: the built app in Chrome. Set `BROWSER=msedge` to use Edge. On GitHub it also runs two people sharing one shop on a real Supabase.
