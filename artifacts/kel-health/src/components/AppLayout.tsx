import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  LogOut, Menu, X, Search, LayoutDashboard, Heart, Fingerprint,
  HeartHandshake, MoreHorizontal, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type ReactNode, useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { CrisisSafetyBanner } from "./CrisisSafetyBanner";

export type NavItem = { label: string; href: string; icon: LucideIcon };

// ─── Global Search (admin/provider only) ─────────────────────────────────────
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
          className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--green))] transition-all"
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
                  <div className="h-6 w-6 rounded-full bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] flex items-center justify-center text-[10px] font-bold shrink-0">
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

// ─── Patient bottom nav — 5 key items only ───────────────────────────────────
const PATIENT_BOTTOM_NAV = [
  { label: "Home",       href: "/",               icon: LayoutDashboard },
  { label: "Care Plan",  href: "/care-plan",       icon: Heart           },
  { label: "Tracker",   href: "/health-profile",  icon: Fingerprint     },
  { label: "Care Team",  href: "/my-care-team",    icon: HeartHandshake  },
] as const;

function PatientBottomNav({
  isActive, onMore,
}: {
  isActive: (href: string) => boolean;
  onMore: () => void;
}) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-sidebar border-t border-sidebar-border md:hidden"
      aria-label="Patient navigation"
      role="navigation"
    >
      <div className="flex items-stretch h-16 safe-area-inset-bottom">
        {PATIENT_BOTTOM_NAV.map(({ label, href, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link key={href} href={href} className="flex-1">
              <div
                className={cn(
                  "flex flex-col items-center justify-center h-full gap-0.5 min-h-[44px] transition-colors",
                  active
                    ? "text-[hsl(var(--green))]"
                    : "text-sidebar-foreground/60 hover:text-white",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="text-[10px] font-medium leading-none">{label}</span>
              </div>
            </Link>
          );
        })}
        <button
          onClick={onMore}
          className="flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-sidebar-foreground/60 hover:text-white transition-colors"
          aria-label="More navigation options"
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] font-medium leading-none">More</span>
        </button>
      </div>
    </nav>
  );
}

// ─── Main AppLayout ───────────────────────────────────────────────────────────
export function AppLayout({ nav, children }: { nav: NavItem[]; children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingProviderCount, setPendingProviderCount] = useState(0);
  const pathOnly = location.split("?")[0];
  const isPatient = user?.role === "patient";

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

  // ── Sidebar nav item (supports icon-only collapsed mode at md, full at lg) ──
  const SidebarNavItem = ({ item, collapsed = false }: { item: NavItem; collapsed?: boolean }) => {
    const badge = item.href === "/marketplace-admin" && pendingProviderCount > 0
      ? pendingProviderCount : null;
    const active = isActive(item.href);
    return (
      <Link
        href={item.href}
        title={collapsed ? item.label : undefined}
        style={!collapsed ? { borderLeftColor: active ? "hsl(158 51% 28%)" : "transparent" } : undefined}
        className={cn(
          "flex items-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
          collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5 border-l-2",
          active
            ? "bg-[hsl(var(--green))]/15 text-white"
            : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white",
        )}
        aria-current={active ? "page" : undefined}
      >
        <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {!collapsed && (
          <>
            <span className="flex-1">{item.label}</span>
            {badge !== null && (
              <span className="ml-auto min-w-[1.25rem] h-5 rounded-full bg-[hsl(var(--coral))] text-white text-[11px] font-bold flex items-center justify-center px-1">
                {badge}
              </span>
            )}
          </>
        )}
        {collapsed && badge !== null && (
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[hsl(var(--coral))]" />
        )}
      </Link>
    );
  };

  // ── Collapsed sidebar (tablet: md → lg) ──────────────────────────────────
  const CollapsedSidebar = () => (
    <aside
      className="hidden md:flex lg:hidden w-16 shrink-0 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border"
      aria-label="Collapsed sidebar"
    >
      <div className="px-2 py-4 border-b border-sidebar-border flex justify-center">
        <Link href="/" aria-label="Kel Health home">
          <div className="h-9 w-9 rounded-lg bg-[hsl(var(--green))] flex items-center justify-center" aria-hidden="true">
            <span className="text-white font-bold text-lg">K</span>
          </div>
        </Link>
      </div>
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto" aria-label="Navigation">
        {nav.map((item) => (
          <div key={item.href} className="relative">
            <SidebarNavItem item={item} collapsed />
          </div>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-2 flex justify-center">
        <Button
          variant="ghost"
          size="icon"
          onClick={logout}
          aria-label="Log out"
          className="h-9 w-9 text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </aside>
  );

  // ── Full sidebar (desktop: lg+) ────────────────────────────────────────────
  const FullSidebar = () => (
    <aside
      className="hidden lg:flex w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border"
      aria-label="Sidebar"
    >
      <div className="px-5 py-5 border-b border-sidebar-border">
        <Link href="/" className="block" aria-label="Kel Health home">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[hsl(var(--green))] flex items-center justify-center shrink-0" aria-hidden="true">
              <span className="text-white font-bold text-lg" style={{ fontFamily: "var(--font-serif)" }}>K</span>
            </div>
            <div>
              <div className="text-white text-base leading-tight" style={{ fontFamily: "var(--font-serif)" }}>Kel Health</div>
              <div className="text-[9px] text-sidebar-foreground/40 uppercase tracking-widest mt-0.5">Different Voices. One Standard.</div>
            </div>
          </div>
        </Link>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Main navigation">
        {nav.map((item) => <SidebarNavItem key={item.href} item={item} />)}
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
    </aside>
  );

  // ── Mobile drawer (slide-in, all roles) ───────────────────────────────────
  const MobileDrawer = () => (
    <>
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
        aria-label="Mobile navigation drawer"
        aria-hidden={!mobileOpen}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[hsl(var(--green))] flex items-center justify-center shrink-0" aria-hidden="true">
              <span className="text-white font-bold" style={{ fontFamily: "var(--font-serif)" }}>K</span>
            </div>
            <span className="text-white text-base" style={{ fontFamily: "var(--font-serif)" }}>Kel Health</span>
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
          {nav.map((item) => <SidebarNavItem key={item.href} item={item} />)}
        </nav>
        <div className="border-t border-sidebar-border p-4 space-y-3">
          <div className="text-sm font-medium text-white truncate">{user?.name}</div>
          <div className="text-xs text-sidebar-foreground/60 capitalize">{user?.role}</div>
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
    </>
  );

  return (
    <div className="min-h-screen flex bg-background">
      {/* Tablet collapsed sidebar + Desktop full sidebar */}
      <CollapsedSidebar />
      <FullSidebar />

      {/* Mobile drawer (all roles) */}
      <MobileDrawer />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile topbar — patients: minimal (no hamburger); others: hamburger */}
        <header
          className="md:hidden fixed top-0 inset-x-0 z-30 bg-sidebar text-white px-4 py-3 flex items-center justify-between border-b border-sidebar-border"
          role="banner"
        >
          {isPatient ? (
            <div className="w-8" />
          ) : (
            <button
              onClick={() => setMobileOpen(true)}
              className="p-1 rounded text-sidebar-foreground/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          <div className="flex items-center gap-2" aria-label="Kel Health">
            <div className="h-7 w-7 rounded-md bg-[hsl(var(--green))] flex items-center justify-center font-bold text-sm" aria-hidden="true">K</div>
            <span className="text-sm text-white" style={{ fontFamily: "var(--font-serif)" }}>Kel Health</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            aria-label="Log out"
            className="text-sidebar-foreground/80 hover:text-white p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </Button>
        </header>

        {/* Desktop top bar with search (admin/provider only) */}
        {user?.role !== "patient" && (
          <div className="hidden md:flex items-center gap-3 px-6 py-2.5 border-b bg-background/95 backdrop-blur-sm sticky top-0 z-20">
            <GlobalSearch />
          </div>
        )}

        {/* Main content */}
        <main
          className={cn(
            "flex-1 overflow-x-hidden pt-[52px] md:pt-0",
            isPatient && "pb-[100px] md:pb-8",
          )}
          id="main-content"
        >
          {children}
        </main>
      </div>

      {/* Patient bottom nav (mobile only) */}
      {isPatient && (
        <PatientBottomNav
          isActive={isActive}
          onMore={() => setMobileOpen(true)}
        />
      )}

      {/* Crisis safety banner — patients only, always visible */}
      {isPatient && <CrisisSafetyBanner />}
    </div>
  );
}
