import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { KelLogo } from "./KelLogo";
import { LogOut, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type NavItem = { label: string; href: string; icon: LucideIcon };

export function AppLayout({ nav, children }: { nav: NavItem[]; children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  const pathOnly = location.split("?")[0];

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden md:flex md:w-64 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        <div className="px-6 py-5 border-b border-sidebar-border">
          <Link href="/" className="block">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-teal flex items-center justify-center">
                <span className="text-white font-bold text-lg">K</span>
              </div>
              <div>
                <div className="font-bold text-white tracking-tight">Kel Health</div>
                <div className="text-[11px] text-sidebar-foreground/60 uppercase tracking-wider">Holistic Care</div>
              </div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {nav.map((item) => {
            const isActive = pathOnly === item.href || (item.href !== "/" && pathOnly.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-primary text-white"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-4 space-y-3">
          <div>
            <div className="text-sm font-medium text-white">{user?.name}</div>
            <div className="text-xs text-sidebar-foreground/60 capitalize">{user?.role}</div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
          >
            <LogOut className="h-4 w-4 mr-2" /> Log out
          </Button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 bg-sidebar text-white px-4 py-3 flex items-center justify-between border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-teal flex items-center justify-center font-bold">K</div>
          <span className="font-semibold">Kel Health</span>
        </div>
        <Button variant="ghost" size="sm" onClick={logout} className="text-white">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>

      <main className="flex-1 overflow-x-hidden pt-16 md:pt-0">
        <div className="md:hidden border-b bg-card overflow-x-auto flex gap-1 px-3 py-2">
          {nav.map((item) => {
            const isActive = pathOnly === item.href || (item.href !== "/" && pathOnly.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium",
                  isActive ? "bg-primary text-white" : "text-foreground/70",
                )}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
        {children}
        <div className="hidden">{base}</div>
      </main>
    </div>
  );
}
