import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { KelLogo } from "@/components/KelLogo";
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
      setError(err.message || "Login failed");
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
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
        <div className="text-white space-y-6 px-4">
          <KelLogo className="h-10 w-auto bg-white rounded-lg p-2" />
          <h1 className="text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
            Whole-person care,<br />
            <span className="text-teal">culturally affirmed.</span>
          </h1>
          <p className="text-lg text-white/80 max-w-md leading-relaxed">
            Kel Health is the holistic care platform that meets every patient as a whole person — Mind, Body, Nutrition, Spirit, and Community.
          </p>
          <div className="flex gap-2 flex-wrap pt-2">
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
              {error && <div className="text-sm text-destructive">{error}</div>}
              <Button type="submit" className="w-full bg-coral hover:bg-coral/90 text-white" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (<>Sign in <ArrowRight className="h-4 w-4 ml-1" /></>)}
              </Button>
            </form>

            <div className="pt-2 border-t">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Demo accounts (password: <code className="font-mono text-foreground">password</code>)</p>
              <div className="grid grid-cols-1 gap-1.5 text-xs">
                <button type="button" onClick={() => quickLogin("admin@kel.health")} className="text-left px-2 py-1.5 rounded hover:bg-muted">
                  <span className="font-medium text-navy">Admin</span> — admin@kel.health
                </button>
                <button type="button" onClick={() => quickLogin("ferdinand@kel.health")} className="text-left px-2 py-1.5 rounded hover:bg-muted">
                  <span className="font-medium text-navy">Provider</span> — ferdinand@kel.health
                </button>
                <button type="button" onClick={() => quickLogin("maya@example.com")} className="text-left px-2 py-1.5 rounded hover:bg-muted">
                  <span className="font-medium text-navy">Patient</span> — maya@example.com
                </button>
              </div>
            </div>

            <p className="text-xs text-center text-muted-foreground pt-2">
              New patient? <Link href="/onboarding" className="text-teal font-semibold hover:underline">Create your account</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
