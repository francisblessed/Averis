import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Loader2, ClipboardList, CheckCircle2, Clock, AlertTriangle,
  User, Pill, Heart, Beaker, Users, Globe, ShieldCheck, ChevronDown, ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/sonner";

const GREEN = "#277458";
const NAVY = "#0A1628";

// ── Helpers ───────────────────────────────────────────────────────────────────
function Section({ icon: Icon, title, children, defaultOpen = true }: {
  icon: React.ElementType; title: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card className="shadow-sm">
      <CardHeader
        className="cursor-pointer py-3 px-4"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-[#277458]" />
            <CardTitle className="text-base text-[#0A1628]">{title}</CardTitle>
          </div>
          {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </CardHeader>
      {open && <CardContent className="px-4 pb-4 pt-0 space-y-3 text-sm">{children}</CardContent>}
    </Card>
  );
}

function Row({ label, value }: { label: string; value?: string | number | boolean | null }) {
  if (value === undefined || value === null || value === "") return null;
  const display =
    typeof value === "boolean" ? (value ? "Yes" : "No") : String(value);
  return (
    <div className="flex gap-2">
      <span className="text-muted-foreground min-w-[160px] shrink-0">{label}</span>
      <span className="text-[#0A1628] font-medium">{display}</span>
    </div>
  );
}

function Chips({ label, items }: { label: string; items?: string[] | null }) {
  if (!items?.length) return null;
  return (
    <div className="space-y-1">
      <p className="text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((i) => (
          <Badge key={i} className="bg-[#277458]/10 text-[#277458] border-0 font-normal text-xs">{i}</Badge>
        ))}
      </div>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export function PatientHistoryTab({ patientId }: { patientId: string }) {
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<any>(null);
  const [marking, setMarking] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api(`/patients/${patientId}/history`);
      setForm(data.form ?? null);
    } catch {
      setForm(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [patientId]);

  const markReviewed = async () => {
    setMarking(true);
    try {
      await api(`/patients/${patientId}/history/review`, { method: "PUT" });
      await load();
      toast.success("History form marked as reviewed.");
    } catch {
      toast.error("Could not mark as reviewed.");
    } finally {
      setMarking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-8">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading patient history form…
      </div>
    );
  }

  if (!form) {
    return (
      <div className="py-12 text-center space-y-3">
        <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mx-auto">
          <ClipboardList className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground text-sm">No patient history form submitted yet.</p>
        <p className="text-xs text-muted-foreground">The patient is prompted to complete this after booking.</p>
      </div>
    );
  }

  const isComplete = form.status === "completed";
  const isReviewed = !!form.reviewed_at;

  const symptoms: { name: string; severity: number }[] = Array.isArray(form.symptoms) ? form.symptoms : [];
  const medicalConditions: string[] = Array.isArray(form.medical_conditions) ? form.medical_conditions : [];
  const prevTreatmentTypes: string[] = Array.isArray(form.previous_treatment_types) ? form.previous_treatment_types : [];
  const prevDiagnoses: string[] = Array.isArray(form.previous_diagnoses) ? form.previous_diagnoses : [];
  const otherSubstances: string[] = Array.isArray(form.other_substances) ? form.other_substances : [];
  const famMental: string[] = Array.isArray(form.family_mental_health) ? form.family_mental_health : [];
  const famMedical: string[] = Array.isArray(form.family_medical) ? form.family_medical : [];

  return (
    <div className="space-y-4 max-w-3xl">
      {/* Status bar */}
      <div className={cn("flex items-center justify-between rounded-xl p-4 border-2",
        isComplete ? "bg-green-50 border-green-200" : "bg-amber-50 border-amber-200")}>
        <div className="flex items-center gap-2">
          {isComplete
            ? <CheckCircle2 className="h-5 w-5 text-green-600" />
            : <Clock className="h-5 w-5 text-amber-500" />}
          <div>
            <p className="text-sm font-bold text-[#0A1628]">
              {isComplete ? "Patient history form completed" : "Form in progress"}
            </p>
            <p className="text-xs text-muted-foreground">
              {isComplete
                ? `Submitted ${new Date(form.completed_at).toLocaleDateString("en-US", { dateStyle: "long" })}`
                : `Started ${new Date(form.created_at).toLocaleDateString("en-US", { dateStyle: "long" })} · Last saved ${new Date(form.updated_at).toLocaleDateString()}`}
            </p>
          </div>
        </div>
        {isComplete && !isReviewed && (
          <Button size="sm" className="bg-[#277458] hover:bg-[#277458]/90 gap-1.5 text-xs" onClick={markReviewed} disabled={marking}>
            {marking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            Mark reviewed
          </Button>
        )}
        {isReviewed && (
          <Badge className="bg-[#277458]/10 text-[#277458] border-0 gap-1 text-xs">
            <CheckCircle2 className="h-3 w-3" /> Reviewed {new Date(form.reviewed_at).toLocaleDateString()}
          </Badge>
        )}
      </div>

      {/* Clinical alert — suicide attempt or self-harm */}
      {(form.suicide_attempt || form.self_harm) && (
        <div className="flex items-start gap-3 rounded-xl border-2 border-red-200 bg-red-50 p-4">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-red-800">Clinical safety flags</p>
            <ul className="text-xs text-red-700 space-y-0.5 list-disc list-inside">
              {form.suicide_attempt && <li>Reports history of suicide attempt{form.suicide_attempt_year ? ` (~${form.suicide_attempt_year})` : ""}</li>}
              {form.self_harm && <li>Reports history of non-suicidal self-harm</li>}
            </ul>
          </div>
        </div>
      )}

      {/* Section 1 — Reason for Visit */}
      <Section icon={ClipboardList} title="Reason for Visit">
        {form.reason_for_visit && (
          <div>
            <p className="text-muted-foreground mb-1">Chief complaint</p>
            <p className="text-[#0A1628] leading-relaxed bg-muted/40 rounded-lg px-3 py-2">{form.reason_for_visit}</p>
          </div>
        )}
        <Row label="Duration" value={form.duration_of_issue} />
        {form.what_changed_recently && (
          <div>
            <p className="text-muted-foreground mb-1">What prompted seeking help now</p>
            <p className="text-[#0A1628] leading-relaxed bg-muted/40 rounded-lg px-3 py-2">{form.what_changed_recently}</p>
          </div>
        )}
        {form.treatment_goals && (
          <div>
            <p className="text-muted-foreground mb-1">Treatment goals</p>
            <p className="text-[#0A1628] leading-relaxed bg-muted/40 rounded-lg px-3 py-2">{form.treatment_goals}</p>
          </div>
        )}
      </Section>

      {/* Section 2 — Symptoms */}
      {symptoms.length > 0 && (
        <Section icon={Heart} title="Current Symptoms">
          <div className="space-y-2">
            {symptoms.map((s) => (
              <div key={s.name} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <span className="text-[#0A1628]">{s.name}</span>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-24 bg-muted rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full", s.severity >= 8 ? "bg-red-500" : s.severity >= 5 ? "bg-amber-500" : "bg-green-500")}
                      style={{ width: `${(s.severity / 10) * 100}%` }} />
                  </div>
                  <Badge className={cn("text-xs border-0 font-semibold min-w-[36px] justify-center",
                    s.severity >= 8 ? "bg-red-100 text-red-700" : s.severity >= 5 ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700")}>
                    {s.severity}/10
                  </Badge>
                </div>
              </div>
            ))}
            {form.symptoms_other && <Row label="Other symptoms" value={form.symptoms_other} />}
          </div>
        </Section>
      )}

      {/* Section 3 — Psychiatric History */}
      <Section icon={ClipboardList} title="Psychiatric History">
        <Row label="Prior mental health treatment" value={form.previous_treatment} />
        <Chips label="Treatment types received" items={prevTreatmentTypes} />
        <Chips label="Previous diagnoses" items={prevDiagnoses} />
        {form.previous_medications && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5">
            <p className="text-amber-800 text-xs font-semibold mb-1 flex items-center gap-1">
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>
              Previous medications
            </p>
            <p className="text-[#0A1628] leading-relaxed text-sm">{form.previous_medications}</p>
          </div>
        )}
        {form.hospitalized && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 space-y-1.5">
            <p className="text-amber-800 text-xs font-semibold flex items-center gap-1">
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>
              Psychiatric hospitalization — clinically significant
            </p>
            <Row label="Number of hospitalizations" value={form.hospitalization_count} />
            <Row label="Most recent year" value={form.hospitalization_recent_year} />
          </div>
        )}
        {!form.hospitalized && <Row label="Psychiatric hospitalization" value={form.hospitalized} />}
        <Row label="Suicide attempt history" value={form.suicide_attempt} />
        {form.suicide_attempt && (
          <>
            <Row label="Approximate year" value={form.suicide_attempt_year} />
            <Row label="Treatment received after" value={form.suicide_attempt_treatment} />
          </>
        )}
        <Row label="Self-harm history" value={form.self_harm} />
      </Section>

      {/* Section 4 — Medications */}
      <Section icon={Pill} title="Current Medications">
        {form.current_medications
          ? <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5">
              <p className="text-amber-800 text-xs font-semibold mb-1.5 flex items-center gap-1">
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>
                Active medications — review for interactions
              </p>
              <p className="text-[#0A1628] leading-relaxed text-sm">{form.current_medications}</p>
            </div>
          : <p className="text-muted-foreground text-sm">No current medications reported.</p>}
        {form.medication_allergies && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5">
            <p className="text-amber-800 text-xs font-semibold mb-1">Medication allergies</p>
            <p className="text-sm text-[#0A1628]">{form.medication_allergies}</p>
          </div>
        )}
        <Row label="Supplements / OTC" value={form.supplements} />
      </Section>

      {/* Section 5 — Medical History */}
      <Section icon={Heart} title="Medical History">
        <Chips label="Medical conditions" items={medicalConditions} />
        <Row label="Recent hospitalizations / surgeries" value={form.recent_hospitalizations} />
        <Row label="Last physical exam" value={form.last_physical} />
        <Row label="Primary care provider" value={form.pcp_name} />
      </Section>

      {/* Section 6 — Substance Use */}
      <Section icon={Beaker} title="Substance Use">
        {/* Clinically significant substance use — yellow highlight */}
        {(
          form.alcohol_use === "regularly" || form.alcohol_use === "daily" ||
          form.cannabis_use === "regularly" || form.cannabis_use === "daily" ||
          form.prescription_misuse === "regularly" ||
          (otherSubstances.length > 0) ||
          form.substance_treatment
        ) && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 mb-2">
            <p className="text-amber-800 text-xs font-semibold mb-2 flex items-center gap-1">
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>
              Clinically significant substance use reported
            </p>
            <div className="space-y-1 text-sm">
              {(form.alcohol_use === "regularly" || form.alcohol_use === "daily") && (
                <p><span className="text-muted-foreground">Alcohol:</span> <span className="text-[#0A1628] font-medium capitalize">{form.alcohol_use}{form.alcohol_drinks_per_week ? ` · ${form.alcohol_drinks_per_week} drinks/week` : ""}</span></p>
              )}
              {(form.cannabis_use === "regularly" || form.cannabis_use === "daily") && (
                <p><span className="text-muted-foreground">Cannabis:</span> <span className="text-[#0A1628] font-medium capitalize">{form.cannabis_use}</span></p>
              )}
              {form.prescription_misuse === "regularly" && (
                <p><span className="text-muted-foreground">Prescription misuse:</span> <span className="text-[#0A1628] font-medium">Regularly</span></p>
              )}
              {otherSubstances.length > 0 && (
                <p><span className="text-muted-foreground">Other substances:</span> <span className="text-[#0A1628] font-medium">{otherSubstances.join(", ")}</span></p>
              )}
              {form.substance_treatment && (
                <p><span className="text-muted-foreground">Prior treatment:</span> <span className="text-[#0A1628] font-medium">{form.substance_treatment_detail || "Yes"}</span></p>
              )}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
          <Row label="Alcohol" value={form.alcohol_use} />
          {form.alcohol_drinks_per_week != null && <Row label="Drinks/week" value={form.alcohol_drinks_per_week} />}
          <Row label="Cannabis" value={form.cannabis_use} />
          <Row label="Tobacco / Nicotine" value={form.tobacco_use} />
          <Row label="Prescription misuse" value={form.prescription_misuse} />
        </div>
        <Chips label="Other substances" items={otherSubstances} />
        <Row label="Prior substance use treatment" value={form.substance_treatment} />
        {form.substance_treatment && <Row label="Treatment detail" value={form.substance_treatment_detail} />}
      </Section>

      {/* Section 7 — Family History */}
      <Section icon={Users} title="Family History">
        <Chips label="Mental health conditions in family" items={famMental} />
        <Chips label="Medical conditions in family" items={famMedical} />
      </Section>

      {/* Section 8 — Social & Cultural */}
      <Section icon={Globe} title="Social & Cultural Background">
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
          <Row label="Living situation" value={form.living_situation} />
          <Row label="Employment status" value={form.employment_status} />
          <Row label="Education level" value={form.education_level} />
          <Row label="Primary language" value={form.primary_language} />
          <Row label="Sexual orientation" value={form.sexual_orientation} />
          <Row label="Gender identity" value={form.gender_identity} />
          <Row label="Immigration history" value={form.immigration_history} />
          <Row label="Has children" value={form.has_children} />
          {form.has_children && <Row label="Children info" value={form.children_info} />}
        </div>
        <Row label="Cultural background" value={form.cultural_background} />
        <Row label="Faith / spiritual tradition" value={form.faith_tradition} />
        <Row label="Primary support system" value={form.support_system} />
      </Section>

      {/* Section 9 — Telehealth Safety */}
      <Section icon={ShieldCheck} title="Telehealth Safety">
        <Row label="Has private space for sessions" value={form.has_private_space} />
        <Row label="Home interference risk" value={form.home_interference} />
        <Row label="Has reliable tech" value={form.has_reliable_tech} />
        {form.safety_plan && (
          <div>
            <p className="text-muted-foreground mb-1">Emergency safety plan</p>
            <p className="text-[#0A1628] leading-relaxed bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{form.safety_plan}</p>
          </div>
        )}
        <div className="rounded-lg bg-[#277458]/5 border border-[#277458]/20 px-3 py-2.5 space-y-1.5">
          <p className="text-xs font-bold text-[#0A1628]">Emergency Contact</p>
          <Row label="Name" value={form.emergency_contact_name} />
          <Row label="Phone" value={form.emergency_contact_phone} />
          <Row label="Relationship" value={form.emergency_contact_relationship} />
        </div>
      </Section>
    </div>
  );
}
