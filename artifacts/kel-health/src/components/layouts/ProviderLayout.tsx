import { Link, useLocation } from 'wouter';
import { LayoutDashboard, Users, Sparkles, ClipboardCheck, ShieldCheck } from 'lucide-react';
import { KelLogo } from '../KelLogo';
import { RoleSwitcher } from '../RoleSwitcher';
import { store } from '@/lib/store';

const NAV = [
  { href: '/provider', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/provider/patients', label: 'Patients', icon: Users },
  { href: '/provider/cultural-lens', label: 'Cultural Lens', icon: Sparkles },
  { href: '/provider/onboarding', label: 'Onboarding', icon: ClipboardCheck },
];

export const ProviderLayout = ({ children }: { children: React.ReactNode }) => {
  const [location] = useLocation();
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <KelLogo subtitle="Provider Portal" />
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((item) => {
              const active = location === item.href || (item.href !== '/provider' && location.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <RoleSwitcher />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            CONFIDENTIAL — FOR KEL HEALTH PROVIDERS ONLY
          </div>
          <div className="flex items-center gap-4">
            <span>© KEL HEALTH & WELLNESS MED CORP · 2026</span>
            <button
              onClick={() => {
                if (confirm('Reset all demo data?')) {
                  store.reset();
                  window.location.reload();
                }
              }}
              className="underline-offset-2 hover:underline"
            >
              Reset demo data
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
