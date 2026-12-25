import type { StockStatus } from "@/lib/inventory";

const styles: Record<StockStatus, string> = {
  "in-stock": "bg-success/10 text-success",
  "low-stock": "bg-warning/15 text-warning-foreground/90 dark:text-warning",
  "out-of-stock": "bg-destructive/10 text-destructive",
};

const labels: Record<StockStatus, string> = {
  "in-stock": "In Stock",
  "low-stock": "Low Stock",
  "out-of-stock": "Out of Stock",
};

export function StatusBadge({ status }: { status: StockStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {labels[status]}
    </span>
  );
}
