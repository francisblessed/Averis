import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { LogOut, Menu, X, Search, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type ReactNode, useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";

export type NavItem = { label: string; href: string; icon: LucideIcon };

function GlobalSearch() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ patients: any[]; sessions: any[] }>({ patients: [], sessions: [] });
  const [allPatients, setAllPatients] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user?.role === "admin" || user?.role === "provider") {
      api("/patients").then(setAllPatients).catch(() => {});
    }
  }, [user?.role]);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q) { setResults({ patients: [], sessions: [] }); return; }
    const matched = allPatients.filter((p: any) =>
      p.name?.toLowerCase().includes(q) ||
      p.culturalIdentity?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q),
    ).slice(0, 5);
    setResults({ patients: matched, sessions: [] });
  }, [query, allPatients]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const hasResults = results.patients.length > 0;
  const showDropdown = open && query.trim().length > 0;

  if (user?.role === "patient") return null;

  return (
    <div ref={containerRef} className="relative w-full max-w-xs">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Search patients…"
          aria-label="Search patients"
          aria-expanded={showDropdown}
          aria-haspopup="listbox"
          role="combobox"
          aria-autocomplete="list"
          className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--teal))] transition-all"
        />
      </div>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Search results"
          className="absolute top-full left-0 right-0 mt-1 z-50 rounded-md border bg-white shadow-lg overflow-hidden"
        >
          {!hasResults ? (
            <div className="px-3 py-3 text-sm text-muted-foreground">No results for "{query}"</div>
          ) : (
            <>
              <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold border-b">
                Patients
              </div>
              {results.patients.map((p: any) => (
                <button
                  key={p.id}
                  role="option"
                  aria-selected="false"
                  className="w-full text-left px-3 py-2.5 hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none flex items-center gap-2 transition-colors"
                  onClick={() => {
                    setOpen(false);
                    setQuery("");
                    navigate(`/patients/${p.id}`);
                  }}
                >
                  <div className="h-6 w-6 rounded-full bg-[hsl(var(--teal))]/10 text-[hsl(var(--teal))] flex items-center justify-center text-[10px] font-bold shrink-0">
                    {p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-navy truncate">{p.name}</div>
                    {p.culturalIdentity && (
                      <div className="text-xs text-muted-foreground truncate">{p.culturalIdentity}</div>
                    )}
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function AppLayout({ nav, children }: { nav: NavItem[]; children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingProviderCount, setPendingProviderCount] = useState(0);
  const pathOnly = location.split("?")[0];

  useEffect(() => { setMobileOpen(false); }, [location]);

  useEffect(() => {
    if (user?.role === "admin") {
      api("/marketplace/admin/queue")
        .then((data: any) => setPendingProviderCount(Array.isArray(data) ? data.length : 0))
        .catch(() => {});
    }
  }, [user?.role]);

  const isActive = (href: string) =>
    pathOnly === href || (href !== "/" && pathOnly.startsWith(href));

  const SidebarContent = () => (
    <>
      <div className="px-5 py-5 border-b border-sidebar-border">
        <Link href="/" className="block" aria-label="Kel Health home">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[hsl(var(--teal))] flex items-center justify-center" aria-hidden="true">
              <span className="text-white font-bold text-lg">K</span>
            </div>
            <div>
              <div className="font-bold text-white tracking-tight">Kel Health</div>
              <div className="text-[11px] text-sidebar-foreground/60 uppercase tracking-wider">Holistic Care</div>
            </div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Main navigation">
        {nav.map((item) => {
          const badge = item.href === "/marketplace-admin" && pendingProviderCount > 0
            ? pendingProviderCount
            : null;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
                isActive(item.href)
                  ? "bg-sidebar-primary text-white"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white",
              )}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              {badge !== null && (
                <span className="ml-auto min-w-[1.25rem] h-5 rounded-full bg-[hsl(var(--coral))] text-white text-[11px] font-bold flex items-center justify-center px-1">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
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
          aria-label="Log out"
          className="w-full justify-start text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white"
        >
          <LogOut className="h-4 w-4 mr-2" aria-hidden="true" /> Log out
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden md:flex md:w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border" aria-label="Sidebar">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-transform duration-200 md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Mobile sidebar"
        aria-hidden={!mobileOpen}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[hsl(var(--teal))] flex items-center justify-center" aria-hidden="true">
              <span className="text-white font-bold">K</span>
            </div>
            <span className="font-bold text-white">Kel Health</span>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="text-sidebar-foreground/70 hover:text-white p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Mobile navigation">
          {nav.map((item) => {
            const badge = item.href === "/marketplace-admin" && pendingProviderCount > 0
              ? pendingProviderCount
              : null;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
                  isActive(item.href)
                    ? "bg-sidebar-primary text-white"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white",
                )}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                {badge !== null && (
                  <span className="ml-auto min-w-[1.25rem] h-5 rounded-full bg-[hsl(var(--coral))] text-white text-[11px] font-bold flex items-center justify-center px-1">
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-4 space-y-3">
          <div className="text-sm font-medium text-white truncate">{user?.name}</div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            aria-label="Log out"
            className="w-full justify-start text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white"
          >
            <LogOut className="h-4 w-4 mr-2" aria-hidden="true" /> Log out
          </Button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile topbar */}
        <header className="md:hidden fixed top-0 inset-x-0 z-30 bg-sidebar text-white px-4 py-3 flex items-center justify-between border-b border-sidebar-border" role="banner">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1 rounded text-sidebar-foreground/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2" aria-label="Kel Health">
            <div className="h-7 w-7 rounded-md bg-[hsl(var(--teal))] flex items-center justify-center font-bold text-sm" aria-hidden="true">K</div>
            <span className="font-semibold text-sm">Kel Health</span>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} aria-label="Log out" className="text-sidebar-foreground/80 hover:text-white p-1">
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </Button>
        </header>

        {/* Desktop top bar with search (admin/provider only) */}
        {user?.role !== "patient" && (
          <div className="hidden md:flex items-center gap-3 px-6 py-2.5 border-b bg-background/95 backdrop-blur-sm sticky top-0 z-20">
            <GlobalSearch />
          </div>
        )}

        <main className="flex-1 overflow-x-hidden pt-[52px] md:pt-0" id="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
