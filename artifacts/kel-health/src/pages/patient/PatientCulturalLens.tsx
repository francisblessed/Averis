import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AutoSaveIndicator } from "@/components/AutoSaveIndicator";
import { useAutoSave } from "@/lib/useAutoSave";
import { Save, Loader2 } from "lucide-react";

export default function PatientCulturalLens() {
  const [d, setD] = useState<any | null>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/dashboard/patient").then((r: any) => {
      setD(r);
      setForm({
        culturalIdentity: r.patient.culturalIdentity ?? "",
        languages: (r.patient.languages ?? []).join(", "),
        faithTradition: r.patient.faithTradition ?? "",
        familyStructure: r.patient.familyStructure ?? "",
        immigrationHistory: r.patient.immigrationHistory ?? "",
        culturalStrengths: r.patient.culturalStrengths ?? "",
        priorNegativeExperiences: r.patient.priorNegativeExperiences ?? "",
        matchPreference: r.patient.matchPreference ?? "no_preference",
      });
    });
  }, []);

  const doSave = async () => {
    if (!d) return;
    setSaving(true);
    await api(`/patients/${d.patient.id}/cultural-lens`, {
      method: "PUT",
      body: JSON.stringify({
        ...form,
        languages: form.languages.split(",").map((s: string) => s.trim()).filter(Boolean),
      }),
    });
    setSaving(false);
  };

  const { status: autoStatus } = useAutoSave(doSave, Object.values(form));
  const set = (k: string, v: string) => setForm((f: any) => ({ ...f, [k]: v }));

  if (!d) return <div className="p-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading…</div>;

  return (
    <div className="p-6 lg:p-8 max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">My Cultural Lens</h1>
        <p className="text-muted-foreground mt-1">This shapes how your provider sees you. Update it any time.</p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Who you are</CardTitle>
            <AutoSaveIndicator status={autoStatus} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div><Label>Cultural identity</Label><Input value={form.culturalIdentity ?? ""} onChange={(e) => set("culturalIdentity", e.target.value)} /></div>
            <div><Label>Languages (comma separated)</Label><Input value={form.languages ?? ""} onChange={(e) => set("languages", e.target.value)} /></div>
            <div><Label>Faith / spiritual tradition</Label><Input value={form.faithTradition ?? ""} onChange={(e) => set("faithTradition", e.target.value)} /></div>
            <div>
              <Label>Family structure</Label>
              <Select value={form.familyStructure ?? ""} onValueChange={(v) => set("familyStructure", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="couple">Couple</SelectItem>
                  <SelectItem value="multigenerational">Multigenerational</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div><Label>Immigration / generational history</Label><Textarea rows={2} value={form.immigrationHistory ?? ""} onChange={(e) => set("immigrationHistory", e.target.value)} /></div>
          <div><Label>What supports you?</Label><Textarea rows={2} value={form.culturalStrengths ?? ""} onChange={(e) => set("culturalStrengths", e.target.value)} /></div>
          <div><Label>Prior care experiences we should know about</Label><Textarea rows={2} value={form.priorNegativeExperiences ?? ""} onChange={(e) => set("priorNegativeExperiences", e.target.value)} /></div>
          <div>
            <Label>Provider matching preference</Label>
            <Select value={form.matchPreference ?? "no_preference"} onValueChange={(v) => set("matchPreference", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="yes">Yes, prioritize cultural/language match</SelectItem>
                <SelectItem value="no">No</SelectItem>
                <SelectItem value="no_preference">No preference</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={doSave} disabled={saving} className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90">
            {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Saving…</> : <><Save className="h-4 w-4 mr-1.5" /> Save</>}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
