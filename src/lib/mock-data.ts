export type StockStatus = "in-stock" | "low-stock" | "out-of-stock";

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  supplier: string;
  stock: number;
  threshold: number;
  price: number;
  status: StockStatus;
}

export const products: Product[] = [
  { id: "p1", name: "NVIDIA GeForce RTX 4090", sku: "NV-4090-FE", category: "Electronics", supplier: "Global Tech", stock: 12, threshold: 5, price: 1599, status: "in-stock" },
  { id: "p2", name: 'MacBook Pro 16" M3 Max', sku: "APL-MBP-16-M3", category: "Computers", supplier: "Apple Distribution", stock: 3, threshold: 5, price: 3499, status: "low-stock" },
  { id: "p3", name: "Logitech MX Master 3S", sku: "LOG-MX-3S-GR", category: "Peripherals", supplier: "Logitech Co.", stock: 45, threshold: 10, price: 99, status: "in-stock" },
  { id: "p4", name: "Keychron Q1 Mechanical", sku: "KCH-Q1-V2", category: "Peripherals", supplier: "Keychron Ltd", stock: 0, threshold: 5, price: 199, status: "out-of-stock" },
  { id: "p5", name: "Sony WH-1000XM5", sku: "SNY-WH1000-XM5", category: "Audio", supplier: "Sony Trade", stock: 28, threshold: 10, price: 399, status: "in-stock" },
  { id: "p6", name: "Samsung 49\" Odyssey G9", sku: "SAM-G9-49", category: "Displays", supplier: "Samsung Distribution", stock: 4, threshold: 5, price: 1299, status: "low-stock" },
  { id: "p7", name: "Apple Studio Display", sku: "APL-STD-27", category: "Displays", supplier: "Apple Distribution", stock: 18, threshold: 8, price: 1599, status: "in-stock" },
  { id: "p8", name: "Herman Miller Aeron", sku: "HM-AERON-B", category: "Furniture", supplier: "Herman Miller", stock: 7, threshold: 3, price: 1795, status: "in-stock" },
  { id: "p9", name: "iPad Pro 13\" M4", sku: "APL-IPD-13-M4", category: "Tablets", supplier: "Apple Distribution", stock: 0, threshold: 5, price: 1299, status: "out-of-stock" },
  { id: "p10", name: "Bose QuietComfort Ultra", sku: "BOSE-QC-ULT", category: "Audio", supplier: "Bose Corp", stock: 22, threshold: 10, price: 429, status: "in-stock" },
];

export const stats = {
  totalProducts: 1284,
  lowStock: 14,
  outOfStock: 6,
  monthlyVolume: 48200,
  warehouseUtilization: 92,
};

export const salesData = [
  { name: "Mon", sales: 4200, restocks: 1800 },
  { name: "Tue", sales: 5100, restocks: 2200 },
  { name: "Wed", sales: 4800, restocks: 1500 },
  { name: "Thu", sales: 6300, restocks: 2900 },
  { name: "Fri", sales: 7400, restocks: 2100 },
  { name: "Sat", sales: 5900, restocks: 1200 },
  { name: "Sun", sales: 4500, restocks: 900 },
];

export const recentActivity = [
  { id: 1, type: "warning", title: "Low Stock: Wireless Earbuds", description: "Only 2 units remaining in Main Warehouse A.", time: "2 min ago" },
  { id: 2, type: "info", title: "Supplier Shipment Arriving", description: "Order #ORD-8821 from Global Tech expected today.", time: "1 hr ago" },
  { id: 3, type: "neutral", title: "Inventory Audit Scheduled", description: "Monthly cycle count begins in 2 days.", time: "3 hr ago" },
  { id: 4, type: "info", title: "Stock In: NVIDIA RTX 4090", description: "Received 25 units from Global Tech.", time: "5 hr ago" },
];

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  products: number;
  totalOrders: number;
  status: "active" | "inactive";
}

export const suppliers: Supplier[] = [
  { id: "s1", name: "Global Tech", contact: "James Walker", email: "j.walker@globaltech.io", phone: "+1 (415) 555-0142", products: 84, totalOrders: 122, status: "active" },
  { id: "s2", name: "Apple Distribution", contact: "Sarah Chen", email: "schen@appledist.com", phone: "+1 (408) 555-0199", products: 32, totalOrders: 217, status: "active" },
  { id: "s3", name: "Logitech Co.", contact: "Marc Dubois", email: "marc.d@logitech.com", phone: "+41 21 555 0100", products: 19, totalOrders: 88, status: "active" },
  { id: "s4", name: "Keychron Ltd", contact: "Wei Zhang", email: "wei@keychron.com", phone: "+852 5555 0177", products: 11, totalOrders: 34, status: "active" },
  { id: "s5", name: "Sony Trade", contact: "Akira Tanaka", email: "tanaka@sony.co.jp", phone: "+81 3 5555 0188", products: 27, totalOrders: 156, status: "active" },
  { id: "s6", name: "Herman Miller", contact: "Linda Park", email: "lpark@hermanmiller.com", phone: "+1 (616) 555-0143", products: 8, totalOrders: 41, status: "inactive" },
];

export interface Transaction {
  id: string;
  date: string;
  type: "sale" | "restock" | "return";
  product: string;
  quantity: number;
  amount: number;
  customer?: string;
  status: "completed" | "pending" | "refunded";
}

export const transactions: Transaction[] = [
  { id: "TXN-2841", date: "2026-05-18", type: "sale", product: "NVIDIA GeForce RTX 4090", quantity: 2, amount: 3198, customer: "Pixel Studios LLC", status: "completed" },
  { id: "TXN-2840", date: "2026-05-18", type: "restock", product: "Sony WH-1000XM5", quantity: 25, amount: 9975, status: "completed" },
  { id: "TXN-2839", date: "2026-05-17", type: "sale", product: "MacBook Pro 16\" M3 Max", quantity: 1, amount: 3499, customer: "Vera Holdings", status: "completed" },
  { id: "TXN-2838", date: "2026-05-17", type: "sale", product: "Logitech MX Master 3S", quantity: 6, amount: 594, customer: "Acme Co.", status: "pending" },
  { id: "TXN-2837", date: "2026-05-16", type: "return", product: "Keychron Q1 Mechanical", quantity: 1, amount: 199, customer: "John Marsh", status: "refunded" },
  { id: "TXN-2836", date: "2026-05-16", type: "sale", product: "Bose QuietComfort Ultra", quantity: 4, amount: 1716, customer: "Sound Labs", status: "completed" },
  { id: "TXN-2835", date: "2026-05-15", type: "restock", product: "iPad Pro 13\" M4", quantity: 20, amount: 25980, status: "completed" },
  { id: "TXN-2834", date: "2026-05-15", type: "sale", product: "Apple Studio Display", quantity: 1, amount: 1599, customer: "Inkwell Design", status: "completed" },
];

export const categoryBreakdown = [
  { name: "Electronics", value: 312 },
  { name: "Computers", value: 184 },
  { name: "Peripherals", value: 271 },
  { name: "Audio", value: 156 },
  { name: "Displays", value: 142 },
  { name: "Other", value: 219 },
];
