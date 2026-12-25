import { Link, useNavigate, useRouterState, Outlet } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Package,
  Receipt,
  Users,
  BarChart3,
  Settings,
  Search,
  Bell,
  Plus,
  Moon,
  Sun,
  History,
  LogOut,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Confirm, type Question } from "@/components/Fields";
import { emptyInventory, stockStatus } from "@/lib/inventory";
import { SignIn } from "@/components/SignIn";
import { connect, refresh, shop, signOut, useAccount, useInventory } from "@/lib/store";
import { isShared } from "@/lib/supabase";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/transactions", label: "Transactions", icon: Receipt },
  { to: "/suppliers", label: "Suppliers", icon: Users },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
  // Last, because phones only have room for the ones before it. Settings links to it too
  { to: "/activity-logs", label: "Activity Logs", icon: History },
];

function useActive(path: string, exact?: boolean) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return exact ? pathname === path : pathname === path || pathname.startsWith(path + "/");
}

function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const dark = stored === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);
  const toggle = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };
  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className="size-9 grid place-items-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

function NavItem({ item }: { item: (typeof nav)[number] }) {
  const active = useActive(item.to, item.exact);
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all ${
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
      }`}
    >
      <Icon className="size-4" />
      {item.label}
    </Link>
  );
}

export function AppShell() {
  const account = useAccount();
  useEffect(connect, []);
  return account.status === "ready" ? <Shell /> : <SignIn account={account} />;
}

function Shell() {
  const account = useAccount();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = nav.find((n) => (n.exact ? pathname === n.to : pathname.startsWith(n.to)));
  const title = current?.label ?? "Dashboard";
  const navigate = useNavigate();
  const { products, settings, sample } = useInventory();
  const needsStock = products.filter((p) => stockStatus(p) !== "in-stock").length;
  const [question, setQuestion] = useState<Question | null>(null);

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 flex-col border-r border-border bg-sidebar sticky top-0 h-screen">
        <div className="p-6 flex items-center gap-3">
          <div className="size-9 bg-gradient-to-br from-primary to-primary-glow rounded-xl shadow-glow grid place-items-center">
            <Package className="size-5 text-primary-foreground" />
          </div>
          <div>
            <p className="font-bold text-lg tracking-tight leading-none">NexusStock</p>
            <p className="text-[11px] text-muted-foreground mt-1">Inventory Cloud</p>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-4">
          {nav.map((item) => (
            <NavItem key={item.to} item={item} />
          ))}
        </nav>

        <div className="p-4 border-t border-border">
          <Link to="/settings" className="flex items-center gap-3 p-2 rounded-xl hover:bg-secondary transition-colors">
            <div className="size-10 rounded-full bg-gradient-to-br from-primary to-primary-glow grid place-items-center text-primary-foreground font-semibold text-sm">
              {settings.company.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-semibold truncate">{settings.company}</p>
              <p className="text-xs text-muted-foreground truncate">{isShared ? account.email : "Saved in this browser"}</p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="h-16 border-b border-border bg-card/70 backdrop-blur-md sticky top-0 z-20 px-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="lg:hidden size-9 bg-gradient-to-br from-primary to-primary-glow rounded-lg grid place-items-center">
              <Package className="size-4 text-primary-foreground" />
            </div>
            <h1 className="text-base md:text-lg font-semibold">{title}</h1>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            <form
              className="relative hidden sm:block"
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
                e.currentTarget.reset();
                navigate({ to: "/inventory", search: { q } });
              }}
            >
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                name="q"
                type="search"
                aria-label="Search inventory"
                placeholder="Search inventory..."
                className="w-48 md:w-64 pl-9 pr-4 py-2 bg-secondary border-none rounded-full text-sm focus:ring-2 focus:ring-ring/30 outline-none transition-all"
              />
            </form>
            <Link
              to="/inventory"
              search={{ status: "attention" }}
              aria-label={`${needsStock} products need restocking`}
              className="size-9 grid place-items-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors relative"
            >
              <Bell className="size-4" />
              {needsStock > 0 && <span className="absolute top-1.5 right-1.5 size-2 bg-destructive rounded-full ring-2 ring-card" />}
            </Link>
            <ThemeToggle />
            {isShared && (
              <button
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
                className="size-9 grid place-items-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <LogOut className="size-4" />
              </button>
            )}
            <Button size="sm" className="hidden md:inline-flex shadow-glow" asChild>
              <Link to="/inventory" search={{ add: true }}>
                <Plus className="size-4" /> New Product
              </Link>
            </Button>
          </div>
        </header>

        <div className="p-4 md:p-6 flex-1">
          {account.problem && (
            <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/40 bg-warning/10 px-5 py-3 text-sm">
              <p>This list may be out of date. {account.problem}</p>
              <Button size="sm" variant="outline" onClick={refresh}>Refresh</Button>
            </div>
          )}
          {sample && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-5 py-3 text-sm">
              <p>You're looking at sample data. Try anything you like.</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setQuestion({
                    title: "Start with an empty shop?",
                    description: "This removes the sample products, suppliers and transactions, and any changes you made to them.",
                    action: "Start empty",
                    run: () => shop.replace(emptyInventory(), "Your shop is ready. Add your first product."),
                  })
                }
              >
                Start my own shop
              </Button>
            </div>
          )}
          <Outlet />
          <Confirm question={question} onClose={() => setQuestion(null)} />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border flex items-center justify-around px-2 z-30">
        {nav.slice(0, 2).map((item) => (
          <MobileNavLink key={item.to} item={item} />
        ))}
        <Link
          to="/inventory"
          search={{ add: true }}
          aria-label="Add product"
          className="size-12 bg-gradient-to-br from-primary to-primary-glow rounded-full grid place-items-center shadow-glow -mt-8 text-primary-foreground"
        >
          <Plus className="size-5" />
        </Link>
        {nav.slice(2, 6).map((item) => (
          <MobileNavLink key={item.to} item={item} />
        ))}
      </nav>
    </div>
  );
}

function MobileNavLink({ item }: { item: (typeof nav)[number] }) {
  const active = useActive(item.to, item.exact);
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      className={`flex flex-col items-center gap-1 px-1.5 py-1 ${
        active ? "text-primary" : "text-muted-foreground"
      }`}
    >
      <Icon className="size-5" />
      <span className="text-[10px] font-semibold">{item.label}</span>
    </Link>
  );
}
