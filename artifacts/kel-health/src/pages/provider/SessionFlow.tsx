import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { WellnessRadar } from "@/components/WellnessRadar";
import { AutoSaveIndicator } from "@/components/AutoSaveIndicator";
import { useAutoSave } from "@/lib/useAutoSave";
import { ArrowLeft, Check, Loader2, AlertTriangle, Lock, Printer, Calendar, Lightbulb, Zap, Info, DollarSign, ChevronRight, Sparkles, Shield, ShieldAlert, Phone } from "lucide-react";
import { DOMAINS, fmtRelative, fmtDate } from "@/lib/domain";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/sonner";

const STEPS = [
  { id: "step1", label: "Wellness Check-In",      required: true,  hint: "Rate all 5 Kel domains with the patient." },
  { id: "step2", label: "Cultural Context",        required: false, hint: "Review and update Cultural Lens with the patient." },
  { id: "step3", label: "Clinical Discussion",     required: true,  hint: "Document clinical conversation, concerns, and decisions." },
  { id: "step4", label: "Care Plan Update",        required: true,  hint: "Update the 5-domain Care Plan as needed." },
  { id: "step5", label: "Wellness Rx (optional)",  required: false, hint: "Issue a Wellness Rx if a non-clinical service is needed." },
];

const SCORE_THRESHOLD = 60;

interface SessionResult {
  patientName: string;
  sessionDate: string;
  scores: Record<string, number>;
  rxIssued: boolean;
  carePlanUpdated: boolean;
  nextAppointment: string | null;
}

// ── Step 0 Safety Check Items ─────────────────────────────────────────────────
const SAFETY_CHECK_ITEMS = [
  "Patient is in a safe, private location",
  "Patient appears oriented to person, place, and time",
  "No signs of acute psychosis (disorganized thinking, hallucinations, delusions)",
  "No signs of severe alcohol or substance withdrawal (tremors, severe agitation, confusion)",
  "No active suicidal ideation with plan or intent",
];

// ── Step 0 Safety Check Card ──────────────────────────────────────────────────
function SafetyCheckCard({
  checks, onToggle, clinicalDecision, onDecisionChange, onConfirm, onLogAndContinue, confirmed, logging,
}: {
  checks: boolean[];
  onToggle: (i: number) => void;
  clinicalDecision: string;
  onDecisionChange: (v: string) => void;
  onConfirm: () => void;
  onLogAndContinue: () => void;
  confirmed: boolean;
  logging: boolean;
}) {
  const allPassed = checks.every(Boolean);
  const anyFailed = checks.some((c) => !c);
  const failedItems = SAFETY_CHECK_ITEMS.filter((_, i) => !checks[i]);

  if (confirmed) {
    return (
      <Card className="border-green-500/40 bg-green-50/50">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
            <Shield className="h-4 w-4 text-green-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-green-800">Safety Check Complete</p>
            <p className="text-xs text-green-700">All telehealth safety criteria confirmed. Proceed with session.</p>
          </div>
          <Badge className="ml-auto bg-green-100 text-green-700 border-0 shrink-0">Step 0 ✓</Badge>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={anyFailed ? "border-amber-400" : "border-[#277458]/30"}>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${allPassed ? "bg-[#277458]/20 text-[#277458]" : "bg-amber-100 text-amber-700"}`}>
            {allPassed ? <Shield className="h-4 w-4" /> : <ShieldAlert className="h-3.5 w-3.5" />}
          </div>
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              Safety Check
              <span className="text-[10px] uppercase tracking-wider text-destructive font-semibold">required</span>
              <Badge className="text-[9px] bg-amber-50 text-amber-700 border-amber-200 h-4">Step 0</Badge>
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Confirm before proceeding with this telehealth session</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {SAFETY_CHECK_ITEMS.map((item, i) => (
            <div key={i} className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${checks[i] ? "border-[#277458]/30 bg-[#277458]/5" : "border-amber-300 bg-amber-50"}`}>
              <Checkbox
                id={`safety-${i}`}
                checked={checks[i]}
                onCheckedChange={() => onToggle(i)}
                className="mt-0.5 shrink-0"
              />
              <Label htmlFor={`safety-${i}`} className={`text-sm cursor-pointer leading-relaxed ${checks[i] ? "text-[#0A1628]" : "text-amber-900 font-medium"}`}>
                {item}
              </Label>
            </div>
          ))}
        </div>

        {allPassed ? (
          <Button className="w-full bg-[#277458] hover:bg-[#277458]/90" onClick={onConfirm}>
            <Shield className="h-4 w-4 mr-2" /> Confirm Safety Check &amp; Proceed
          </Button>
        ) : (
          <div className="rounded-xl border border-amber-400 bg-amber-50 p-4 space-y-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-900">
                  This patient may not meet criteria for telehealth today.
                </p>
                <p className="text-xs text-amber-800 leading-relaxed">Please consider:</p>
                <ol className="text-xs text-amber-800 list-decimal list-inside space-y-0.5">
                  <li>Calling emergency services if patient is in immediate danger.</li>
                  <li>Directing patient to nearest emergency room.</li>
                  <li>Contacting patient's emergency contact.</li>
                  <li>Documenting clinical decision and reason for ending or continuing session.</li>
                </ol>
                <div className="flex items-center gap-3 mt-2">
                  <a href="tel:911" className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline">
                    <Phone className="h-3.5 w-3.5" /> Call 911
                  </a>
                  <a href="tel:988" className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline">
                    <Phone className="h-3.5 w-3.5" /> Call 988
                  </a>
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clinical-decision" className="text-sm font-semibold text-amber-900">
                Clinical decision and rationale: <span className="text-red-500">*</span>
              </Label>
              <p className="text-xs text-amber-700">Flagged: {failedItems.join(", ")}</p>
              <Textarea
                id="clinical-decision"
                rows={3}
                value={clinicalDecision}
                onChange={(e) => onDecisionChange(e.target.value)}
                placeholder="Document your clinical reasoning for ending or continuing this session…"
                className="border-amber-300 bg-white"
              />
              <Button
                className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                disabled={clinicalDecision.trim().length < 20 || logging}
                onClick={onLogAndContinue}
              >
                {logging ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ShieldAlert className="h-4 w-4 mr-2" />}
                {logging ? "Logging safety event…" : "Log Safety Event & Continue Session"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function SessionFlow() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [pdata, setPdata] = useState<any | null>(null);
  const [scores, setScores] = useState({ mind: 50, body: 50, nutrition: 50, spirit: 50, community: 50 });
  const [prevScores, setPrevScores] = useState<typeof scores | null>(null);
  const [steps, setSteps] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState("");
  const [savingCheckin, setSavingCheckin] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkinId, setCheckinId] = useState<string | null>(null);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [recentVisits, setRecentVisits] = useState<any[]>([]);
  const [suggestedScores, setSuggestedScores] = useState<Record<string, number | null> | null>(null);
  const [suggestedMeta, setSuggestedMeta] = useState<{ totalActivities: number; lastVisitDate: string | null } | null>(null);
  const [billingSummary, setBillingSummary] = useState<any | null>(null);
  const [aiSoap, setAiSoap] = useState<any | null>(null);
  const [generatingSoap, setGeneratingSoap] = useState(false);

  // Step 0 Safety Check state
  const [safetyChecks, setSafetyChecks] = useState<boolean[]>(Array(5).fill(false));
  const [safetyCheckConfirmed, setSafetyCheckConfirmed] = useState(false);
  const [safetyFlagged, setSafetyFlagged] = useState(false);
  const [clinicalDecision, setClinicalDecision] = useState("");
  const [loggingSafety, setLoggingSafety] = useState(false);

  useEffect(() => {
    api(`/patients/${id}`).then((d: any) => {
      setPdata(d);
      const last = d.checkins?.[0];
      const prev2 = d.checkins?.[1];
      if (last) setScores({ mind: last.mindScore, body: last.bodyScore, nutrition: last.nutritionScore, spirit: last.spiritScore, community: last.communityScore });
      if (prev2) setPrevScores({ mind: prev2.mindScore, body: prev2.bodyScore, nutrition: prev2.nutritionScore, spirit: prev2.spiritScore, community: prev2.communityScore });
      if (last?.visitDate) {
        api(`/patients/${id}/visits`).then((visits: any[]) => {
          const since = new Date(last.visitDate);
          setRecentVisits(visits.filter((v) => new Date(v.visitedAt) >= since));
        }).catch(() => {});
      }
    });
    api(`/patients/${id}/suggested-scores`).then((d: any) => {
      setSuggestedScores(d.suggested);
      setSuggestedMeta({ totalActivities: d.totalActivities, lastVisitDate: d.lastVisitDate });
    }).catch(() => {});
  }, [id]);

  const { status: noteAutoStatus } = useAutoSave(async () => {}, [notes]);

  if (!pdata) return <div className="p-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading…</div>;

  // ── Safety Check handlers ─────────────────────────────────────────────────
  const handleToggleSafety = (i: number) => {
    const next = [...safetyChecks];
    next[i] = !next[i];
    setSafetyChecks(next);
  };

  const handleConfirmSafety = () => {
    setSafetyCheckConfirmed(true);
    setSafetyFlagged(false);
  };

  const handleLogAndContinue = async () => {
    if (clinicalDecision.trim().length < 20) return;
    setLoggingSafety(true);
    const flaggedItems = SAFETY_CHECK_ITEMS.filter((_, i) => !safetyChecks[i]);
    try {
      await api(`/patients/${id}/safety-event`, {
        method: "POST",
        body: JSON.stringify({
          flaggedItems,
          clinicalDecision: clinicalDecision.trim(),
          sessionContinued: true,
        }),
      });
      toast.error("Safety event logged. Proceed with caution.", {
        style: { background: "#B45309", color: "#fff" },
        duration: 6000,
      });
      setSafetyCheckConfirmed(true);
      setSafetyFlagged(true);
    } catch {
      toast.error("Failed to log safety event — please try again.");
    } finally {
      setLoggingSafety(false);
    }
  };

  const saveCheckin = async () => {
    setSavingCheckin(true);
    try {
      const r: any = await api("/wellness-checkins", {
        method: "POST",
        body: JSON.stringify({
          patientId: id,
          mindScore: scores.mind, bodyScore: scores.body, nutritionScore: scores.nutrition,
          spiritScore: scores.spirit, communityScore: scores.community,
        }),
      });
      setCheckinId(r.id);
      setSteps((s) => ({ ...s, step1: true }));
    } finally {
      setSavingCheckin(false);
    }
  };

  const completeSession = async () => {
    setSaving(true);
    try {
      await api("/sessions", {
        method: "POST",
        body: JSON.stringify({ patientId: id, stepsCompleted: steps, clinicalNotes: notes, checkinId }),
      });
      toast.success("Session submitted successfully.", { style: { background: "#277458", color: "#fff" } });

      // Fetch billing suggestion
      try {
        const billingData = await api("/billing/suggest", {
          method: "POST",
          body: JSON.stringify({
            patientId: id,
            scores,
            isTelehealth: true,
            wellnessRxIssued: !!steps.step5,
            culturalStressorsDocumented: !!steps.step2,
          }),
        });
        const nextAppt = pdata.appointments?.find((a: any) => new Date(a.scheduledFor) > new Date());
        setBillingSummary({
          ...billingData,
          patientName: pdata.patient.name,
          sessionDate: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
          scores,
          rxIssued: !!steps.step5,
          carePlanUpdated: !!steps.step4,
          nextAppointment: nextAppt ? fmtDate(nextAppt.scheduledFor) : null,
        });
      } catch {
        // If billing suggest fails, go straight to session result
        const nextAppt = pdata.appointments?.find((a: any) => new Date(a.scheduledFor) > new Date());
        setSessionResult({
          patientName: pdata.patient.name,
          sessionDate: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
          scores,
          rxIssued: !!steps.step5,
          carePlanUpdated: !!steps.step4,
          nextAppointment: nextAppt ? fmtDate(nextAppt.scheduledFor) : null,
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to submit session.", { style: { background: "#E8593C", color: "#fff" } });
    } finally {
      setSaving(false);
    }
  };

  const step4Locked = notes.trim().length < 20;
  const requiredDone = STEPS.filter((s) => s.required).every((s) => steps[s.id]);

  const generateSoap = async () => {
    if (generatingSoap) return;
    setGeneratingSoap(true);
    try {
      const result = await api("/ai/session-summary", {
        method: "POST",
        body: JSON.stringify({ patientId: id, sessionNotes: notes }),
      });
      setAiSoap(result);
    } catch (err: any) {
      toast.error(err?.message ?? "AI unavailable — please try again.");
    } finally {
      setGeneratingSoap(false);
    }
  };

  if (billingSummary) {
    return (
      <BillingSummary
        data={billingSummary}
        patientId={id!}
        onContinue={(result: SessionResult) => { setBillingSummary(null); setSessionResult(result); }}
      />
    );
  }

  if (sessionResult) {
    return <SessionSummary result={sessionResult} patientId={id!} />;
  }

  return (
    <TooltipProvider>
      <div className="p-6 lg:p-8 space-y-6 max-w-4xl">
        <Link href={`/patients/${id}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to {pdata.patient.name}
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-navy">Visit with {pdata.patient.name}</h1>
          <p className="text-muted-foreground mt-1">Five-step holistic visit. Steps 1, 3, and 4 are required.</p>
        </div>

        {/* Safety Event Flag Banner */}
        {pdata.patient?.safetyEventFlag && (
          <div className="flex items-center gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3">
            <ShieldAlert className="h-5 w-5 text-red-600 shrink-0" />
            <p className="text-sm font-semibold text-red-800">
              ⚠ Safety Event Flag — A previous session flagged a telehealth safety concern for this patient. Review carefully before proceeding.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {/* Step 0 — Safety Check (always first) */}
          <SafetyCheckCard
            checks={safetyChecks}
            onToggle={handleToggleSafety}
            clinicalDecision={clinicalDecision}
            onDecisionChange={setClinicalDecision}
            onConfirm={handleConfirmSafety}
            onLogAndContinue={handleLogAndContinue}
            confirmed={safetyCheckConfirmed}
            logging={loggingSafety}
          />

          {STEPS.map((s, i) => {
            const isLockedStep4 = s.id === "step4" && step4Locked;
            return (
              <Card key={s.id} className={steps[s.id] ? "border-[hsl(var(--green))]/50" : isLockedStep4 ? "opacity-60" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${steps[s.id] ? "bg-[hsl(var(--green))] text-white" : isLockedStep4 ? "bg-muted text-muted-foreground" : "bg-muted text-muted-foreground"}`}>
                        {steps[s.id] ? <Check className="h-4 w-4" /> : isLockedStep4 ? <Lock className="h-3.5 w-3.5" /> : i + 1}
                      </div>
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          {s.label}
                          {s.required && <span className="text-[10px] uppercase tracking-wider text-destructive font-semibold">required</span>}
                          {isLockedStep4 && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="text-[10px] uppercase tracking-wider text-amber-600 font-semibold cursor-help flex items-center gap-1">
                                  <Lock className="h-3 w-3" /> locked
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                Clinical notes must have at least 20 characters before updating the Care Plan.
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">{s.hint}</p>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {s.id === "step1" && (
                    <div className="space-y-4">
                      {suggestedScores && suggestedMeta && suggestedMeta.totalActivities > 0 && (
                        <div className="rounded-lg border border-[hsl(var(--green))]/30 bg-[hsl(var(--green))]/5 p-3 flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2">
                            <Lightbulb className="h-4 w-4 text-[hsl(var(--green))] mt-0.5 shrink-0" />
                            <div>
                              <p className="text-xs font-semibold text-[hsl(var(--green))]">
                                Suggested scores available — {suggestedMeta.totalActivities} self-tracked {suggestedMeta.totalActivities === 1 ? "activity" : "activities"} since last visit
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">Ghost values shown below each slider. Review with patient before applying.</p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="shrink-0 h-7 text-xs border-[hsl(var(--green))]/50 text-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/10"
                            onClick={() => setScores((sc) => {
                              const next = { ...sc };
                              for (const key of Object.keys(next) as (keyof typeof sc)[]) {
                                const s = suggestedScores[key];
                                if (s !== null && s !== undefined) next[key] = s;
                              }
                              return next;
                            })}
                          >
                            <Zap className="h-3 w-3 mr-1" /> Apply all
                          </Button>
                        </div>
                      )}
                      <div className="grid lg:grid-cols-2 gap-6">
                        <div className="space-y-5">
                          {DOMAINS.map((d) => {
                            const score = (scores as any)[d.key];
                            const belowThreshold = score < SCORE_THRESHOLD;
                            const ghost = suggestedScores?.[d.key];
                            return (
                              <div key={d.key}>
                                <div className="flex items-center justify-between text-sm mb-2">
                                  <span className="font-semibold" style={{ color: d.hex }}>{d.label}</span>
                                  <div className="flex items-center gap-2">
                                    {ghost !== null && ghost !== undefined && ghost !== score && (
                                      <button
                                        className="text-xs text-[hsl(var(--green))] underline underline-offset-2 hover:no-underline"
                                        onClick={() => setScores((sc) => ({ ...sc, [d.key]: ghost }))}
                                        title="Apply suggested score"
                                      >
                                        suggested: {ghost}
                                      </button>
                                    )}
                                    <span className="font-bold tabular-nums text-base" style={{ color: d.hex }}>{score}</span>
                                  </div>
                                </div>
                                <Slider
                                  color={d.hex}
                                  value={[score]}
                                  onValueChange={([v]) => setScores((sc) => ({ ...sc, [d.key]: v }))}
                                  max={100}
                                  step={1}
                                />
                                <p className="text-xs text-muted-foreground mt-1">{d.description}</p>
                                {belowThreshold && (
                                  <div className="mt-2 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2">
                                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs text-amber-800 font-medium">
                                        This domain score is below the threshold. Consider issuing a Wellness Rx for {d.label}.
                                      </p>
                                      <Link href={`/rx/${id}?domain=${encodeURIComponent(d.label)}`}>
                                        <button className="mt-1 text-xs text-amber-700 underline underline-offset-2 hover:text-amber-900">
                                          Issue Wellness Rx for {d.label} →
                                        </button>
                                      </Link>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Live radar preview</p>
                          <WellnessRadar current={scores} previous={prevScores} />
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Last check-in: {pdata.checkins?.[0] ? fmtRelative(pdata.checkins[0].visitDate) : "never"}
                      </div>
                      {recentVisits.length > 0 && (
                        <div className="rounded-md border bg-teal/5 border-teal/20 p-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--green))] mb-2">
                            Wellness visits since last check-in ({recentVisits.length})
                          </p>
                          <div className="space-y-1.5">
                            {recentVisits.slice(0, 5).map((v) => (
                              <div key={v.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span className="font-medium text-navy truncate">{v.placeName}</span>
                                <span className="shrink-0">·</span>
                                <span className="shrink-0">{v.visitType}</span>
                              </div>
                            ))}
                            {recentVisits.length > 5 && (
                              <p className="text-xs text-muted-foreground">+ {recentVisits.length - 5} more</p>
                            )}
                          </div>
                        </div>
                      )}
                      <Button onClick={saveCheckin} disabled={savingCheckin} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
                        {savingCheckin ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Saving…</> : "Save check-in"}
                      </Button>
                    </div>
                  )}
                  {s.id === "step2" && (
                    <div className="space-y-2">
                      <p className="text-sm">Open <Link href={`/patients/${id}`} className="text-[hsl(var(--green))] underline">Cultural Lens</Link> to review with the patient, then mark complete.</p>
                      <div className="flex items-center gap-2">
                        <Checkbox id="s2" checked={!!steps.step2} onCheckedChange={(v) => setSteps((s) => ({ ...s, step2: !!v }))} />
                        <Label htmlFor="s2" className="cursor-pointer">Cultural context reviewed</Label>
                      </div>
                    </div>
                  )}
                  {s.id === "step3" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>Clinical notes <span className="text-xs text-muted-foreground">({notes.trim().length} chars{notes.trim().length < 20 ? ` — need ${20 - notes.trim().length} more to unlock Step 4` : ""})</span></Label>
                        <AutoSaveIndicator status={noteAutoStatus} />
                      </div>
                      <Textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Subjective, assessment, plan…" />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="gap-1.5 text-[#277458] border-[#277458]/30 hover:bg-[#277458]/5"
                        onClick={generateSoap}
                        disabled={generatingSoap}
                      >
                        {generatingSoap ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        {generatingSoap ? "Generating SOAP note…" : "Generate SOAP Note with Kel AI"}
                      </Button>
                      {aiSoap && (
                        <div className="rounded-xl border border-[#277458]/20 bg-[#277458]/5 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold text-[#277458] flex items-center gap-1.5">
                              <Sparkles className="h-3.5 w-3.5" /> AI-Generated SOAP Note
                            </p>
                            <p className="text-[10px] text-muted-foreground">Generated by Kel AI — reviewed by {pdata?.provider?.name ?? "Provider"}</p>
                          </div>
                          <div className="space-y-2 text-sm">
                            {[
                              { key: "subjective", label: "S — Subjective" },
                              { key: "objective", label: "O — Objective" },
                              { key: "assessment", label: "A — Assessment" },
                              { key: "plan", label: "P — Plan" },
                            ].map(({ key, label }) => (
                              aiSoap[key] && (
                                <div key={key}>
                                  <p className="text-xs font-semibold text-[#0A1628]">{label}</p>
                                  <p className="text-sm text-muted-foreground leading-relaxed">{aiSoap[key]}</p>
                                </div>
                              )
                            ))}
                          </div>
                          <Button
                            size="sm"
                            className="bg-[#277458] hover:bg-[#277458]/90 text-white text-xs"
                            onClick={() => {
                              const formatted = [
                                aiSoap.subjective && `S: ${aiSoap.subjective}`,
                                aiSoap.objective && `O: ${aiSoap.objective}`,
                                aiSoap.assessment && `A: ${aiSoap.assessment}`,
                                aiSoap.plan && `P: ${aiSoap.plan}`,
                              ].filter(Boolean).join("\n\n");
                              setNotes(formatted);
                              setAiSoap(null);
                              toast.success("SOAP note applied — please review before submitting.");
                            }}
                          >
                            Use this note
                          </Button>
                        </div>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <Checkbox id="s3" checked={!!steps.step3} onCheckedChange={(v) => setSteps((s) => ({ ...s, step3: !!v }))} />
                        <Label htmlFor="s3" className="cursor-pointer">Clinical discussion complete</Label>
                      </div>
                    </div>
                  )}
                  {s.id === "step4" && (
                    <div className="space-y-2">
                      {isLockedStep4 ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="text-sm text-muted-foreground cursor-not-allowed inline-flex items-center gap-1.5">
                              <Lock className="h-3.5 w-3.5" /> Complete clinical notes (Step 3) with at least 20 characters first.
                            </p>
                          </TooltipTrigger>
                          <TooltipContent>
                            Clinical notes must have at least 20 characters before updating the Care Plan.
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <>
                          <p className="text-sm">Update the <Link href={`/patients/${id}`} className="text-[hsl(var(--green))] underline">Care Plan</Link> if needed, then mark complete.</p>
                          <div className="flex items-center gap-2">
                            <Checkbox id="s4" checked={!!steps.step4} onCheckedChange={(v) => setSteps((s) => ({ ...s, step4: !!v }))} />
                            <Label htmlFor="s4" className="cursor-pointer">Care Plan reviewed/updated</Label>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  {s.id === "step5" && (
                    <div className="space-y-2">
                      <p className="text-sm">If a non-clinical service is indicated, <Link href={`/rx/${id}`} className="text-[hsl(var(--green))] underline">issue a Wellness Rx</Link>.</p>
                      <div className="flex items-center gap-2">
                        <Checkbox id="s5" checked={!!steps.step5} onCheckedChange={(v) => setSteps((s) => ({ ...s, step5: !!v }))} />
                        <Label htmlFor="s5" className="cursor-pointer">Considered / issued Wellness Rx</Label>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <p className="text-sm text-muted-foreground">
            {!safetyCheckConfirmed
              ? "Complete Step 0 Safety Check before submitting."
              : requiredDone
              ? safetyFlagged
                ? "⚠ Safety event logged — session will be submitted with documentation."
                : "All required steps complete."
              : "Complete required steps (1, 3, 4) to finish."}
          </p>
          <Button
            onClick={() => setConfirmSubmit(true)}
            disabled={!requiredDone || saving || !safetyCheckConfirmed}
            className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90"
          >
            {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" /> Finishing…</> : "Submit Session"}
          </Button>
        </div>
      </div>

      <AlertDialog open={confirmSubmit} onOpenChange={setConfirmSubmit}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit Session — are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will lock the session record for {pdata?.patient?.name}. Clinical notes, check-in scores, and step completions cannot be changed after submission. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={() => { setConfirmSubmit(false); completeSession(); }}
            >
              Yes, submit session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}

const CPT_OVERRIDES = [
  { value: "90792", label: "90792 — Psychiatric Diagnostic Evaluation ($280)" },
  { value: "99213", label: "99213 — Office Visit, Low Complexity ($90)" },
  { value: "99214", label: "99214 — Office Visit, Moderate Complexity ($140)" },
  { value: "99215", label: "99215 — Office Visit, High Complexity ($200)" },
  { value: "99492", label: "99492 — CoCM Initial Month ($240)" },
  { value: "99493", label: "99493 — CoCM Subsequent Month ($180)" },
];

function BillingSummary({ data, patientId, onContinue }: { data: any; patientId: string; onContinue: (result: SessionResult) => void }) {
  const suggestion = data.suggestion ?? {};
  const [selectedCode, setSelectedCode] = useState<string>(suggestion.primaryCode ?? "99214");
  const [showWhy, setShowWhy] = useState(false);
  const [saving, setSaving] = useState(false);
  const accepted = selectedCode === suggestion.primaryCode;

  const handleFinish = async () => {
    setSaving(true);
    try {
      await api("/billing/record", {
        method: "POST",
        body: JSON.stringify({
          patientId,
          primaryCptCode: selectedCode,
          addonCptCodes: suggestion.addonCodes?.map((a: any) => a.code) ?? [],
          modifiers: suggestion.modifiers ?? [],
          placeOfService: suggestion.placeOfService ?? "02",
          suggestedCode: suggestion.primaryCode,
          providerAcceptedSuggestion: accepted,
          estimatedReimbursement: suggestion.estimatedReimbursement,
          isTelehealth: data.context?.isTelehealth ?? true,
          isInitialVisit: data.context?.isInitialVisit ?? false,
          domainsUpdated: data.context?.domainsUpdated ?? 0,
          wellnessRxIssued: data.context?.wellnessRxIssued ?? false,
          culturalStressorsDocumented: data.context?.culturalStressorsDocumented ?? false,
          riskLevel: data.context?.riskLevel,
          cocmEnrolled: data.context?.cocmEnrolled ?? false,
        }),
      });
    } catch {
      // non-blocking
    } finally {
      setSaving(false);
    }
    onContinue({
      patientName: data.patientName,
      sessionDate: data.sessionDate,
      scores: data.scores,
      rxIssued: data.rxIssued,
      carePlanUpdated: data.carePlanUpdated,
      nextAppointment: data.nextAppointment,
    });
  };

  return (
    <div className="p-6 lg:p-8 max-w-2xl space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-10 w-10 rounded-full bg-[hsl(var(--green))]/10 flex items-center justify-center shrink-0">
          <DollarSign className="h-5 w-5 text-[hsl(var(--green))]" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-navy">Billing Summary</h2>
          <p className="text-sm text-muted-foreground">Review and confirm the suggested billing code before closing.</p>
        </div>
      </div>

      <Card className="border-[hsl(var(--green))]/30">
        <CardContent className="p-6 space-y-5">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Kel AI Suggested Code</p>
            <div className="flex items-center gap-3">
              <div className="text-3xl font-bold text-navy font-mono">{suggestion.primaryCode ?? "—"}</div>
              <Badge className="bg-[hsl(var(--green))] text-white text-xs">AI Suggested</Badge>
              <button
                onClick={() => setShowWhy(!showWhy)}
                className="ml-auto flex items-center gap-1 text-xs text-[hsl(var(--green))] hover:underline"
              >
                <Info className="h-3.5 w-3.5" /> Why this code?
              </button>
            </div>
            {showWhy && (
              <div className="mt-3 rounded-lg bg-[hsl(var(--green))]/5 border border-[hsl(var(--green))]/20 p-3 text-sm text-navy">
                <p className="font-medium mb-1">Reasoning</p>
                <p className="text-muted-foreground">{suggestion.reason}</p>
                {data.context && (
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <span className="text-muted-foreground">Initial visit: <strong>{data.context.isInitialVisit ? "Yes" : "No"}</strong></span>
                    <span className="text-muted-foreground">Risk level: <strong>{data.context.riskLevel ?? "low"}</strong></span>
                    <span className="text-muted-foreground">Domains below 60: <strong>{data.context.minScoreBelow60}</strong></span>
                    <span className="text-muted-foreground">CoCM enrolled: <strong>{data.context.cocmEnrolled ? "Yes" : "No"}</strong></span>
                  </div>
                )}
              </div>
            )}
          </div>

          {suggestion.addonCodes && suggestion.addonCodes.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Add-On Codes</p>
              <div className="space-y-2">
                {suggestion.addonCodes.map((addon: any) => (
                  <div key={addon.code} className="flex items-start gap-2 rounded-lg border bg-muted/30 px-3 py-2">
                    <Badge variant="outline" className="font-mono text-xs shrink-0 mt-0.5">{addon.code}</Badge>
                    <p className="text-xs text-muted-foreground">{addon.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {suggestion.modifiers && suggestion.modifiers.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Modifier:</span>
              {suggestion.modifiers.map((m: string) => (
                <Badge key={m} variant="secondary" className="font-mono">{m}</Badge>
              ))}
              <span className="text-xs text-muted-foreground">· POS: {suggestion.placeOfService}</span>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-lg border px-4 py-3 bg-muted/20">
            <DollarSign className="h-4 w-4 text-[hsl(var(--green))] shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Estimated reimbursement</p>
              <p className="text-sm font-bold text-navy">${((suggestion.estimatedReimbursement ?? 0) / 100).toFixed(2)}</p>
            </div>
          </div>

          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Provider Override</p>
            <Select value={selectedCode} onValueChange={setSelectedCode}>
              <SelectTrigger>
                <SelectValue placeholder="Select CPT code" />
              </SelectTrigger>
              <SelectContent>
                {CPT_OVERRIDES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!accepted && (
              <p className="text-xs text-amber-600 mt-1.5 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> Override recorded — AI suggested {suggestion.primaryCode}
              </p>
            )}
            {accepted && (
              <p className="text-xs text-[hsl(var(--green))] mt-1.5 flex items-center gap-1">
                <Check className="h-3 w-3" /> AI suggestion accepted
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">Billing codes are AI-generated suggestions. Verify against payer guidelines before submission.</p>

      <Button
        className="w-full bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90"
        onClick={handleFinish}
        disabled={saving}
      >
        {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</> : <>Confirm & View Session Summary <ChevronRight className="h-4 w-4 ml-1" /></>}
      </Button>
    </div>
  );
}

function SessionSummary({ result, patientId }: { result: SessionResult; patientId: string }) {
  const [, navigate] = useLocation();
  return (
    <div className="p-6 lg:p-8 max-w-2xl space-y-6">
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="bg-navy px-6 py-5 text-white">
          <div className="flex items-center gap-2 mb-1">
            <Check className="h-5 w-5 text-[hsl(var(--green))]" />
            <h2 className="text-lg font-bold">Session Complete</h2>
          </div>
          <p className="text-sm text-white/70">Visit with {result.patientName} · {result.sessionDate}</p>
        </div>
        <div className="p-6 space-y-5">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-3">Domain Scores</p>
            <div className="flex flex-wrap gap-2">
              {DOMAINS.map((d) => {
                const score = (result.scores as any)[d.key];
                return (
                  <div key={d.key} className="flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold text-white" style={{ backgroundColor: d.hex }}>
                    {d.label} <span className="opacity-90">{score}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <SummaryRow label="Wellness Rx issued" value={result.rxIssued ? "Yes" : "No"} positive={result.rxIssued} />
            <SummaryRow label="Care Plan updated" value={result.carePlanUpdated ? "Yes" : "No"} positive={result.carePlanUpdated} />
          </div>

          <div className="flex items-center gap-2 rounded-lg border px-4 py-3">
            <Calendar className="h-4 w-4 text-[hsl(var(--green))] shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Next appointment</p>
              <p className="text-sm font-medium text-navy">{result.nextAppointment ?? "None scheduled"}</p>
            </div>
          </div>
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <Button
            variant="outline"
            onClick={() => window.print()}
            className="flex items-center gap-2"
          >
            <Printer className="h-4 w-4" /> Print Summary
          </Button>
          <Button
            className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90"
            onClick={() => navigate(`/patients/${patientId}`)}
          >
            Back to patient record
          </Button>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, positive }: { label: string; value: string; positive: boolean }) {
  return (
    <div className="rounded-lg border px-4 py-3">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <Badge className={positive ? "bg-[hsl(var(--green))] text-white" : "bg-muted text-muted-foreground"}>
        {value}
      </Badge>
    </div>
  );
}
