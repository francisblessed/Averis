import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { ArrowRight, Loader2, ShieldCheck, Users, Stethoscope, Store, Compass } from "lucide-react";

interface DemoAccount {
  label: string;
  email: string;
  password: string;
  icon: React.ElementType;
  color: string;
}

const ADMIN_ACCOUNT: DemoAccount = {
  label: "Login as Platform Admin",
  email: "admin@kelhealthandwellness.com",
  password: "KelAdmin2025!",
  icon: ShieldCheck,
  color: "#E87040",
};

const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: "Login as Provider",             email: "ferdinand@kel.health",    password: "KelProvider2025!",   icon: Stethoscope, color: "#7F77DD" },
  { label: "Login as Patient",              email: "maya@example.com",         password: "KelPatient2025!",    icon: Users,       color: "#378ADD" },
  { label: "Login as Marketplace Provider", email: "marcus@demo.provider",     password: "KelMarket2025!",     icon: Store,       color: "#277458" },
  { label: "Login as Care Navigator",       email: "navigator@kel.health",     password: "KelNavigator2025!",  icon: Compass,     color: "#0A7C4F" },
];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);
  const [error, setError]       = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try { await login(email, password); }
    catch (err: any) { setError(err.message || "Login failed. Please check your credentials."); }
    finally { setLoading(false); }
  };

  const demoLogin = async (account: DemoAccount) => {
    setDemoLoading(account.email);
    setError(null);
    try { await login(account.email, account.password); }
    catch (err: any) { setError(err.message || "Demo login failed."); }
    finally { setDemoLoading(null); }
  };

  const renderAccountButton = (a: DemoAccount) => {
    const Icon = a.icon;
    const isLoading = demoLoading === a.email;
    return (
      <button
        key={a.email}
        type="button"
        onClick={() => demoLogin(a)}
        disabled={!!demoLoading}
        className="flex items-center gap-3 px-4 py-2.5 rounded-lg border border-border hover:bg-muted/60 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#277458] disabled:opacity-60"
        aria-label={`${a.label} — ${a.email}`}
      >
        <div className="h-7 w-7 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: `${a.color}20` }}>
          {isLoading
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: a.color }} aria-hidden="true" />
            : <Icon className="h-3.5 w-3.5" style={{ color: a.color }} aria-hidden="true" />
          }
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-navy">{a.label}</div>
          <div className="text-xs text-muted-foreground truncate">{a.email}</div>
        </div>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-navy flex flex-col items-center justify-center p-4" style={{ backgroundColor: "#0A1628" }}>
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-3">
            <div className="h-12 w-12 rounded-xl bg-[#277458] flex items-center justify-center shadow-lg">
              <span className="text-white font-black text-xl">K</span>
            </div>
          </div>
          <h1 className="text-xl font-black tracking-[0.2em] uppercase" style={{ color: "#277458" }}>
            Kel Health &amp; Wellness
          </h1>
          <p className="text-sm font-medium" style={{ color: "#8DA0B0" }}>
            Different Voices. One Standard of Care.
          </p>
        </div>

        <Card className="border-0 shadow-2xl bg-white">
          <CardContent className="p-7 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-navy">Sign in</h2>
              <p className="text-muted-foreground text-sm mt-0.5">Welcome back to Kel Health.</p>
            </div>

            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email address</Label>
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-required="true"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  aria-required="true"
                />
              </div>
              {error && (
                <div role="alert" className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                  {error}
                </div>
              )}
              <Button
                type="submit"
                className="w-full bg-[#277458] hover:bg-[#277458]/90 text-white h-10"
                disabled={loading}
              >
                {loading
                  ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" /> Signing in…</>
                  : <>Sign in <ArrowRight className="h-4 w-4 ml-1.5" aria-hidden="true" /></>}
              </Button>
            </form>

            <div className="pt-2 border-t space-y-3">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold text-center">
                Quick Demo Access
              </p>

              <div className="rounded-lg border-2 border-[#E87040]/30 bg-[#E87040]/5 p-2 space-y-1">
                <p className="text-[10px] uppercase tracking-widest font-bold text-[#E87040] text-center px-2 pt-1">
                  Platform Admin
                </p>
                {renderAccountButton(ADMIN_ACCOUNT)}
                <p className="text-[10px] text-muted-foreground text-center pb-1">
                  Password: <span className="font-mono font-semibold text-navy">KelAdmin2025!</span>
                </p>
              </div>

              <div className="grid gap-2">
                <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground text-center">
                  Demo Accounts
                </p>
                {DEMO_ACCOUNTS.map((a) => (
                  <div key={a.email}>
                    {renderAccountButton(a)}
                    <p className="text-[10px] text-muted-foreground text-center mt-0.5">
                      Password: <span className="font-mono font-semibold text-navy">{a.password}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-center">
              <p className="text-xs text-muted-foreground">
                New patient?{" "}
                <Link href="/onboarding" className="text-[#277458] font-semibold hover:underline">
                  Create your account
                </Link>
              </p>
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                <Store className="h-3 w-3 text-[#7F77DD] shrink-0" />
                Wellness or mental health provider?{" "}
                <Link href="/marketplace/join" className="text-[#7F77DD] font-semibold hover:underline">
                  Join the Marketplace
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
