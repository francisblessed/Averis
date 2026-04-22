import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { ArrowRight, Loader2, Store } from "lucide-react";

export default function MarketplaceRegister() {
  const { register } = useAuth();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) { setError("Passwords don't match."); return; }
    if (password.length < 8)  { setError("Password must be at least 8 characters."); return; }
    setLoading(true);
    try {
      await register({ name, email, password, role: "marketplace_provider" });
      // auth redirect handled by App.tsx after register sets the token
    } catch (err: any) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy flex flex-col items-center justify-center p-4" style={{ backgroundColor: "#0A1628" }}>
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-3">
            <div className="h-12 w-12 rounded-xl bg-[#7F77DD] flex items-center justify-center shadow-lg">
              <Store className="h-6 w-6 text-white" />
            </div>
          </div>
          <h1 className="text-xl font-black tracking-[0.2em] uppercase" style={{ color: "#7F77DD" }}>
            Kel Provider Marketplace
          </h1>
          <p className="text-sm font-medium" style={{ color: "#8DA0B0" }}>
            Connect with patients who reflect your community.
          </p>
        </div>

        <Card className="border-0 shadow-2xl bg-white">
          <CardContent className="p-7 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-navy">Create a provider account</h2>
              <p className="text-muted-foreground text-sm mt-0.5">After signing up, you'll complete your professional profile.</p>
            </div>

            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="mp-name">Full name / Practice name</Label>
                <Input
                  id="mp-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Dr. Jane Smith"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mp-email">Email address</Label>
                <Input
                  id="mp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="jane@practice.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mp-password">Password</Label>
                <Input
                  id="mp-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Min. 8 characters"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mp-confirm">Confirm password</Label>
                <Input
                  id="mp-confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  placeholder="Repeat password"
                />
              </div>

              {error && (
                <div role="alert" className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-[#7F77DD] hover:bg-[#7F77DD]/90 text-white h-10"
                disabled={loading || !name || !email || !password || !confirm}
              >
                {loading
                  ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Creating account…</>
                  : <>Create account & continue <ArrowRight className="h-4 w-4 ml-1.5" /></>}
              </Button>
            </form>

            <div className="pt-2 border-t space-y-1.5 text-center">
              <p className="text-xs text-muted-foreground">
                Already have an account?{" "}
                <Link href="/login" className="text-[#00B4A0] font-semibold hover:underline">Sign in</Link>
              </p>
              <p className="text-xs text-muted-foreground">
                Looking for patient care?{" "}
                <Link href="/onboarding" className="text-[#378ADD] font-semibold hover:underline">Patient sign-up</Link>
              </p>
            </div>
          </CardContent>
        </Card>

        <p className="text-xs text-center" style={{ color: "#8DA0B0" }}>
          By creating an account you agree to our{" "}
          <span className="underline cursor-pointer">Terms of Service</span> and{" "}
          <span className="underline cursor-pointer">Privacy Policy</span>.
        </p>
      </div>
    </div>
  );
}
