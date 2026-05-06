import { useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, CheckCircle2, ChevronRight, ChevronLeft, ClipboardList, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/sonner";

// ── Types ─────────────────────────────────────────────────────────────────────
type Symptom = { name: string; severity: number };

interface FormState {
  // S1
  reasonForVisit: string;
  durationOfIssue: string;
  whatChangedRecently: string;
  treatmentGoals: string;
  // S2
  symptoms: Symptom[];
  symptomsOther: string;
  // S3
  previousTreatment: boolean | null;
  previousTreatmentTypes: string[];
  previousDiagnoses: string[];
  previousMedications: string;
  hospitalized: boolean | null;
  hospitalizationCount: string;
  hospitalizationRecentYear: string;
  suicideAttempt: boolean | null;
  suicideAttemptYear: string;
  suicideAttemptMethod: string;
  suicideAttemptTreatment: string;
  selfHarm: boolean | null;
  // S4
  currentMedications: string;
  medicationAllergies: string;
  supplements: string;
  // S5
  medicalConditions: string[];
  recentHospitalizations: string;
  lastPhysical: string;
  pcpName: string;
  // S6
  alcoholUse: string;
  alcoholDrinksPerWeek: string;
  cannabisUse: string;
  tobaccoUse: string;
  prescriptionMisuse: string;
  otherSubstances: string[];
  substanceTreatment: boolean | null;
  substanceTreatmentDetail: string;
  // S7
  familyMentalHealth: string[];
  familyMedical: string[];
  // S8
  livingSituation: string;
  employmentStatus: string;
  educationLevel: string;
  primaryLanguage: string;
  culturalBackground: string;
  faithTradition: string;
  immigrationHistory: string;
  sexualOrientation: string;
  genderIdentity: string;
  hasChildren: boolean | null;
  childrenInfo: string;
  supportSystem: string;
  // S9
  hasPrivateSpace: string;
  homeInterference: boolean | null;
  hasReliableTech: boolean | null;
  safetyPlan: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelationship: string;
}

const EMPTY: FormState = {
  reasonForVisit: "", durationOfIssue: "", whatChangedRecently: "", treatmentGoals: "",
  symptoms: [], symptomsOther: "",
  previousTreatment: null, previousTreatmentTypes: [], previousDiagnoses: [],
  previousMedications: "", hospitalized: null, hospitalizationCount: "",
  hospitalizationRecentYear: "", suicideAttempt: null, suicideAttemptYear: "",
  suicideAttemptMethod: "", suicideAttemptTreatment: "", selfHarm: null,
  currentMedications: "", medicationAllergies: "", supplements: "",
  medicalConditions: [], recentHospitalizations: "", lastPhysical: "", pcpName: "",
  alcoholUse: "", alcoholDrinksPerWeek: "", cannabisUse: "", tobaccoUse: "",
  prescriptionMisuse: "", otherSubstances: [], substanceTreatment: null, substanceTreatmentDetail: "",
  familyMentalHealth: [], familyMedical: [],
  livingSituation: "", employmentStatus: "", educationLevel: "", primaryLanguage: "",
  culturalBackground: "", faithTradition: "", immigrationHistory: "",
  sexualOrientation: "", genderIdentity: "", hasChildren: null, childrenInfo: "", supportSystem: "",
  hasPrivateSpace: "", homeInterference: null, hasReliableTech: null,
  safetyPlan: "", emergencyContactName: "", emergencyContactPhone: "", emergencyContactRelationship: "",
};

const SECTIONS = [
  "Reason for Visit", "Current Symptoms", "Psychiatric History",
  "Current Medications", "Medical History", "Substance Use",
  "Family History", "Social & Cultural", "Telehealth Safety",
];

// ── Shared helpers ────────────────────────────────────────────────────────────
function SectionHeader({ title, subtitle, note }: { title: string; subtitle?: string; note?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-bold text-[#0A1628]">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
      {note && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-blue-50 border border-blue-200 px-3 py-2.5">
          <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-800">{note}</p>
        </div>
      )}
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </Label>
      {children}
    </div>
  );
}

function YesNo({ value, onChange }: { value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div className="flex gap-3">
      {[true, false].map((v) => (
        <button key={String(v)} onClick={() => onChange(v)}
          className={cn("flex-1 rounded-lg border-2 py-2 text-sm font-semibold transition-colors",
            value === v ? "border-[#277458] bg-[#277458]/5 text-[#277458]"
              : "border-muted hover:border-muted-foreground/50 text-muted-foreground")}>
          {v ? "Yes" : "No"}
        </button>
      ))}
    </div>
  );
}

function CheckGroup({ options, selected, onChange }: { options: string[]; selected: string[]; onChange: (v: string[]) => void }) {
  const toggle = (o: string) =>
    onChange(selected.includes(o) ? selected.filter((x) => x !== o) : [...selected, o]);
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} onClick={() => toggle(o)}
          className={cn("px-3 py-1.5 rounded-full border-2 text-xs font-medium transition-colors",
            selected.includes(o) ? "border-[#277458] bg-[#277458]/10 text-[#277458]"
              : "border-muted text-muted-foreground hover:border-muted-foreground/50")}>
          {o}
        </button>
      ))}
    </div>
  );
}

function FreqSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-44"><SelectValue placeholder="Select…" /></SelectTrigger>
      <SelectContent>
        {["Never", "Occasionally", "Regularly", "Daily"].map((o) => (
          <SelectItem key={o} value={o.toLowerCase()}>{o}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// ── SECTION 1 ─────────────────────────────────────────────────────────────────
function Section1({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  return (
    <>
      <SectionHeader title="Reason for Visit" subtitle="Tell your provider what brought you here today." />
      <div className="space-y-5">
        <Field label="What brings you to Kel Health today?" required>
          <Textarea rows={5} maxLength={2500} placeholder="Describe what's been going on…"
            value={f.reasonForVisit} onChange={(e) => set("reasonForVisit", e.target.value)} />
          <p className="text-xs text-muted-foreground text-right">{f.reasonForVisit.length} / 2500 chars</p>
        </Field>
        <Field label="How long have you been experiencing this?">
          <Select value={f.durationOfIssue} onValueChange={(v) => set("durationOfIssue", v)}>
            <SelectTrigger><SelectValue placeholder="Select duration…" /></SelectTrigger>
            <SelectContent>
              {["Less than 1 month", "1–6 months", "6–12 months", "1–3 years", "More than 3 years"].map((o) => (
                <SelectItem key={o} value={o}>{o}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="What has changed recently that made you seek help now?">
          <Textarea rows={3} maxLength={1500} placeholder="Any recent life events, stressors, or changes…"
            value={f.whatChangedRecently} onChange={(e) => set("whatChangedRecently", e.target.value)} />
        </Field>
        <Field label="What are your main goals for treatment?">
          <Textarea rows={3} maxLength={1500} placeholder="What does success look like for you?"
            value={f.treatmentGoals} onChange={(e) => set("treatmentGoals", e.target.value)} />
        </Field>
      </div>
    </>
  );
}

// ── SECTION 2 ─────────────────────────────────────────────────────────────────
const SYMPTOM_LIST = [
  "Depressed mood", "Anxiety or excessive worry", "Panic attacks", "Mood swings",
  "Irritability or anger", "Difficulty sleeping", "Sleeping too much", "Low energy or fatigue",
  "Difficulty concentrating", "Memory problems", "Hearing or seeing things others don't",
  "Feeling disconnected from reality", "Racing thoughts", "Impulsive behaviors",
  "Eating issues", "Substance use concerns", "Trauma flashbacks or nightmares",
  "Avoiding people or places", "Suicidal thoughts (past)", "Self-harm (past)",
];

function Section2({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  const toggleSymptom = (name: string) => {
    const exists = f.symptoms.find((s) => s.name === name);
    if (exists) {
      set("symptoms", f.symptoms.filter((s) => s.name !== name));
    } else {
      set("symptoms", [...f.symptoms, { name, severity: 5 }]);
    }
  };
  const setSeverity = (name: string, severity: number) => {
    set("symptoms", f.symptoms.map((s) => s.name === name ? { ...s, severity } : s));
  };
  return (
    <>
      <SectionHeader title="Current Mental Health Symptoms"
        subtitle="Select all that apply. For each selected symptom you'll rate its severity." />
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {SYMPTOM_LIST.map((sym) => {
            const sel = f.symptoms.some((s) => s.name === sym);
            return (
              <button key={sym} onClick={() => toggleSymptom(sym)}
                className={cn("px-3 py-1.5 rounded-full border-2 text-xs font-medium transition-colors",
                  sel ? "border-[#277458] bg-[#277458]/10 text-[#277458]"
                    : "border-muted text-muted-foreground hover:border-muted-foreground/50")}>
                {sym}
              </button>
            );
          })}
        </div>
        {f.symptoms.length > 0 && (
          <div className="space-y-3 border rounded-xl p-4 bg-muted/30">
            <p className="text-sm font-semibold text-[#0A1628]">Rate the severity of each selected symptom (1 = mild, 10 = severe)</p>
            {f.symptoms.map((s) => (
              <div key={s.name} className="space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[#0A1628]">{s.name}</p>
                  <Badge className="bg-[#277458]/10 text-[#277458] border-0">{s.severity}/10</Badge>
                </div>
                <Slider min={1} max={10} step={1} value={[s.severity]}
                  onValueChange={([v]) => setSeverity(s.name, v)} className="py-1" />
              </div>
            ))}
          </div>
        )}
        <Field label="Other symptoms not listed above">
          <Input placeholder="Describe any other symptoms…" value={f.symptomsOther}
            onChange={(e) => set("symptomsOther", e.target.value)} />
        </Field>
      </div>
    </>
  );
}

// ── SECTION 3 ─────────────────────────────────────────────────────────────────
const TREATMENT_TYPES = ["Therapy", "Psychiatry", "Medication", "Hospitalization", "Intensive outpatient", "Residential", "Other"];
const DSM5_DIAGNOSES = [
  "Depression", "Generalized Anxiety Disorder", "Panic Disorder", "Social Anxiety", "PTSD",
  "OCD", "Bipolar I", "Bipolar II", "Schizophrenia", "Schizoaffective Disorder",
  "ADHD", "Autism Spectrum", "Borderline Personality Disorder", "Narcissistic Personality Disorder",
  "Antisocial Personality Disorder", "Eating Disorder", "Substance Use Disorder",
  "Insomnia Disorder", "Dissociative Disorder", "Somatic Symptom Disorder", "Other",
];

function Section3({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  return (
    <>
      <SectionHeader title="Psychiatric History"
        subtitle="This helps your provider understand your background and tailor your care." />
      <div className="space-y-5">
        <Field label="Have you ever received mental health treatment before?">
          <YesNo value={f.previousTreatment} onChange={(v) => set("previousTreatment", v)} />
        </Field>
        {f.previousTreatment && (
          <>
            <Field label="What type of treatment?">
              <CheckGroup options={TREATMENT_TYPES} selected={f.previousTreatmentTypes}
                onChange={(v) => set("previousTreatmentTypes", v)} />
            </Field>
            <Field label="Previous diagnoses (select all that apply)">
              <CheckGroup options={DSM5_DIAGNOSES} selected={f.previousDiagnoses}
                onChange={(v) => set("previousDiagnoses", v)} />
            </Field>
            <Field label="Previous medications (name, dose, duration, reason stopped)">
              <Textarea rows={3} placeholder="e.g. Sertraline 50mg, 1 year, side effects…"
                value={f.previousMedications} onChange={(e) => set("previousMedications", e.target.value)} />
            </Field>
          </>
        )}
        <Field label="Have you ever been hospitalized for mental health?">
          <YesNo value={f.hospitalized} onChange={(v) => set("hospitalized", v)} />
        </Field>
        {f.hospitalized && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="How many times?">
              <Input type="number" min="1" placeholder="0" value={f.hospitalizationCount}
                onChange={(e) => set("hospitalizationCount", e.target.value)} />
            </Field>
            <Field label="Most recent year">
              <Input placeholder="e.g. 2022" value={f.hospitalizationRecentYear}
                onChange={(e) => set("hospitalizationRecentYear", e.target.value)} />
            </Field>
          </div>
        )}
        <Field label="Have you ever attempted suicide?">
          <YesNo value={f.suicideAttempt} onChange={(v) => set("suicideAttempt", v)} />
        </Field>
        {f.suicideAttempt && (
          <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-xs text-red-800 font-medium">This information is confidential and helps your provider keep you safe.</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Approximate year">
                <Input placeholder="e.g. 2020" value={f.suicideAttemptYear}
                  onChange={(e) => set("suicideAttemptYear", e.target.value)} />
              </Field>
              <Field label="Treatment received after">
                <Input placeholder="e.g. hospitalization" value={f.suicideAttemptTreatment}
                  onChange={(e) => set("suicideAttemptTreatment", e.target.value)} />
              </Field>
            </div>
            <Field label="Method (optional — helps your provider assess safety)">
              <Input placeholder="You may leave this blank" value={f.suicideAttemptMethod}
                onChange={(e) => set("suicideAttemptMethod", e.target.value)} />
            </Field>
          </div>
        )}
        <Field label="Have you ever engaged in non-suicidal self-harm?">
          <YesNo value={f.selfHarm} onChange={(v) => set("selfHarm", v)} />
        </Field>
        {f.selfHarm && (
          <p className="text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2">
            Thank you for sharing this. This information is confidential and helps your provider support you safely.
          </p>
        )}
      </div>
    </>
  );
}

// ── SECTION 4 ─────────────────────────────────────────────────────────────────
function Section4({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  return (
    <>
      <SectionHeader title="Current Medications" />
      <div className="space-y-5">
        <Field label="List all current medications (name, dose, prescribing provider, condition treated)">
          <Textarea rows={4} placeholder="e.g. Lisinopril 10mg, Dr. Smith, high blood pressure…"
            value={f.currentMedications} onChange={(e) => set("currentMedications", e.target.value)} />
          <p className="text-xs text-muted-foreground">Leave blank if you take no medications.</p>
        </Field>
        <Field label="Known medication allergies or adverse reactions">
          <Textarea rows={2} placeholder="e.g. Penicillin — rash; SSRIs — severe nausea"
            value={f.medicationAllergies} onChange={(e) => set("medicationAllergies", e.target.value)} />
        </Field>
        <Field label="Current supplements, herbs, or over-the-counter medications">
          <Textarea rows={2} placeholder="e.g. Magnesium 400mg, Vitamin D, melatonin…"
            value={f.supplements} onChange={(e) => set("supplements", e.target.value)} />
        </Field>
      </div>
    </>
  );
}

// ── SECTION 5 ─────────────────────────────────────────────────────────────────
const MEDICAL_CONDITIONS = [
  "Diabetes", "Heart disease", "Thyroid disorder", "Chronic pain",
  "Autoimmune condition", "Neurological condition", "Cancer", "HIV/AIDS",
];

function Section5({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  return (
    <>
      <SectionHeader title="Medical History" />
      <div className="space-y-5">
        <Field label="Significant medical conditions (select all that apply)">
          <CheckGroup options={MEDICAL_CONDITIONS} selected={f.medicalConditions}
            onChange={(v) => set("medicalConditions", v)} />
          <Input className="mt-2" placeholder="Other condition (optional)" />
        </Field>
        <Field label="Any recent hospitalizations or surgeries?">
          <Textarea rows={2} placeholder="e.g. Appendectomy — March 2024" value={f.recentHospitalizations}
            onChange={(e) => set("recentHospitalizations", e.target.value)} />
        </Field>
        <Field label="When was your last physical exam?">
          <Select value={f.lastPhysical} onValueChange={(v) => set("lastPhysical", v)}>
            <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
            <SelectContent>
              {["Within 6 months", "6–12 months ago", "1–2 years ago", "More than 2 years ago", "Never"].map((o) => (
                <SelectItem key={o} value={o}>{o}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Primary care provider name (optional)">
          <Input placeholder="Dr. …" value={f.pcpName} onChange={(e) => set("pcpName", e.target.value)} />
        </Field>
      </div>
    </>
  );
}

// ── SECTION 6 ─────────────────────────────────────────────────────────────────
const OTHER_SUBSTANCES = ["Cocaine", "Methamphetamine", "Heroin", "Opioids", "Benzodiazepines", "Hallucinogens", "Other"];

function Section6({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  return (
    <>
      <SectionHeader title="Substance Use"
        note="This information is confidential and helps your provider give you the best possible care. There are no wrong answers." />
      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Alcohol use">
            <FreqSelect value={f.alcoholUse} onChange={(v) => set("alcoholUse", v)} />
          </Field>
          {(f.alcoholUse === "occasionally" || f.alcoholUse === "regularly" || f.alcoholUse === "daily") && (
            <Field label="Drinks per week (average)">
              <Input type="number" min="0" placeholder="0" value={f.alcoholDrinksPerWeek}
                onChange={(e) => set("alcoholDrinksPerWeek", e.target.value)} />
            </Field>
          )}
          <Field label="Cannabis use">
            <FreqSelect value={f.cannabisUse} onChange={(v) => set("cannabisUse", v)} />
          </Field>
          <Field label="Tobacco / Nicotine use">
            <FreqSelect value={f.tobaccoUse} onChange={(v) => set("tobaccoUse", v)} />
          </Field>
          <Field label="Prescription medications not as prescribed">
            <Select value={f.prescriptionMisuse} onValueChange={(v) => set("prescriptionMisuse", v)}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>
                {["Never", "Occasionally", "Regularly"].map((o) => (
                  <SelectItem key={o} value={o.toLowerCase()}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Other substances (select all that apply)">
          <CheckGroup options={OTHER_SUBSTANCES} selected={f.otherSubstances}
            onChange={(v) => set("otherSubstances", v)} />
        </Field>
        <Field label="Have you ever been in treatment for substance use?">
          <YesNo value={f.substanceTreatment} onChange={(v) => set("substanceTreatment", v)} />
        </Field>
        {f.substanceTreatment && (
          <Field label="Type and year of treatment">
            <Input placeholder="e.g. Inpatient rehab — 2019" value={f.substanceTreatmentDetail}
              onChange={(e) => set("substanceTreatmentDetail", e.target.value)} />
          </Field>
        )}
      </div>
    </>
  );
}

// ── SECTION 7 ─────────────────────────────────────────────────────────────────
const FAM_MENTAL = ["Depression", "Bipolar disorder", "Schizophrenia", "Anxiety disorders",
  "Substance use", "Suicide attempt", "Suicide death", "ADHD", "Autism", "Other"];
const FAM_MEDICAL = ["Thyroid disease", "Diabetes", "Heart disease", "Neurological conditions"];

function Section7({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  return (
    <>
      <SectionHeader title="Family History" subtitle="Family history of mental health and medical conditions." />
      <div className="space-y-5">
        <Field label="Family history of mental health conditions (select all that apply)">
          <CheckGroup options={FAM_MENTAL} selected={f.familyMentalHealth}
            onChange={(v) => set("familyMentalHealth", v)} />
        </Field>
        <Field label="Family history of medical conditions relevant to mental health">
          <CheckGroup options={FAM_MEDICAL} selected={f.familyMedical}
            onChange={(v) => set("familyMedical", v)} />
        </Field>
      </div>
    </>
  );
}

// ── SECTION 8 ─────────────────────────────────────────────────────────────────
function Section8({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  return (
    <>
      <SectionHeader title="Social & Cultural Background"
        note="This section helps us match you with the right care and respect your values. All fields are optional." />
      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Current living situation">
            <Select value={f.livingSituation} onValueChange={(v) => set("livingSituation", v)}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>
                {["Living alone", "With partner/spouse", "With family", "With roommates",
                  "In supported housing", "Homeless/unstable housing", "Other"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Employment status">
            <Select value={f.employmentStatus} onValueChange={(v) => set("employmentStatus", v)}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>
                {["Employed full-time", "Employed part-time", "Self-employed", "Student",
                  "Unemployed", "Retired", "Disability", "Other"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Highest education level">
            <Select value={f.educationLevel} onValueChange={(v) => set("educationLevel", v)}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>
                {["Less than high school", "High school diploma/GED", "Some college",
                  "Associate degree", "Bachelor's degree", "Graduate degree", "Doctoral degree"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Primary language">
            <Input placeholder="e.g. English, Spanish…" value={f.primaryLanguage}
              onChange={(e) => set("primaryLanguage", e.target.value)} />
          </Field>
          <Field label="Sexual orientation (optional)">
            <Select value={f.sexualOrientation} onValueChange={(v) => set("sexualOrientation", v)}>
              <SelectTrigger><SelectValue placeholder="Prefer not to say" /></SelectTrigger>
              <SelectContent>
                {["Straight/heterosexual", "Gay or lesbian", "Bisexual",
                  "Prefer to self-describe", "Prefer not to say"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Gender identity (optional)">
            <Select value={f.genderIdentity} onValueChange={(v) => set("genderIdentity", v)}>
              <SelectTrigger><SelectValue placeholder="Prefer not to say" /></SelectTrigger>
              <SelectContent>
                {["Man", "Woman", "Non-binary", "Transgender",
                  "Prefer to self-describe", "Prefer not to say"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Immigration history (optional)">
            <Select value={f.immigrationHistory} onValueChange={(v) => set("immigrationHistory", v)}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>
                {["Born in US", "First generation immigrant", "Second generation",
                  "Refugee", "Recent arrival (less than 5 years)"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Cultural background (describe in your own words)">
          <Textarea rows={2} placeholder="e.g. Nigerian-American, identifies with Yoruba culture…"
            value={f.culturalBackground} onChange={(e) => set("culturalBackground", e.target.value)} />
        </Field>
        <Field label="Faith or spiritual tradition (optional)">
          <Input placeholder="e.g. Baptist Christian, Muslim, Buddhist, spiritual but not religious…"
            value={f.faithTradition} onChange={(e) => set("faithTradition", e.target.value)} />
        </Field>
        <Field label="Do you have children?">
          <YesNo value={f.hasChildren} onChange={(v) => set("hasChildren", v)} />
        </Field>
        {f.hasChildren && (
          <Field label="How many, and approximate age range?">
            <Input placeholder="e.g. 2 children, ages 4 and 8" value={f.childrenInfo}
              onChange={(e) => set("childrenInfo", e.target.value)} />
          </Field>
        )}
        <Field label="Primary support system (who do you rely on?)">
          <Textarea rows={2} placeholder="e.g. spouse, close friends, church community, therapist…"
            value={f.supportSystem} onChange={(e) => set("supportSystem", e.target.value)} />
        </Field>
      </div>
    </>
  );
}

// ── SECTION 9 ─────────────────────────────────────────────────────────────────
function Section9({ f, set }: { f: FormState; set: (k: keyof FormState, v: any) => void }) {
  return (
    <>
      <SectionHeader title="Telehealth Safety Check"
        subtitle="This information helps us ensure your sessions are safe and effective." />
      <div className="space-y-5">
        <Field label="Do you have a private, confidential space to attend telehealth appointments?">
          <div className="flex gap-2 flex-wrap">
            {["yes", "no", "sometimes"].map((v) => (
              <button key={v} onClick={() => set("hasPrivateSpace", v)}
                className={cn("px-4 py-2 rounded-lg border-2 text-sm font-semibold capitalize transition-colors",
                  f.hasPrivateSpace === v ? "border-[#277458] bg-[#277458]/5 text-[#277458]"
                    : "border-muted text-muted-foreground hover:border-muted-foreground/50")}>
                {v}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Is there anyone at home who might interfere with your sessions?">
          <YesNo value={f.homeInterference} onChange={(v) => set("homeInterference", v)} />
        </Field>
        <Field label="Do you have reliable internet and a device that supports video calls?">
          <YesNo value={f.hasReliableTech} onChange={(v) => set("hasReliableTech", v)} />
        </Field>
        <Field label="In case of a mental health emergency during a telehealth session, what is your safety plan?">
          <Textarea rows={4}
            placeholder="e.g. I will call 988, contact my sister Sarah, or go to Mercy Medical Center ER. My address is…"
            value={f.safetyPlan} onChange={(e) => set("safetyPlan", e.target.value)} />
          <p className="text-xs text-muted-foreground">Your provider will review this before your session.</p>
        </Field>
        <div className="rounded-xl border-2 border-[#277458]/20 bg-[#277458]/5 p-4 space-y-4">
          <p className="text-sm font-bold text-[#0A1628]">Emergency Contact (required)</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Full name" required>
              <Input placeholder="Emergency contact name" value={f.emergencyContactName}
                onChange={(e) => set("emergencyContactName", e.target.value)} />
            </Field>
            <Field label="Phone number" required>
              <Input type="tel" placeholder="(555) 555-5555" value={f.emergencyContactPhone}
                onChange={(e) => set("emergencyContactPhone", e.target.value)} />
            </Field>
            <Field label="Relationship to you" required>
              <Input placeholder="e.g. Spouse, parent, close friend" value={f.emergencyContactRelationship}
                onChange={(e) => set("emergencyContactRelationship", e.target.value)} />
            </Field>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Main PatientHistoryForm ───────────────────────────────────────────────────
export function PatientHistoryForm({
  bookingRequestId,
  initialData,
  onComplete,
  onClose,
}: {
  bookingRequestId?: string;
  initialData?: Partial<FormState>;
  onComplete: () => void;
  onClose?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>({ ...EMPTY, ...initialData });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const setField = useCallback((k: keyof FormState, v: any) => {
    setForm((f) => ({ ...f, [k]: v }));
  }, []);

  const saveSection = async (isLast = false) => {
    setSaving(true);
    try {
      const payload: any = {
        ...form,
        bookingRequestId: bookingRequestId ?? undefined,
        complete: isLast,
      };
      await api("/patient-history", { method: "POST", body: JSON.stringify(payload) });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      if (isLast) {
        toast.success("Patient history form completed! Your provider will review it before your session.", {
          style: { background: "#277458", color: "#fff" },
          duration: 5000,
        });
        onComplete();
      }
    } catch {
      toast.error("Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const next = async () => {
    await saveSection(false);
    setStep((s) => s + 1);
  };

  const back = () => setStep((s) => s - 1);

  const progress = ((step + 1) / SECTIONS.length) * 100;

  const section9Complete =
    form.emergencyContactName.trim() &&
    form.emergencyContactPhone.trim() &&
    form.emergencyContactRelationship.trim();

  const renderSection = () => {
    switch (step) {
      case 0: return <Section1 f={form} set={setField} />;
      case 1: return <Section2 f={form} set={setField} />;
      case 2: return <Section3 f={form} set={setField} />;
      case 3: return <Section4 f={form} set={setField} />;
      case 4: return <Section5 f={form} set={setField} />;
      case 5: return <Section6 f={form} set={setField} />;
      case 6: return <Section7 f={form} set={setField} />;
      case 7: return <Section8 f={form} set={setField} />;
      case 8: return <Section9 f={form} set={setField} />;
      default: return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#FAFAF8] overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6 pb-36">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#277458] flex items-center justify-center">
              <ClipboardList className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0A1628]">Patient History Form</p>
              <p className="text-xs text-muted-foreground">Confidential · Reviewed by your provider only</p>
            </div>
          </div>
          {onClose && (
            <Button variant="ghost" size="sm" className="text-muted-foreground text-xs" onClick={onClose}>
              Save & exit
            </Button>
          )}
        </div>

        {/* Progress */}
        <div className="mb-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Section {step + 1} of {SECTIONS.length}</span>
            <span className="font-medium text-[#0A1628]">{SECTIONS[step]}</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-[#277458] rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }} />
          </div>
          {/* Section pills */}
          <div className="flex gap-1 flex-wrap">
            {SECTIONS.map((s, i) => (
              <div key={s} className={cn("h-1.5 flex-1 rounded-full min-w-[20px] transition-colors",
                i < step ? "bg-[#277458]" : i === step ? "bg-[#0A1628]" : "bg-muted")} />
            ))}
          </div>
        </div>

        {/* Form card */}
        <Card className="shadow-sm">
          <CardContent className="p-6">
            {renderSection()}
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="mt-4 space-y-2">
          {step < SECTIONS.length - 1 ? (
            <Button className="w-full bg-[#277458] hover:bg-[#277458]/90 gap-2" onClick={next} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <CheckCircle2 className="h-4 w-4" /> : null}
              {saving ? "Saving…" : "Save & Continue"}
              {!saving && <ChevronRight className="h-4 w-4" />}
            </Button>
          ) : (
            <Button
              className="w-full bg-[#277458] hover:bg-[#277458]/90 gap-2"
              disabled={saving || !section9Complete}
              onClick={() => saveSection(true)}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? "Submitting…" : "Complete & Submit Form"}
            </Button>
          )}
          {step > 0 && (
            <Button variant="ghost" className="w-full text-sm text-muted-foreground gap-2" onClick={back}>
              <ChevronLeft className="h-4 w-4" /> Back
            </Button>
          )}
          <p className="text-[10px] text-muted-foreground text-center leading-relaxed">
            Your form is saved as you go. You can close and resume later. Estimated time: 8–12 minutes.
          </p>
        </div>
      </div>
    </div>
  );
}
