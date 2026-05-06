import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Loader2, AlertTriangle, Phone, CheckCircle2, ShieldCheck, FileText, Brain, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

// ── PHQ-9 Questions ───────────────────────────────────────────────────────────
const PHQ9_QUESTIONS = [
  "Little interest or pleasure in doing things",
  "Feeling down, depressed, or hopeless",
  "Trouble falling or staying asleep, or sleeping too much",
  "Feeling tired or having little energy",
  "Poor appetite or overeating",
  "Feeling bad about yourself — or that you are a failure or have let yourself or your family down",
  "Trouble concentrating on things, such as reading or watching television",
  "Moving or speaking so slowly that others could notice. Or being so fidgety or restless you've been moving more than usual",
  "Thoughts that you would be better off dead, or of hurting yourself in some way",
];

const FREQ_OPTIONS = [
  { value: 0, label: "Not at all" },
  { value: 1, label: "Several days" },
  { value: 2, label: "More than half the days" },
  { value: 3, label: "Nearly every day" },
];

// ── GAD-7 Questions ───────────────────────────────────────────────────────────
const GAD7_QUESTIONS = [
  "Feeling nervous, anxious, or on edge",
  "Not being able to stop or control worrying",
  "Worrying too much about different things",
  "Trouble relaxing",
  "Being so restless that it is hard to sit still",
  "Becoming easily annoyed or irritable",
  "Feeling afraid, as if something awful might happen",
];

// ── Columbia C-SSRS Questions ─────────────────────────────────────────────────
const COLUMBIA_QUESTIONS = [
  "In the past month, have you wished you were dead or wished you could go to sleep and not wake up?",
  "In the past month, have you had any actual thoughts of killing yourself?",
  "In the past month, have you been thinking about how you might do this?",
  "In the past month, have you had these thoughts and had some intention of acting on them?",
  "In the past month, have you started to work out or worked out the details of how to kill yourself? Do you intend to carry out this plan?",
  "In the past 3 months, have you done anything, started to do anything, or prepared to do anything to end your life?",
];

const DIFFICULTY_OPTIONS = [
  "Not difficult at all",
  "Somewhat difficult",
  "Very difficult",
  "Extremely difficult",
];

// ── Crisis Screen ─────────────────────────────────────────────────────────────
function CrisisScreen() {
  return (
    <div className="fixed inset-0 z-[100] bg-[#0A1628] flex items-center justify-center p-6">
      <div className="max-w-lg w-full text-center space-y-6">
        <div className="h-20 w-20 rounded-full bg-red-600/20 flex items-center justify-center mx-auto">
          <AlertTriangle className="h-10 w-10 text-red-400" />
        </div>
        <div className="space-y-3">
          <h1 className="text-2xl font-bold text-white leading-tight">
            Based on your responses, we are concerned about your immediate safety.
          </h1>
          <p className="text-base text-white/80 leading-relaxed">
            Please call 911 or go to your nearest emergency room right now if you are in immediate danger.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href="tel:988"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-lg px-8 py-4 transition-colors"
          >
            <Phone className="h-5 w-5" /> Call 988 Now
          </a>
          <a
            href="tel:911"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-lg px-8 py-4 transition-colors border border-white/20"
          >
            <Phone className="h-5 w-5" /> Call 911 Now
          </a>
        </div>
        <p className="text-sm text-white/60 leading-relaxed max-w-md mx-auto">
          When you are safe and ready, a Kel Health provider will contact you to schedule a safe telehealth intake.
        </p>
      </div>
    </div>
  );
}

// ── Consent Step ──────────────────────────────────────────────────────────────
function ConsentStep({ providerName, onComplete }: { providerName: string; onComplete: () => void }) {
  const [signature, setSignature] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  const submit = async () => {
    if (!signature.trim() || signature.trim().split(" ").length < 2) return;
    setSubmitting(true);
    try {
      await api("/intake/consent", { method: "POST", body: JSON.stringify({ signature: signature.trim() }) });
      onComplete();
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-10 w-10 rounded-xl bg-[#277458]/10 flex items-center justify-center shrink-0">
          <FileText className="h-5 w-5 text-[#277458]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#0A1628]">Consent to Treatment</h2>
          <p className="text-sm text-muted-foreground">Please read and sign before your appointment</p>
        </div>
      </div>

      <div className="rounded-xl border bg-muted/30 p-4 space-y-4 text-sm text-[#0A1628] leading-relaxed max-h-64 overflow-y-auto">
        <div>
          <p className="font-semibold">Practice</p>
          <p>Kel Health &amp; Wellness Med Corp</p>
        </div>
        <div>
          <p className="font-semibold">Provider</p>
          <p>{providerName}</p>
        </div>
        <div>
          <p className="font-semibold">Services Consented To</p>
          <p>Psychiatric evaluation, medication management, therapy, and telehealth services.</p>
        </div>
        <div>
          <p className="font-semibold">Telehealth Consent</p>
          <p>I understand that services may be delivered via video or telephone, and I consent to receiving care through these modalities.</p>
        </div>
        <div>
          <p className="font-semibold">Patient Rights &amp; Responsibilities</p>
          <p>I have the right to receive safe, respectful care. I am responsible for providing accurate information about my health and following the agreed care plan.</p>
        </div>
        <div>
          <p className="font-semibold">HIPAA Notice</p>
          <p>My health information will be used to provide treatment and may be shared with other providers involved in my care. It will not be shared with third parties without my consent except as required by law.</p>
        </div>
        <div>
          <p className="font-semibold text-red-700">Emergency Protocol</p>
          <p>I acknowledge that this platform is NOT for emergencies. In case of a mental health emergency, I will call 911 or 988, or go to my nearest emergency room.</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="sig">
            Digital Signature — Type your full name to sign <span className="text-red-500">*</span>
          </Label>
          <Input
            id="sig"
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
            placeholder="First Last"
            className="font-medium"
          />
          <p className="text-xs text-muted-foreground">Date: {today} · Form version 1.0</p>
        </div>
        <Button
          className="w-full bg-[#277458] hover:bg-[#277458]/90"
          disabled={signature.trim().split(" ").length < 2 || submitting}
          onClick={submit}
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
          I Agree &amp; Sign
        </Button>
      </div>
    </div>
  );
}

// ── Columbia Step ─────────────────────────────────────────────────────────────
function ColumbiaStep({ onChange }: { onChange: (responses: boolean[]) => void }) {
  const [responses, setResponses] = useState<(boolean | null)[]>(Array(6).fill(null));

  const set = (i: number, val: boolean) => {
    const next = [...responses];
    next[i] = val;
    setResponses(next);
    if (next.every((v) => v !== null)) onChange(next as boolean[]);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
          <Brain className="h-5 w-5 text-blue-600" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#0A1628]">Safety Screening</h2>
          <p className="text-sm text-muted-foreground">Columbia Suicide Severity Rating Scale (C-SSRS)</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">
        These questions help us understand your current state so we can provide the best support. Please answer honestly — your responses are reviewed by your provider.
      </p>
      <div className="space-y-4">
        {COLUMBIA_QUESTIONS.map((q, i) => (
          <div key={i} className="rounded-lg border bg-white p-4 space-y-3">
            <p className="text-sm font-medium text-[#0A1628] leading-relaxed">
              <span className="text-muted-foreground mr-1.5">Q{i + 1}.</span>{q}
            </p>
            <div className="flex gap-3">
              {[true, false].map((val) => (
                <button
                  key={String(val)}
                  onClick={() => set(i, val)}
                  className={cn(
                    "flex-1 rounded-lg border-2 py-2 text-sm font-semibold transition-colors",
                    responses[i] === val
                      ? val
                        ? "border-red-500 bg-red-50 text-red-700"
                        : "border-[#277458] bg-[#277458]/5 text-[#277458]"
                      : "border-muted hover:border-muted-foreground/50 text-muted-foreground"
                  )}
                >
                  {val ? "Yes" : "No"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Likert Scale Question ─────────────────────────────────────────────────────
function LikertQuestion({
  index, text, value, onChange,
}: { index: number; text: string; value: number | null; onChange: (v: number) => void }) {
  return (
    <div className="rounded-lg border bg-white p-4 space-y-3">
      <p className="text-sm font-medium text-[#0A1628] leading-relaxed">
        <span className="text-muted-foreground mr-1.5">{index + 1}.</span>{text}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {FREQ_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              "rounded-lg border-2 py-2 px-1 text-xs font-medium transition-colors text-center",
              value === opt.value
                ? "border-[#277458] bg-[#277458]/5 text-[#277458]"
                : "border-muted hover:border-muted-foreground/50 text-muted-foreground"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── PHQ-9 Step ────────────────────────────────────────────────────────────────
function Phq9Step({ onChange }: { onChange: (responses: number[]) => void }) {
  const [responses, setResponses] = useState<(number | null)[]>(Array(9).fill(null));
  const [difficulty, setDifficulty] = useState<string | null>(null);

  const set = (i: number, val: number) => {
    const next = [...responses];
    next[i] = val;
    setResponses(next);
    if (next.every((v) => v !== null) && difficulty !== null) onChange(next as number[]);
  };

  const setDiff = (val: string) => {
    setDifficulty(val);
    if (responses.every((v) => v !== null)) onChange(responses as number[]);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
          <Heart className="h-5 w-5 text-purple-600" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#0A1628]">Depression Screening</h2>
          <p className="text-sm text-muted-foreground">PHQ-9 — Over the past 2 weeks, how often have you been bothered by:</p>
        </div>
      </div>
      <div className="space-y-3">
        {PHQ9_QUESTIONS.map((q, i) => (
          <LikertQuestion key={i} index={i} text={q} value={responses[i]} onChange={(v) => set(i, v)} />
        ))}
        <div className="rounded-lg border bg-white p-4 space-y-3">
          <p className="text-sm font-medium text-[#0A1628]">
            If you checked off any problems, how difficult have these made it for you to do your work, take care of things at home, or get along with other people?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DIFFICULTY_OPTIONS.map((opt) => (
              <button
                key={opt}
                onClick={() => setDiff(opt)}
                className={cn(
                  "rounded-lg border-2 py-2 px-2 text-xs font-medium transition-colors text-center",
                  difficulty === opt
                    ? "border-[#277458] bg-[#277458]/5 text-[#277458]"
                    : "border-muted hover:border-muted-foreground/50 text-muted-foreground"
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── GAD-7 Step ────────────────────────────────────────────────────────────────
function Gad7Step({ onChange }: { onChange: (responses: number[]) => void }) {
  const [responses, setResponses] = useState<(number | null)[]>(Array(7).fill(null));
  const [difficulty, setDifficulty] = useState<string | null>(null);

  const set = (i: number, val: number) => {
    const next = [...responses];
    next[i] = val;
    setResponses(next);
    if (next.every((v) => v !== null) && difficulty !== null) onChange(next as number[]);
  };

  const setDiff = (val: string) => {
    setDifficulty(val);
    if (responses.every((v) => v !== null)) onChange(responses as number[]);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
          <Brain className="h-5 w-5 text-amber-600" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#0A1628]">Anxiety Screening</h2>
          <p className="text-sm text-muted-foreground">GAD-7 — Over the past 2 weeks, how often have you been bothered by:</p>
        </div>
      </div>
      <div className="space-y-3">
        {GAD7_QUESTIONS.map((q, i) => (
          <LikertQuestion key={i} index={i} text={q} value={responses[i]} onChange={(v) => set(i, v)} />
        ))}
        <div className="rounded-lg border bg-white p-4 space-y-3">
          <p className="text-sm font-medium text-[#0A1628]">
            If you checked off any problems, how difficult have these made it for you to do things like take care of things at home, do your job, or get along with other people?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DIFFICULTY_OPTIONS.map((opt) => (
              <button
                key={opt}
                onClick={() => setDiff(opt)}
                className={cn(
                  "rounded-lg border-2 py-2 px-2 text-xs font-medium transition-colors text-center",
                  difficulty === opt
                    ? "border-[#277458] bg-[#277458]/5 text-[#277458]"
                    : "border-muted hover:border-muted-foreground/50 text-muted-foreground"
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Step header labels ────────────────────────────────────────────────────────
const STEPS = [
  { id: "consent", label: "Consent", icon: ShieldCheck },
  { id: "columbia", label: "Safety", icon: Brain },
  { id: "phq9", label: "Depression", icon: Heart },
  { id: "gad7", label: "Anxiety", icon: Brain },
];

// ── Main IntakeFlow ───────────────────────────────────────────────────────────
export function IntakeFlow({
  providerName,
  providerId,
  onComplete,
}: {
  providerName: string;
  providerId?: string;
  onComplete: () => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [columbiaResponses, setColumbiaResponses] = useState<boolean[] | null>(null);
  const [phq9Responses, setPhq9Responses] = useState<number[] | null>(null);
  const [gad7Responses, setGad7Responses] = useState<number[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [crisisBlocked, setCrisisBlocked] = useState(false);

  const canAdvance = () => {
    if (stepIdx === 0) return true; // consent handled by its own button
    if (stepIdx === 1) return columbiaResponses !== null;
    if (stepIdx === 2) return phq9Responses !== null;
    if (stepIdx === 3) return gad7Responses !== null;
    return false;
  };

  const handleNext = () => setStepIdx((i) => i + 1);

  const handleSubmit = async () => {
    if (!columbiaResponses || !phq9Responses || !gad7Responses) return;
    setSubmitting(true);
    try {
      const result = await api<any>("/intake/screening", {
        method: "POST",
        body: JSON.stringify({
          columbiaResponses,
          phq9Responses,
          gad7Responses,
          providerId: providerId ?? undefined,
        }),
      });
      if (result.blocked) {
        setCrisisBlocked(true);
      } else {
        onComplete();
      }
    } catch {
      setSubmitting(false);
    }
  };

  if (crisisBlocked) return <CrisisScreen />;

  const progress = ((stepIdx) / (STEPS.length)) * 100;

  return (
    <div className="fixed inset-0 z-[80] bg-[#FAFAF8] overflow-y-auto">
      <div className="max-w-xl mx-auto px-4 py-6 pb-32">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <div className="h-7 w-7 rounded-md bg-[#277458] flex items-center justify-center">
              <span className="text-white font-bold text-sm" style={{ fontFamily: "var(--font-serif)" }}>K</span>
            </div>
            <span className="text-sm font-medium text-[#0A1628]">Kel Health — Patient Intake</span>
          </div>
          <p className="text-xs text-muted-foreground">Required before your first appointment · All responses are confidential</p>
        </div>

        {/* Progress */}
        <div className="mb-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Step {stepIdx + 1} of {STEPS.length}</span>
            <span>{STEPS[stepIdx]?.label}</span>
          </div>
          <Progress value={progress} className="h-1.5" />
          <div className="flex justify-between">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex flex-col items-center gap-1">
                <div className={cn(
                  "h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
                  i < stepIdx ? "bg-[#277458] text-white" : i === stepIdx ? "bg-[#0A1628] text-white" : "bg-muted text-muted-foreground"
                )}>
                  {i < stepIdx ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                </div>
                <span className={cn("text-[9px] font-medium", i <= stepIdx ? "text-[#0A1628]" : "text-muted-foreground")}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Step content */}
        <Card className="shadow-sm">
          <CardContent className="p-5">
            {stepIdx === 0 && <ConsentStep providerName={providerName} onComplete={handleNext} />}
            {stepIdx === 1 && <ColumbiaStep onChange={setColumbiaResponses} />}
            {stepIdx === 2 && <Phq9Step onChange={setPhq9Responses} />}
            {stepIdx === 3 && <Gad7Step onChange={setGad7Responses} />}
          </CardContent>
        </Card>

        {/* Navigation — skip for consent (has its own button) */}
        {stepIdx > 0 && (
          <div className="mt-4 space-y-2">
            {stepIdx < STEPS.length - 1 ? (
              <Button
                className="w-full bg-[#277458] hover:bg-[#277458]/90"
                disabled={!canAdvance()}
                onClick={handleNext}
              >
                Continue
              </Button>
            ) : (
              <Button
                className="w-full bg-[#277458] hover:bg-[#277458]/90"
                disabled={!canAdvance() || submitting}
                onClick={handleSubmit}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {submitting ? "Submitting…" : "Complete Intake & Proceed to Booking"}
              </Button>
            )}
            {stepIdx > 1 && (
              <Button variant="ghost" className="w-full text-sm text-muted-foreground" onClick={() => setStepIdx((i) => i - 1)}>
                Back
              </Button>
            )}
            <p className="text-[10px] text-muted-foreground text-center">
              Your responses are confidential and visible only to your assigned provider.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
