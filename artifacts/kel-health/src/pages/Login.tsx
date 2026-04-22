import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { ArrowRight, Loader2 } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (e: string) => {
    setEmail(e);
    setPassword("password");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-[hsl(215_60%_8%)] flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-10 items-center">
        <div className="text-white space-y-6 px-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-[hsl(var(--teal))] flex items-center justify-center">
              <span className="text-white font-bold text-xl">K</span>
            </div>
            <div>
              <div className="font-bold text-2xl tracking-tight">Kel Health</div>
              <div className="text-xs text-white/60 uppercase tracking-widest">Holistic Care</div>
            </div>
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
            Whole-person care,<br />
            <span className="text-[hsl(var(--teal))]">culturally affirmed.</span>
          </h1>
          <p className="text-lg text-white/80 max-w-md leading-relaxed">
            The holistic care platform that meets every patient as a whole person — Mind, Body, Nutrition, Spirit, and Community.
          </p>
          <div className="flex gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-white/10 text-sm">5-Domain Care Plan</span>
            <span className="px-3 py-1 rounded-full bg-white/10 text-sm">Cultural Lens</span>
            <span className="px-3 py-1 rounded-full bg-white/10 text-sm">Wellness Rx</span>
          </div>
        </div>

        <Card className="border-0 shadow-2xl">
          <CardContent className="p-8 space-y-5">
            <div>
              <h2 className="text-2xl font-bold text-navy">Sign in</h2>
              <p className="text-muted-foreground text-sm mt-1">Welcome back to Kel Health.</p>
            </div>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
              </div>
              {error && <div className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{error}</div>}
              <Button
                type="submit"
                className="w-full bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white"
                disabled={loading}
              >
                {loading
                  ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Signing in…</>
                  : <>Sign in <ArrowRight className="h-4 w-4 ml-1.5" /></>}
              </Button>
            </form>

            <div className="pt-2 border-t">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2.5">
                Demo accounts — password: <code className="font-mono text-foreground bg-muted px-1 py-0.5 rounded">password</code>
              </p>
              <div className="grid gap-1">
                {[
                  { label: "Admin", email: "admin@kel.health" },
                  { label: "Provider", email: "ferdinand@kel.health" },
                  { label: "Patient", email: "maya@example.com" },
                ].map((a) => (
                  <button
                    key={a.email}
                    type="button"
                    onClick={() => quickLogin(a.email)}
                    className="text-left px-3 py-2 rounded-md hover:bg-muted text-sm transition-colors"
                  >
                    <span className="font-semibold text-navy">{a.label}</span>
                    <span className="text-muted-foreground ml-1.5">— {a.email}</span>
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-center text-muted-foreground">
              New patient?{" "}
              <Link href="/onboarding" className="text-[hsl(var(--teal))] font-semibold hover:underline">
                Create your account
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
