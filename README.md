<div align="center">

# 📦 NexusStock

**Know what's on the shelf before the shelf is empty.**

![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![TanStack Start](https://img.shields.io/badge/TanStack-Start-FF4154)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Status](https://img.shields.io/badge/status-ready%20to%20use-brightgreen)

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
```

- **Dashboard:** sales, stock movement and what needs restocking
- **Inventory:** add, edit, search, sell and restock products
- **Transactions:** sales, restocks, returns and corrections, with receipts to print and a file for Excel
- **Suppliers:** who you buy from, and how to reach them
- **Reports:** sales against restocks, best sellers and the value of your stock
- **Settings:** shop details, currency and backups

## 🚀 Run it

```bash
bun install
bun run dev
```

The app opens with sample data. Press **Start my own shop** when you're ready to use it for real.

## 💾 Where your data lives

Everything is saved in your browser, on that one device. There's no account and no server, so nothing leaves your computer. It also means:

- Clearing the browser's data erases the shop. Go to **Settings → Download backup** often.
- To move to another computer, download a backup on the old one and open it on the new one with **Restore backup**.
- Two people on two devices each have their own separate shop. Sharing one would need a server with sign-in.

## 🧪 Tests

```bash
bun test
bun run typecheck
```

The shop's rules live in `src/lib/inventory.ts`, away from the screens, so they're easy to test and change.
