<div align="center">

# 📦 NexusStock

**Know what's on the shelf before the shelf is empty.**

![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![TanStack Start](https://img.shields.io/badge/TanStack-Start-FF4154)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Status](https://img.shields.io/badge/status-UI%20prototype-orange)

</div>

An inventory dashboard for a shop or warehouse: stock levels, suppliers, transactions and reports in one clean, indigo interface.

## 🚦 Stock at a glance

| Status | What it means |
|---|---|
| 🟢 **In stock** | Plenty left |
| 🟡 **Low stock** | Below the reorder level, time to restock |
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

- **Dashboard:** key numbers, stock movement and what needs action
- **Inventory:** search products and filter by category
- **Transactions:** sales and restocks
- **Suppliers:** who you buy from
- **Reports:** weekly sales against restocks, and the category mix

## 🚀 Run it

```bash
bun install
bun run dev
```

## 🚧 Status: a working design

Everything you see comes from sample data in `src/lib/mock-data.ts`. Buttons like **Export** and **Save** show a message but don't store anything yet. The next step is connecting a real database.
