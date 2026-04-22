import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type ReactNode, useState, useEffect } from "react";

export type NavItem = { label: string; href: string; icon: LucideIcon };

export function AppLayout({ nav, children }: { nav: NavItem[]; children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathOnly = location.split("?")[0];

  useEffect(() => { setMobileOpen(false); }, [location]);

  const isActive = (href: string) =>
    pathOnly === href || (href !== "/" && pathOnly.startsWith(href));

  const SidebarContent = () => (
    <>
      <div className="px-5 py-5 border-b border-sidebar-border">
        <Link href="/" className="block">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[hsl(var(--teal))] flex items-center justify-center">
              <span className="text-white font-bold text-lg">K</span>
            </div>
            <div>
              <div className="font-bold text-white tracking-tight">Kel Health</div>
              <div className="text-[11px] text-sidebar-foreground/60 uppercase tracking-wider">Holistic Care</div>
            </div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
              isActive(item.href)
                ? "bg-sidebar-primary text-white"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white",
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-4 space-y-3">
        <div className="min-w-0">
          <div className="text-sm font-medium text-white truncate">{user?.name}</div>
          <div className="text-xs text-sidebar-foreground/60 capitalize">{user?.role}</div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={logout}
          className="w-full justify-start text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white"
        >
          <LogOut className="h-4 w-4 mr-2" /> Log out
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-transform duration-200 md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[hsl(var(--teal))] flex items-center justify-center">
              <span className="text-white font-bold">K</span>
            </div>
            <span className="font-bold text-white">Kel Health</span>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="text-sidebar-foreground/70 hover:text-white p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-sidebar-primary text-white"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white",
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4 space-y-3">
          <div className="text-sm font-medium text-white truncate">{user?.name}</div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="w-full justify-start text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white"
          >
            <LogOut className="h-4 w-4 mr-2" /> Log out
          </Button>
        </div>
      </aside>

      {/* Mobile topbar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 bg-sidebar text-white px-4 py-3 flex items-center justify-between border-b border-sidebar-border">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-1 rounded text-sidebar-foreground/80 hover:text-white"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-[hsl(var(--teal))] flex items-center justify-center font-bold text-sm">K</div>
          <span className="font-semibold text-sm">Kel Health</span>
        </div>
        <Button variant="ghost" size="sm" onClick={logout} className="text-sidebar-foreground/80 hover:text-white p-1">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>

      <main className="flex-1 min-w-0 overflow-x-hidden pt-[52px] md:pt-0">
        {children}
      </main>
    </div>
  );
}
