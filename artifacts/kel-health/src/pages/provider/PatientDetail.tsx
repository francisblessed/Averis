import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { api, apiUrl, tokenStorage } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { WellnessRadar } from "@/components/WellnessRadar";
import { AutoSaveIndicator } from "@/components/AutoSaveIndicator";
import { useAutoSave } from "@/lib/useAutoSave";
import { DOMAINS, fmtDate, fmtRelative } from "@/lib/domain";
import { ArrowLeft, Save, FileText, Download, Plus, ClipboardList, History, Loader2, Eye, Clock } from "lucide-react";

export default function PatientDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [data, setData] = useState<any | null>(null);
  const reload = () => api(`/patients/${id}`).then(setData);
  useEffect(() => { reload(); }, [id]);
  if (!data) return <div className="p-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading…</div>;

  const p = data.patient;
  const latest = data.checkins?.[0];
  const previous = data.checkins?.[1];
  const initials = p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2);

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <Link href="/patients" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to patients
      </Link>

      <div className="flex flex-wrap gap-4 items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-full bg-teal/10 text-[hsl(var(--teal))] flex items-center justify-center font-bold text-lg shrink-0">
            {initials}
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-navy">{p.name}</h1>
            <div className="text-sm text-muted-foreground mt-0.5">
              {p.pronouns && <span>{p.pronouns} · </span>}
              {p.dateOfBirth && <span>DOB {fmtDate(p.dateOfBirth)} · </span>}
              {p.culturalIdentity ?? "Cultural Lens not started"}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">{p.email} · {p.phone || "no phone"}</div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => navigate(`/session/${p.id}`)}>
            <ClipboardList className="h-4 w-4 mr-1.5" /> Start session
          </Button>
          <Button className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90" onClick={() => navigate(`/rx/${p.id}`)}>
            <Plus className="h-4 w-4 mr-1.5" /> Issue Wellness Rx
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid grid-cols-5 w-full max-w-2xl">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="cultural">Cultural Lens</TabsTrigger>
          <TabsTrigger value="careplan">Care Plan</TabsTrigger>
          <TabsTrigger value="rx">Rx</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle>Wellness Radar</CardTitle></CardHeader>
              <CardContent>
                {latest ? (
                  <WellnessRadar
                    current={{ mind: latest.mindScore, body: latest.bodyScore, nutrition: latest.nutritionScore, spirit: latest.spiritScore, community: latest.communityScore }}
                    previous={previous && { mind: previous.mindScore, body: previous.bodyScore, nutrition: previous.nutritionScore, spirit: previous.spiritScore, community: previous.communityScore }}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground py-12 text-center">No wellness check-ins yet.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Care snapshot</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                <Row label="Reason for visit"  value={p.reasonForVisit ?? "—"} />
                <Row label="Insurance"         value={p.insuranceCarrier ? `${p.insuranceCarrier} · ${p.insuranceMemberId ?? "—"}` : "—"} />
                <Row label="Languages"         value={(p.languages || []).join(", ") || "—"} />
                <Row label="Faith"             value={p.faithTradition ?? "—"} />
                <Row label="Family structure"  value={p.familyStructure ?? "—"} />
                <Row label="Last check-in"     value={latest ? fmtRelative(latest.visitDate) : "Never"} />
                <Row label="Active Rx"         value={String(data.wellnessRx.filter((r: any) => r.status === "active").length)} />
                <Row label="Provider"          value={data.provider ? `${data.provider.name}, ${data.provider.credentials}` : "—"} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="cultural">
          <CulturalLensPanel patient={p} onSaved={reload} />
        </TabsContent>
        <TabsContent value="careplan">
          <CarePlanPanel patientId={p.id} plan={data.carePlan} onSaved={reload} />
        </TabsContent>
        <TabsContent value="rx">
          <RxPanel patientId={p.id} list={data.wellnessRx} onChanged={reload} />
        </TabsContent>
        <TabsContent value="history">
          <HistoryPanel checkins={data.checkins} planId={data.carePlan?.id} patientId={p.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm py-2 border-b last:border-0">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="font-medium text-right text-navy">{value}</span>
    </div>
  );
}

function CulturalLensPanel({ patient, onSaved }: { patient: any; onSaved: () => void }) {
  const [form, setForm] = useState({
    culturalIdentity: patient.culturalIdentity ?? "",
    languages: (patient.languages ?? []).join(", "),
    faithTradition: patient.faithTradition ?? "",
    familyStructure: patient.familyStructure ?? "",
    immigrationHistory: patient.immigrationHistory ?? "",
    priorNegativeExperiences: patient.priorNegativeExperiences ?? "",
    culturalStrengths: patient.culturalStrengths ?? "",
    matchPreference: patient.matchPreference ?? "no_preference",
  });
  const [saving, setSaving] = useState(false);

  const doSave = async () => {
    setSaving(true);
    await api(`/patients/${patient.id}/cultural-lens`, {
      method: "PUT",
      body: JSON.stringify({
        ...form,
        languages: form.languages.split(",").map((s) => s.trim()).filter(Boolean),
      }),
    });
    setSaving(false);
    onSaved();
  };

  const { status: autoStatus } = useAutoSave(doSave, Object.values(form));
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Cultural Lens</CardTitle>
          <AutoSaveIndicator status={autoStatus} />
        </div>
        <p className="text-sm text-muted-foreground">A holistic, narrative view of how culture, faith, language, and family shape this patient's care.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div><Label>Cultural identity</Label><Input value={form.culturalIdentity} onChange={(e) => set("culturalIdentity", e.target.value)} /></div>
          <div><Label>Languages (comma separated)</Label><Input value={form.languages} onChange={(e) => set("languages", e.target.value)} /></div>
          <div><Label>Faith / spiritual tradition</Label><Input value={form.faithTradition} onChange={(e) => set("faithTradition", e.target.value)} /></div>
          <div>
            <Label>Family structure</Label>
            <Select value={form.familyStructure} onValueChange={(v) => set("familyStructure", v)}>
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
        <div><Label>Immigration / generational history</Label><Textarea rows={2} value={form.immigrationHistory} onChange={(e) => set("immigrationHistory", e.target.value)} /></div>
        <div><Label>Cultural strengths and supports</Label><Textarea rows={2} value={form.culturalStrengths} onChange={(e) => set("culturalStrengths", e.target.value)} /></div>
        <div><Label>Prior negative care experiences</Label><Textarea rows={2} value={form.priorNegativeExperiences} onChange={(e) => set("priorNegativeExperiences", e.target.value)} /></div>
        <div>
          <Label>Provider matching preference</Label>
          <Select value={form.matchPreference} onValueChange={(v) => set("matchPreference", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="yes">Yes — prioritize match</SelectItem>
              <SelectItem value="no">No</SelectItem>
              <SelectItem value="no_preference">No preference</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={doSave} disabled={saving} className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90">
          {saving ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Saving…</> : <><Save className="h-4 w-4 mr-1.5" /> Save</>}
        </Button>
      </CardContent>
    </Card>
  );
}

const CARE_PLAN_SECTIONS = [
  { key: "clinicalGoals",   label: "Mind — clinical goals",        color: "hsl(var(--mind))",      placeholder: "Target symptoms, therapy frequency, medication plan…" },
  { key: "movementPlan",    label: "Body — movement plan",         color: "hsl(var(--body))",      placeholder: "Daily movement, fitness, sleep practices…" },
  { key: "nutritionGoals",  label: "Nutrition — goals",            color: "hsl(var(--nutrition))", placeholder: "Eating patterns honoring the patient's food culture…" },
  { key: "spiritGrounding", label: "Spirit — grounding practices", color: "hsl(var(--spirit))",    placeholder: "Faith practices, meditation, meaning…" },
  { key: "supportNetwork",  label: "Community — support network",  color: "hsl(var(--community))", placeholder: "Family, peers, community connection…" },
] as const;

function CarePlanPanel({ patientId, plan, onSaved }: { patientId: string; plan: any; onSaved: () => void }) {
  const [form, setForm] = useState({
    clinicalGoals: plan?.clinicalGoals ?? "",
    movementPlan: plan?.movementPlan ?? "",
    nutritionGoals: plan?.nutritionGoals ?? "",
    spiritGrounding: plan?.spiritGrounding ?? "",
    supportNetwork: plan?.supportNetwork ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [viewSnapshot, setViewSnapshot] = useState<any | null>(null);

  useEffect(() => {
    setHistoryLoading(true);
    api(`/patients/${patientId}/care-plan/history`)
      .then((h: any) => setHistory(h))
      .finally(() => setHistoryLoading(false));
  }, [patientId]);

  const doSave = async () => {
    setSaving(true);
    await api(`/patients/${patientId}/care-plan`, { method: "PUT", body: JSON.stringify(form) });
    setSaving(false);
    onSaved();
    api(`/patients/${patientId}/care-plan/history`).then((h: any) => setHistory(h));
  };

  const { status: autoStatus } = useAutoSave(doSave, Object.values(form));

  return (
    <>
      <div className="grid lg:grid-cols-[1fr_320px] gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Care Plan</CardTitle>
              <AutoSaveIndicator status={autoStatus} />
            </div>
            <p className="text-sm text-muted-foreground">Each save creates a versioned history entry.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {CARE_PLAN_SECTIONS.map((s) => (
              <div key={s.key}>
                <Label className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} /> {s.label}
                </Label>
                <Textarea
                  rows={3}
                  value={(form as any)[s.key]}
                  placeholder={s.placeholder}
                  onChange={(e) => setForm((f) => ({ ...f, [s.key]: e.target.value }))}
                />
              </div>
            ))}
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-muted-foreground">
                {plan?.updatedAt ? `Last updated ${fmtRelative(plan.updatedAt)}` : "Not yet started"}
              </p>
              <Button onClick={doSave} disabled={saving} className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90">
                {saving ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Saving…</> : <><Save className="h-4 w-4 mr-1.5" /> Save Care Plan</>}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <History className="h-4 w-4 text-[hsl(var(--teal))]" /> Version history
            </CardTitle>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
              </div>
            ) : history.length === 0 ? (
              <p className="text-sm text-muted-foreground">No versions yet. Save the plan to create one.</p>
            ) : (
              <div className="space-y-2">
                {history.map((h, idx) => (
                  <div key={h.id} className="rounded-md border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-navy truncate">{h.changedByName ?? "Unknown"}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {fmtRelative(h.changedAt)}
                        </p>
                        {idx === 0 && <Badge variant="secondary" className="text-[10px] mt-1">Latest</Badge>}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="shrink-0 h-7 px-2 text-xs"
                        onClick={() => setViewSnapshot(h.snapshot)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" /> View
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!viewSnapshot} onOpenChange={(o) => { if (!o) setViewSnapshot(null); }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-navy">
              <History className="h-4 w-4" /> Care Plan — Read-only snapshot
            </DialogTitle>
          </DialogHeader>
          {viewSnapshot && (
            <div className="space-y-4 pt-2">
              {CARE_PLAN_SECTIONS.map((s) => (
                <div key={s.key}>
                  <p className="text-xs font-semibold flex items-center gap-1.5 mb-1" style={{ color: s.color }}>
                    <span className="h-2 w-2 rounded-full inline-block" style={{ backgroundColor: s.color }} />
                    {s.label}
                  </p>
                  <div className="rounded-md bg-muted/50 border px-3 py-2 text-sm text-navy whitespace-pre-wrap min-h-[2.5rem]">
                    {(viewSnapshot as any)[s.key] || <span className="text-muted-foreground italic">Empty</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RxPanel({ patientId, list, onChanged }: { patientId: string; list: any[]; onChanged: () => void }) {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const setStatus = async (id: string, status: string) => {
    setLoadingId(id);
    await api(`/wellness-rx/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
    setLoadingId(null);
    onChanged();
  };
  const downloadPdf = async (id: string) => {
    const tok = tokenStorage.get();
    const res = await fetch(apiUrl(`/wellness-rx/${id}/pdf`), { headers: { authorization: `Bearer ${tok}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wellness-rx-${id.slice(0, 8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader><CardTitle>Wellness Rx</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {list.length === 0 && <p className="text-sm text-muted-foreground">No Wellness Rx issued yet.</p>}
        {list.map((r) => (
          <div key={r.id} className="rounded-lg border p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge style={{ backgroundColor: domainColor(r.domain), color: "white" }}>{r.domain}</Badge>
                  <span className="font-semibold text-navy">{r.serviceType}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{r.rationale}</p>
                {r.instructions && <p className="text-sm mt-1"><span className="text-muted-foreground">Instructions:</span> {r.instructions}</p>}
              </div>
              <Badge variant={r.status === "active" ? "default" : "secondary"} className={r.status === "active" ? "bg-[hsl(var(--teal))]" : ""}>
                {r.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between pt-2 border-t">
              <span className="text-xs text-muted-foreground">Issued {fmtDate(r.issuedDate)} · valid {r.validDays} days</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => downloadPdf(r.id)}>
                  <Download className="h-3.5 w-3.5 mr-1" /> PDF
                </Button>
                {r.status === "active" && (
                  <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "completed")} disabled={loadingId === r.id}>
                    {loadingId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Mark complete"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function HistoryPanel({ checkins, planId, patientId }: { checkins: any[]; planId?: string; patientId: string }) {
  const [history, setHistory] = useState<any[]>([]);
  useEffect(() => {
    if (!planId) return;
    api(`/patients/${patientId}/care-plan/history`).then(setHistory);
  }, [planId, patientId]);
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="h-4 w-4 text-[hsl(var(--teal))]" /> Wellness check-ins</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {checkins.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
          {checkins.map((c) => (
            <div key={c.id} className="rounded-md border p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-navy">{fmtDate(c.visitDate)}</span>
                <span className="text-xs text-muted-foreground">{fmtRelative(c.visitDate)}</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 mt-2">
                {DOMAINS.map((d) => {
                  const v = (c as any)[`${d.key}Score`];
                  return (
                    <div key={d.key} className="text-center">
                      <div className="text-[10px] uppercase text-muted-foreground">{d.label}</div>
                      <div className="text-base font-bold tabular-nums" style={{ color: d.hex }}>{v}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><History className="h-4 w-4 text-[hsl(var(--teal))]" /> Care Plan revisions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {history.length === 0 && <p className="text-sm text-muted-foreground">No revisions yet.</p>}
          {history.map((h) => (
            <div key={h.id} className="rounded-md border p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium text-navy">{h.changedByName ?? "Unknown"}</span>
                <span className="text-xs text-muted-foreground">{fmtRelative(h.changedAt)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function domainColor(d: string) {
  const m: Record<string, string> = {
    Mind: "#7F77DD", Body: "#00B4A0", Nutrition: "#639922",
    Spirit: "#BA7517", Community: "#378ADD",
  };
  return m[d] ?? "#00B4A0";
}
