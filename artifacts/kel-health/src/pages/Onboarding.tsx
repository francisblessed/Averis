import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { Loader2, ArrowRight, ArrowLeft, Check } from "lucide-react";
import { Link } from "wouter";
import { KelLogo } from "@/components/KelLogo";

const STEPS = ["Account", "Insurance", "Cultural Lens", "Reason for visit"];

export default function Onboarding() {
  const { register } = useAuth();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "", email: "", password: "", pronouns: "", dateOfBirth: "", phone: "",
    insuranceCarrier: "", insuranceMemberId: "",
    culturalIdentity: "", languages: "English", faithTradition: "", familyStructure: "",
    immigrationHistory: "", culturalStrengths: "", matchPreference: "no_preference",
    reasonForVisit: "",
  });

  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      await register({
        ...form,
        role: "patient",
        languages: form.languages.split(",").map((s) => s.trim()).filter(Boolean),
        familyStructure: form.familyStructure || undefined,
      });
    } catch (err: any) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/40 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <Link href="/login" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
        <div className="flex items-center gap-3 mb-8">
          <KelLogo />
        </div>
        <div className="flex gap-2 mb-6">
          {STEPS.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-1.5 rounded-full ${i <= step ? "bg-teal" : "bg-muted"}`} />
              <div className={`text-xs mt-1.5 font-medium ${i === step ? "text-navy" : "text-muted-foreground"}`}>
                {i + 1}. {s}
              </div>
            </div>
          ))}
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            {step === 0 && (
              <>
                <h2 className="text-xl font-semibold text-navy">Create your account</h2>
                <p className="text-sm text-muted-foreground">We'll use this to securely access your care plan.</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><Label>Full name</Label><Input value={form.name} onChange={(e) => update("name", e.target.value)} /></div>
                  <div><Label>Pronouns</Label><Input placeholder="she/her" value={form.pronouns} onChange={(e) => update("pronouns", e.target.value)} /></div>
                  <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} /></div>
                  <div><Label>Password</Label><Input type="password" value={form.password} onChange={(e) => update("password", e.target.value)} /></div>
                  <div><Label>Date of birth</Label><Input type="date" value={form.dateOfBirth} onChange={(e) => update("dateOfBirth", e.target.value)} /></div>
                  <div><Label>Phone</Label><Input type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} /></div>
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <h2 className="text-xl font-semibold text-navy">Insurance</h2>
                <p className="text-sm text-muted-foreground">Optional — you can add this later.</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><Label>Carrier</Label><Input value={form.insuranceCarrier} onChange={(e) => update("insuranceCarrier", e.target.value)} /></div>
                  <div><Label>Member ID</Label><Input value={form.insuranceMemberId} onChange={(e) => update("insuranceMemberId", e.target.value)} /></div>
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <h2 className="text-xl font-semibold text-navy">Your Cultural Lens</h2>
                <p className="text-sm text-muted-foreground">This helps us match you to the right provider and tailor your care to who you are.</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div><Label>Cultural identity</Label><Input placeholder="e.g. Mexican-American" value={form.culturalIdentity} onChange={(e) => update("culturalIdentity", e.target.value)} /></div>
                  <div><Label>Languages (comma separated)</Label><Input value={form.languages} onChange={(e) => update("languages", e.target.value)} /></div>
                  <div><Label>Faith tradition</Label><Input value={form.faithTradition} onChange={(e) => update("faithTradition", e.target.value)} /></div>
                  <div>
                    <Label>Family structure</Label>
                    <Select value={form.familyStructure} onValueChange={(v) => update("familyStructure", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="individual">Individual</SelectItem>
                        <SelectItem value="couple">Couple</SelectItem>
                        <SelectItem value="multigenerational">Multigenerational</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div><Label>Cultural strengths (what supports you?)</Label><Textarea value={form.culturalStrengths} onChange={(e) => update("culturalStrengths", e.target.value)} rows={2} /></div>
                <div>
                  <Label>Provider matching preference</Label>
                  <Select value={form.matchPreference} onValueChange={(v) => update("matchPreference", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">Yes, prioritize cultural/language match</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                      <SelectItem value="no_preference">No preference</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            {step === 3 && (
              <>
                <h2 className="text-xl font-semibold text-navy">What brings you here?</h2>
                <p className="text-sm text-muted-foreground">Just a few words. Your provider will explore this with you.</p>
                <Textarea rows={5} value={form.reasonForVisit} onChange={(e) => update("reasonForVisit", e.target.value)} />
                {error && <p className="text-sm text-destructive">{error}</p>}
              </>
            )}
            <div className="flex justify-between pt-4">
              <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Back</Button>
              {step < STEPS.length - 1 ? (
                <Button className="bg-teal hover:bg-teal/90" onClick={() => setStep((s) => s + 1)}>
                  Continue <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              ) : (
                <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white" onClick={submit} disabled={loading}>
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-1" /> Saving…</> : (<>Finish <Check className="h-4 w-4 ml-1" /></>)}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
