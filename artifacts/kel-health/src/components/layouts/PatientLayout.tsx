import { Link, useLocation } from 'wouter';
import { Home, HeartPulse, ClipboardList, Sparkles, MapPinned, Info, Calendar } from 'lucide-react';
import { KelLogo } from '../KelLogo';
import { RoleSwitcher } from '../RoleSwitcher';
import { store } from '@/lib/store';

const NAV = [
  { href: '/patient', label: 'Home', icon: Home },
  { href: '/patient/wellness-map', label: 'Wellness Map', icon: HeartPulse },
  { href: '/patient/care-plan', label: 'Care Plan', icon: ClipboardList },
  { href: '/patient/wellness-rx', label: 'My Rx', icon: Sparkles },
  { href: '/patient/journey', label: 'Journey', icon: MapPinned },
  { href: '/patient/about', label: 'About', icon: Info },
  { href: '/patient/book', label: 'Book', icon: Calendar },
];

export const PatientLayout = ({ children }: { children: React.ReactNode }) => {
  const [location] = useLocation();
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <KelLogo subtitle="Patient Portal" />
          <nav className="hidden lg:flex items-center gap-0.5">
            {NAV.map((item) => {
              const active = location === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors ${
                    active ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <RoleSwitcher />
        </div>
        <nav className="lg:hidden border-t border-border overflow-x-auto">
          <div className="flex items-center gap-1 px-4 py-2 min-w-max">
            {NAV.map((item) => {
              const active = location === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${
                    active ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border bg-muted/30">
        <div className="max-w-6xl mx-auto px-6 py-10 grid md:grid-cols-3 gap-8">
          <div>
            <div className="font-serif text-xl mb-2">Kel Health & Wellness</div>
            <p className="text-sm text-muted-foreground italic">
              Different Voices. One Standard of Care.
            </p>
          </div>
          <div className="text-sm space-y-1.5">
            <div className="font-medium mb-2">Get in touch</div>
            <div className="text-muted-foreground">(626) 768-2649</div>
            <div className="text-muted-foreground">info@kelhealthandwellness.com</div>
            <div className="text-muted-foreground">www.kelhealthandwellness.com</div>
          </div>
          <div className="text-sm space-y-1.5">
            <div className="font-medium mb-2">Hours & location</div>
            <div className="text-muted-foreground">Monday – Saturday</div>
            <div className="text-muted-foreground">Evening appointments available</div>
            <div className="text-muted-foreground">Telehealth — all of California</div>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="max-w-6xl mx-auto px-6 py-3 flex justify-between items-center text-xs text-muted-foreground">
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
