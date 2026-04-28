import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import {
  Check, ChevronRight, Loader2, Building2, User, Send, ShieldCheck, FileText, Link2, Scale,
} from "lucide-react";

// ── Lookup data ───────────────────────────────────────────────────────────────
const PROVIDER_TYPES = [
  "Psychiatrist (MD / DO)", "Psychiatric Mental Health Nurse Practitioner (PMHNP-BC)",
  "Licensed Clinical Social Worker (LCSW)", "Licensed Marriage and Family Therapist (LMFT)",
  "Licensed Professional Counselor (LPC)", "Licensed Clinical Psychologist (PhD / PsyD)",
  "Primary Care Physician (MD / DO)", "Pediatric Mental Health Specialist",
  "Registered Dietitian / Nutritionist (RD / RDN)", "Certified Nutritionist (CN)",
  "Personal Trainer (NASM / ACE / ISSA)", "Yoga Instructor (RYT-200 / RYT-500)",
  "Pilates Instructor", "Mindfulness / Meditation Coach", "Breathwork Facilitator",
  "Sound Bath / Sound Healing Practitioner", "Life Coach (ICF certified)",
  "Spiritual Director / Chaplain", "Faith-based Counselor",
  "Recovery Coach (CARC / CCAR)", "Somatic Therapist",
  "Reiki / Energy Healing Practitioner", "Gym / Fitness Center",
  "Wellness Spa", "Community Group / Peer Support Facilitator",
  "Cultural Wellness Practitioner", "Other",
];
const US_STATES = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut",
  "Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
  "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan",
  "Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada",
  "New Hampshire","New Jersey","New Mexico","New York","North Carolina",
  "North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island",
  "South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont",
  "Virginia","Washington","West Virginia","Wisconsin","Wyoming","Telehealth Only",
];
const LANGUAGES = ["English","Spanish","French","Portuguese","Arabic","Mandarin","Cantonese","Haitian Creole","Tagalog","Korean","Vietnamese","Russian","Hindi","Amharic","Yoruba","Twi","Swahili","Other"];
const CULTURAL_IDENTITIES = ["Black / African American","Latinx / Hispanic","Asian / Asian American","Indigenous / Native American","Middle Eastern / Arab","White / European","Multiracial","LGBTQ+","Immigrant / Refugee","Other"];
const FAITH_TRADITIONS = ["Christianity","Islam","Judaism","Hinduism","Buddhism","Sikhism","Indigenous Spirituality","No particular tradition","Other"];
const COMMUNITIES = ["BIPOC","LGBTQ+","Immigrant / Refugee communities","Veterans","Youth (13–17)","Children (0–12)","Older adults (65+)","Faith communities","People in recovery","Chronic illness / disability","Survivors of trauma","Other"];
const SERVICES = ["Individual therapy","Couples therapy","Family therapy","Group therapy","Psychiatric evaluation","Medication management","Nutrition counseling","Personal training","Yoga classes","Meditation coaching","Breathwork sessions","Sound healing","Life coaching","Spiritual direction","Recovery coaching","Somatic bodywork","Community support groups","Other"];
const SPECIALIZATIONS = ["Anxiety","Depression","ADHD / ADD","Trauma / PTSD","Grief & loss","Relationship issues","Addiction / Substance use","Eating disorders","Chronic pain","Spiritual crisis","Burnout","Bipolar disorder","OCD","Anger management","Life transitions","Parenting","Cultural identity","Other"];
const AGE_GROUPS = ["Children (0–12)","Adolescents (13–17)","Adults (18–64)","Older adults (65+)","All ages"];
const FORMATS = ["In-person","Telehealth","Hybrid (both)","Home visits","Group sessions"];
const INSURANCE = ["Accepts insurance","Medicaid","Medicare","Self-pay only","Sliding scale available","Will provide superbill","Other"];
const FEE_RANGES = ["Under $50/session","$50–$100/session","$100–$150/session","$150–$200/session","$200+/session","Sliding scale","Contact for pricing"];
const CRED_DOC_TYPES = ["Professional license","Certification document","Business license","Proof of operation","Other"];
const ID_DOC_TYPES = ["Driver's license","Passport","State ID"];
const REFERENCE_RELATIONSHIPS = ["Supervisor","Colleague","Mentor","Employer","Training program director","Peer","Other"];

const STEPS = [
  { num: 1, label: "Account Type"     },
  { num: 2, label: "Basic Info"       },
  { num: 3, label: "Cultural Profile" },
  { num: 4, label: "Services"         },
  { num: 5, label: "Bio & Photos"     },
  { num: 6, label: "Credentials"      },
  { num: 7, label: "Identity"         },
  { num: 8, label: "References"       },
  { num: 9, label: "Agreement"        },
];

// ── Multi-select pill component ───────────────────────────────────────────────
function MultiSelect({ label, options, value, onChange }: {
  label: string; options: string[]; value: string[]; onChange: (v: string[]) => void;
}) {
  const toggle = (o: string) =>
    onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  return (
    <div>
      <Label className="text-sm font-semibold">{label}</Label>
      <div className="flex flex-wrap gap-2 mt-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => toggle(o)}
            className={`px-3 py-1 rounded-full text-xs border transition-colors ${value.includes(o) ? "bg-[hsl(var(--green))] text-white border-transparent" : "border-border text-muted-foreground hover:border-[hsl(var(--green))] hover:text-[hsl(var(--green))]"}`}
          >
            {o}
          </button>
        ))}
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {value.map((v) => (
            <Badge key={v} variant="secondary" className="text-xs">{v}</Badge>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Agreement checkbox ────────────────────────────────────────────────────────
function AgreementCheck({ id, checked, onCheckedChange, label, required = true }: {
  id: string; checked: boolean; onCheckedChange: (v: boolean) => void; label: React.ReactNode; required?: boolean;
}) {
  return (
    <div className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${checked ? "border-[hsl(var(--green))]/40 bg-[hsl(var(--green))]/5" : "border-border"}`}>
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onCheckedChange(!!v)} className="mt-0.5 shrink-0" />
      <label htmlFor={id} className="text-sm cursor-pointer">
        {label}
        {required && !checked && <span className="text-red-500 ml-1 text-xs font-semibold">Required</span>}
      </label>
    </div>
  );
}

export default function MarketplaceOnboarding() {
  const [, navigate] = useLocation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<Record<string, any>>({
    accountType: "individual",
    legalName: "", displayName: "", providerType: "", licenseNumber: "",
    issuingOrganization: "", statesOfPractice: [], npiNumber: "", yearsInPractice: "",
    practiceLocation: "", showAddress: false, practiceAddress: "",
    culturalIdentities: [], languagesSpoken: [], faithTraditions: [], communitiesServed: [],
    culturalCompetencyTraining: "", hasLivedExperience: false, livedExperienceDescription: "",
    servicesOffered: [], specializations: [], ageGroupsServed: [], sessionFormats: [],
    avgSessionLength: "", feeRange: "", insuranceAccepted: [], acceptsWellnessRx: false,
    bio: "", whyIDoThis: "", culturalApproach: "", headshot: "",
    // Step 6
    credentialDocUrl: "", credentialDocType: "", liabilityInsuranceUrl: "",
    // Step 7
    idDocUrl: "", idDocType: "",
    // Step 8
    providerReferences: [{ name: "", email: "", relationship: "" }],
    publicProfileLinks: { psychologyToday: "", googleBusiness: "", zocdoc: "", yelp: "", website: "", instagram: "", linkedin: "" },
    // Step 9
    agreementConductSigned: false, agreementCulturalSigned: false,
    agreementWellnessRxSigned: false, agreementTosSigned: false, agreementPrivacySigned: false,
    status: "draft",
  });

  useEffect(() => {
    api("/marketplace/me")
      .then((d: any) => {
        setForm((f) => ({
          ...f,
          ...d,
          providerReferences: d.providerReferences?.length ? d.providerReferences : [{ name: "", email: "", relationship: "" }],
          publicProfileLinks: d.publicProfileLinks ?? f.publicProfileLinks,
        }));
        setStep(Math.max(1, Math.min(9, d.onboardingStep ?? 1)));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const set = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));
  const setLink = (key: string, val: string) => setForm((f) => ({ ...f, publicProfileLinks: { ...f.publicProfileLinks, [key]: val } }));
  const setRef = (i: number, key: string, val: string) =>
    setForm((f) => {
      const refs = [...(f.providerReferences ?? [])];
      refs[i] = { ...refs[i], [key]: val };
      return { ...f, providerReferences: refs };
    });
  const addRef = () =>
    setForm((f) => ({ ...f, providerReferences: [...(f.providerReferences ?? []), { name: "", email: "", relationship: "" }] }));
  const removeRef = (i: number) =>
    setForm((f) => ({ ...f, providerReferences: f.providerReferences.filter((_: any, idx: number) => idx !== i) }));

  const save = async (nextStep?: number) => {
    setSaving(true);
    try {
      const ns = nextStep ?? step;
      await api("/marketplace/onboarding", {
        method: "PUT",
        body: JSON.stringify({ ...form, onboardingStep: ns }),
      });
      if (nextStep) setStep(nextStep);
      toast.success("Progress saved.", { style: { background: "#277458", color: "#fff" } });
    } catch (e: any) {
      toast.error(e.message || "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      await api("/marketplace/onboarding", { method: "PUT", body: JSON.stringify({ ...form, onboardingStep: 9 }) });
      await api("/marketplace/submit", { method: "POST" });
      toast.success("Application submitted! We'll review your profile within 3–5 business days.", { style: { background: "#277458", color: "#fff" }, duration: 6000 });
      navigate("/");
    } catch (e: any) {
      toast.error(e.message || "Submission failed. Please check all required agreements.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  if (form.status === "pending" || form.status === "under_review") {
    return (
      <div className="min-h-screen grid place-items-center p-6" style={{ backgroundColor: "#0A1628" }}>
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-10 space-y-4">
            <div className="h-16 w-16 rounded-full bg-teal/10 text-[hsl(var(--green))] flex items-center justify-center mx-auto">
              <Send className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-bold text-navy">Application Under Review</h2>
            <p className="text-muted-foreground">Your profile has been submitted. Our team will review it within 3–5 business days and notify you by email.</p>
            <Button variant="outline" onClick={() => navigate("/")}>Back to dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Step indicator progress bar ───────────────────────────────────────────
  const pct = Math.round(((step - 1) / (STEPS.length - 1)) * 100);

  return (
    <div className="min-h-screen bg-slate-50 p-4 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="flex justify-center mb-3">
            <div className="h-10 w-10 rounded-xl bg-[#277458] flex items-center justify-center">
              <span className="text-white font-black text-base">K</span>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-navy">Join the Kel Provider Marketplace</h1>
          <p className="text-muted-foreground text-sm">Share your unique approach to care with patients who need you.</p>
        </div>

        {/* Step indicator — horizontal with progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-[11px] font-semibold text-muted-foreground">
            <span>Step {step} of {STEPS.length} — {STEPS[step - 1].label}</span>
            <span>{pct}% complete</span>
          </div>
          <div className="w-full h-2 rounded-full bg-border overflow-hidden">
            <div className="h-full rounded-full bg-[hsl(var(--green))] transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center gap-1">
            {STEPS.map((s) => (
              <button
                key={s.num}
                type="button"
                onClick={() => s.num < step && setStep(s.num)}
                title={s.label}
                className={`flex-1 h-1.5 rounded-full transition-colors ${
                  s.num < step ? "bg-[hsl(var(--green))] cursor-pointer" :
                  s.num === step ? "bg-navy" : "bg-border cursor-default"
                }`}
              />
            ))}
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              {step === 6 && <FileText className="h-5 w-5 text-[hsl(var(--green))]" />}
              {step === 7 && <ShieldCheck className="h-5 w-5 text-[hsl(var(--green))]" />}
              {step === 8 && <Link2 className="h-5 w-5 text-[hsl(var(--green))]" />}
              {step === 9 && <Scale className="h-5 w-5 text-[hsl(var(--green))]" />}
              Step {step} — {STEPS[step - 1].label}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">

            {/* ── STEP 1 ── */}
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Are you joining as an individual practitioner or as a business / organization?</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { val: "individual", Icon: User,     title: "Individual Provider",       desc: "A single practitioner — therapist, coach, dietitian, trainer, etc." },
                    { val: "business",   Icon: Building2, title: "Business / Organization",   desc: "A gym, wellness center, spa, clinic, or community group." },
                  ].map(({ val, Icon, title, desc }) => (
                    <button key={val} type="button" onClick={() => set("accountType", val)}
                      className={`p-5 rounded-xl border-2 text-left transition-all ${form.accountType === val ? "border-[hsl(var(--green))] bg-[hsl(var(--green))]/5" : "border-border hover:border-[hsl(var(--green))]/40"}`}>
                      <Icon className={`h-6 w-6 mb-2 ${form.accountType === val ? "text-[hsl(var(--green))]" : "text-muted-foreground"}`} />
                      <div className="font-semibold text-navy">{title}</div>
                      <div className="text-xs text-muted-foreground mt-1">{desc}</div>
                    </button>
                  ))}
                </div>
                <Button onClick={() => save(2)} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Continue <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}

            {/* ── STEP 2 ── */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>Legal name *</Label>
                    <Input value={form.legalName} onChange={(e) => set("legalName", e.target.value)} placeholder="Dr. Jane Smith" />
                  </div>
                  <div className="space-y-1">
                    <Label>Display name (shown publicly) *</Label>
                    <Input value={form.displayName} onChange={(e) => set("displayName", e.target.value)} placeholder="Dr. Jane Smith, LCSW" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Provider type *</Label>
                  <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm" value={form.providerType} onChange={(e) => set("providerType", e.target.value)}>
                    <option value="">Select type…</option>
                    {PROVIDER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>License / Certification # (if applicable)</Label>
                    <Input value={form.licenseNumber} onChange={(e) => set("licenseNumber", e.target.value)} placeholder="e.g. LCSW-12345" />
                  </div>
                  <div className="space-y-1">
                    <Label>Issuing organization</Label>
                    <Input value={form.issuingOrganization} onChange={(e) => set("issuingOrganization", e.target.value)} placeholder="e.g. California BBS, NASM" />
                  </div>
                </div>
                <MultiSelect label="State(s) of licensure / practice *" options={US_STATES} value={form.statesOfPractice} onChange={(v) => set("statesOfPractice", v)} />
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>NPI number (clinical providers only)</Label>
                    <Input value={form.npiNumber ?? ""} onChange={(e) => set("npiNumber", e.target.value)} placeholder="10-digit NPI" maxLength={10} />
                    <p className="text-xs text-muted-foreground">Validated against the CMS NPI Registry on submission.</p>
                  </div>
                  <div className="space-y-1">
                    <Label>Years in practice</Label>
                    <Input type="number" value={form.yearsInPractice ?? ""} onChange={(e) => set("yearsInPractice", Number(e.target.value))} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Primary practice location *</Label>
                  <Input value={form.practiceLocation} onChange={(e) => set("practiceLocation", e.target.value)} placeholder="City, State — or 'Telehealth Only'" />
                </div>
                <div className="space-y-1">
                  <Label>Practice address (optional)</Label>
                  <Input value={form.practiceAddress ?? ""} onChange={(e) => set("practiceAddress", e.target.value)} placeholder="123 Main St, City, State 12345" />
                  <div className="flex items-center gap-2 mt-1">
                    <Checkbox id="showAddress" checked={form.showAddress} onCheckedChange={(v) => set("showAddress", !!v)} />
                    <Label htmlFor="showAddress" className="text-xs cursor-pointer">Show address on public profile</Label>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                  <Button onClick={() => save(3)} disabled={saving || !form.displayName || !form.providerType || !form.statesOfPractice.length} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 3 ── */}
            {step === 3 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground bg-teal/5 border border-teal/20 rounded-lg p-3">
                  Your cultural profile is what sets Kel apart. It helps patients find a provider who truly sees them.
                </p>
                <MultiSelect label="Cultural / ethnic identity (optional)" options={CULTURAL_IDENTITIES} value={form.culturalIdentities} onChange={(v) => set("culturalIdentities", v)} />
                <MultiSelect label="Languages spoken *" options={LANGUAGES} value={form.languagesSpoken} onChange={(v) => set("languagesSpoken", v)} />
                <MultiSelect label="Faith traditions you practice in or are knowledgeable about" options={FAITH_TRADITIONS} value={form.faithTraditions} onChange={(v) => set("faithTraditions", v)} />
                <MultiSelect label="Cultural communities you have specific experience serving" options={COMMUNITIES} value={form.communitiesServed} onChange={(v) => set("communitiesServed", v)} />
                <div className="space-y-1">
                  <Label>Cultural competency training completed (if any)</Label>
                  <Textarea rows={2} value={form.culturalCompetencyTraining} onChange={(e) => set("culturalCompetencyTraining", e.target.value)} placeholder="e.g. SAMHSA Cultural Competence Training…" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Checkbox id="hasLivedExperience" checked={form.hasLivedExperience} onCheckedChange={(v) => set("hasLivedExperience", !!v)} />
                    <Label htmlFor="hasLivedExperience" className="cursor-pointer text-sm">I have lived experience relevant to the communities I serve</Label>
                  </div>
                  {form.hasLivedExperience && (
                    <Textarea rows={2} value={form.livedExperienceDescription} onChange={(e) => set("livedExperienceDescription", e.target.value)} placeholder="Brief description (optional — will not be shown publicly unless you include it in your bio)" />
                  )}
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
                  <Button onClick={() => save(4)} disabled={saving || !form.languagesSpoken.length} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 4 ── */}
            {step === 4 && (
              <div className="space-y-5">
                <MultiSelect label="Primary services offered *" options={SERVICES} value={form.servicesOffered} onChange={(v) => set("servicesOffered", v)} />
                <MultiSelect label="Specializations / conditions you work with" options={SPECIALIZATIONS} value={form.specializations} onChange={(v) => set("specializations", v)} />
                <MultiSelect label="Age groups served *" options={AGE_GROUPS} value={form.ageGroupsServed} onChange={(v) => set("ageGroupsServed", v)} />
                <MultiSelect label="Session format *" options={FORMATS} value={form.sessionFormats} onChange={(v) => set("sessionFormats", v)} />
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>Average session length</Label>
                    <Input value={form.avgSessionLength} onChange={(e) => set("avgSessionLength", e.target.value)} placeholder="e.g. 50 minutes" />
                  </div>
                  <div className="space-y-1">
                    <Label>Session fee range</Label>
                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm" value={form.feeRange} onChange={(e) => set("feeRange", e.target.value)}>
                      <option value="">Prefer not to say</option>
                      {FEE_RANGES.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>
                </div>
                <MultiSelect label="Insurance / payment accepted" options={INSURANCE} value={form.insuranceAccepted} onChange={(v) => set("insuranceAccepted", v)} />
                <div className="flex items-start gap-3 p-3 rounded-lg border border-[hsl(var(--green))]/30 bg-[hsl(var(--green))]/5">
                  <Checkbox id="acceptsWellnessRx" checked={form.acceptsWellnessRx} onCheckedChange={(v) => set("acceptsWellnessRx", !!v)} className="mt-0.5" />
                  <div>
                    <Label htmlFor="acceptsWellnessRx" className="cursor-pointer font-semibold text-sm">Accept Wellness Rx referrals from Kel Health providers</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">Kel Health providers can issue Wellness Rx recommending your services. Opting in gives priority placement in results.</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(3)}>Back</Button>
                  <Button onClick={() => save(5)} disabled={saving || !form.servicesOffered.length || !form.ageGroupsServed.length || !form.sessionFormats.length} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 5 ── */}
            {step === 5 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <Label>Professional headshot URL</Label>
                  <Input value={form.headshot} onChange={(e) => set("headshot", e.target.value)} placeholder="https://example.com/photo.jpg" />
                  <p className="text-xs text-muted-foreground">Required for the Verified badge. Must show your face clearly.</p>
                  {form.headshot && <img src={form.headshot} alt="Preview" className="h-24 w-24 rounded-full object-cover border-2 border-[hsl(var(--green))]/30 mt-2" onError={(e) => (e.currentTarget.style.display = "none")} />}
                </div>
                <div className="space-y-1">
                  <Label>Professional bio * <span className="text-xs font-normal text-muted-foreground">(500 words max)</span></Label>
                  <Textarea rows={6} value={form.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Share your professional background, training, and what makes your practice unique…" />
                  <p className="text-xs text-muted-foreground text-right">{(form.bio?.split(/\s+/).filter(Boolean).length ?? 0)} / 500 words</p>
                </div>
                <div className="space-y-1">
                  <Label>Why I do this work <span className="text-xs font-normal text-muted-foreground">(200 words max)</span></Label>
                  <Textarea rows={4} value={form.whyIDoThis} onChange={(e) => set("whyIDoThis", e.target.value)} placeholder="A personal statement about your motivation and calling…" />
                </div>
                <div className="space-y-1">
                  <Label>Approach to culturally competent care <span className="text-xs font-normal text-muted-foreground">(200 words max)</span></Label>
                  <Textarea rows={4} value={form.culturalApproach} onChange={(e) => set("culturalApproach", e.target.value)} placeholder="How do you honor cultural identity and lived experience in your practice?" />
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(4)}>Back</Button>
                  <Button onClick={() => save(6)} disabled={saving || !form.bio} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 6 — Credential Upload ── */}
            {step === 6 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground bg-amber-50 border border-amber-200 rounded-lg p-3">
                  Upload documents to support your application. You may link publicly accessible documents (Google Drive, Dropbox, or a hosted file). <strong>Do not share sensitive account credentials.</strong> Verified credential documents earn you the 🔵 Credential Verified badge.
                </p>

                <div className="space-y-4 border rounded-lg p-4 bg-white">
                  <h3 className="font-semibold text-navy flex items-center gap-2"><FileText className="h-4 w-4 text-[hsl(var(--green))]" /> Primary Credential Document</h3>
                  <p className="text-xs text-muted-foreground">
                    <strong>Clinical providers</strong> — current license matching your listed state(s).<br />
                    <strong>Wellness providers</strong> — certification document (Yoga Alliance, NASM, ACE, etc.).<br />
                    <strong>Businesses</strong> — business license or proof of operation.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Document type</Label>
                      <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm" value={form.credentialDocType} onChange={(e) => set("credentialDocType", e.target.value)}>
                        <option value="">Select…</option>
                        {CRED_DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label>Document URL (PDF or image)</Label>
                      <Input value={form.credentialDocUrl} onChange={(e) => set("credentialDocUrl", e.target.value)} placeholder="https://drive.google.com/file/…" />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 border rounded-lg p-4 bg-white">
                  <h3 className="font-semibold text-navy flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-blue-500" /> Liability Insurance <span className="text-xs font-normal text-muted-foreground">(optional but boosts trust score)</span></h3>
                  <div className="space-y-1">
                    <Label>Insurance certificate URL</Label>
                    <Input value={form.liabilityInsuranceUrl} onChange={(e) => set("liabilityInsuranceUrl", e.target.value)} placeholder="https://drive.google.com/file/…" />
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(5)}>Back</Button>
                  <Button onClick={() => save(7)} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 7 — Identity Verification ── */}
            {step === 7 && (
              <div className="space-y-5">
                <div className="p-4 rounded-lg border border-blue-200 bg-blue-50 text-sm text-blue-800 space-y-1">
                  <p className="font-semibold flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Your identity is kept strictly private</p>
                  <p>Government-issued ID is required for <strong>individual providers only</strong>. This document is <strong>never shown to patients</strong> and is stored securely for platform verification purposes only. It must match the legal name you provided in Step 2.</p>
                </div>
                {form.accountType === "individual" ? (
                  <div className="space-y-4 border rounded-lg p-4 bg-white">
                    <h3 className="font-semibold text-navy">Government-issued photo ID</h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>ID type</Label>
                        <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm" value={form.idDocType} onChange={(e) => set("idDocType", e.target.value)}>
                          <option value="">Select…</option>
                          {ID_DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label>Document URL (PDF or image)</Label>
                        <Input value={form.idDocUrl} onChange={(e) => set("idDocUrl", e.target.value)} placeholder="https://drive.google.com/file/…" />
                        <p className="text-xs text-muted-foreground">Share via a private, view-only link. Your ID is never made public.</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-lg border bg-muted/40 text-sm text-muted-foreground">
                    Identity verification via government ID is not required for business/organization accounts. Your business license uploaded in Step 6 serves as verification.
                  </div>
                )}
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(6)}>Back</Button>
                  <Button onClick={() => save(8)} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 8 — References & Reviews ── */}
            {step === 8 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground">Optional but recommended — references strengthen your application and may be contacted for premium verification.</p>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">Professional references <span className="text-xs font-normal text-muted-foreground">(up to 3)</span></Label>
                    {form.providerReferences.length < 3 && (
                      <Button type="button" variant="outline" size="sm" onClick={addRef}>+ Add reference</Button>
                    )}
                  </div>
                  {form.providerReferences.map((ref: any, i: number) => (
                    <div key={i} className="border rounded-lg p-4 space-y-3 bg-white">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-semibold text-navy">Reference {i + 1}</span>
                        {form.providerReferences.length > 1 && (
                          <button type="button" onClick={() => removeRef(i)} className="text-xs text-muted-foreground hover:text-red-500">Remove</button>
                        )}
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label>Full name</Label>
                          <Input value={ref.name} onChange={(e) => setRef(i, "name", e.target.value)} placeholder="Dr. Maria Santos" />
                        </div>
                        <div className="space-y-1">
                          <Label>Email address</Label>
                          <Input type="email" value={ref.email} onChange={(e) => setRef(i, "email", e.target.value)} placeholder="maria@hospital.org" />
                        </div>
                        <div className="space-y-1">
                          <Label>Relationship</Label>
                          <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm" value={ref.relationship} onChange={(e) => setRef(i, "relationship", e.target.value)}>
                            <option value="">Select…</option>
                            {REFERENCE_RELATIONSHIPS.map((r) => <option key={r} value={r}>{r}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border rounded-lg p-4 space-y-4 bg-white">
                  <h3 className="font-semibold text-navy flex items-center gap-2"><Link2 className="h-4 w-4 text-[hsl(var(--green))]" /> Public profile links</h3>
                  <p className="text-xs text-muted-foreground">Link your existing profiles so patients can research you further.</p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { key: "psychologyToday", label: "Psychology Today", placeholder: "https://psychologytoday.com/us/therapists/…" },
                      { key: "googleBusiness",  label: "Google Business",  placeholder: "https://g.page/…" },
                      { key: "zocdoc",          label: "Zocdoc",           placeholder: "https://www.zocdoc.com/doctor/…" },
                      { key: "yelp",            label: "Yelp",             placeholder: "https://www.yelp.com/biz/…" },
                      { key: "website",         label: "Personal / Practice website", placeholder: "https://www.yourpractice.com" },
                      { key: "instagram",       label: "Instagram",        placeholder: "https://instagram.com/yourhandle" },
                      { key: "linkedin",        label: "LinkedIn",         placeholder: "https://linkedin.com/in/yourprofile" },
                    ].map(({ key, label, placeholder }) => (
                      <div key={key} className="space-y-1">
                        <Label className="text-xs">{label}</Label>
                        <Input value={(form.publicProfileLinks as any)?.[key] ?? ""} onChange={(e) => setLink(key, e.target.value)} placeholder={placeholder} className="text-xs h-8" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(7)}>Back</Button>
                  <Button onClick={() => save(9)} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 9 — Agreement ── */}
            {step === 9 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground">Please read and agree to the following before submitting your application.</p>

                <div className="space-y-3">
                  <AgreementCheck
                    id="conduct"
                    checked={form.agreementConductSigned}
                    onCheckedChange={(v) => set("agreementConductSigned", v)}
                    label={<>I agree to the <span className="text-[hsl(var(--green))] font-semibold cursor-pointer hover:underline">Kel Provider Code of Conduct</span>. I commit to providing ethical, respectful, and professional services to all patients, regardless of background, identity, or belief.</>}
                  />
                  <AgreementCheck
                    id="cultural"
                    checked={form.agreementCulturalSigned}
                    onCheckedChange={(v) => set("agreementCulturalSigned", v)}
                    label={<>I commit to <span className="text-[hsl(var(--green))] font-semibold cursor-pointer hover:underline">culturally affirming practice</span>. I will actively work to understand and honor the cultural identities, faith traditions, and lived experiences of the patients I serve, and will not discriminate based on race, ethnicity, religion, gender identity, sexual orientation, or national origin.</>}
                  />
                  {form.acceptsWellnessRx && (
                    <AgreementCheck
                      id="wellnessrx"
                      checked={form.agreementWellnessRxSigned}
                      onCheckedChange={(v) => set("agreementWellnessRxSigned", v)}
                      label={<>I agree to the <span className="text-[hsl(var(--green))] font-semibold cursor-pointer hover:underline">Wellness Rx Referral Protocol</span>. I understand that patients referred via Wellness Rx are under the care of a licensed Kel Health provider, and I will coordinate appropriately and flag any clinical concerns.</>}
                    />
                  )}
                  <AgreementCheck
                    id="tos"
                    checked={form.agreementTosSigned}
                    onCheckedChange={(v) => set("agreementTosSigned", v)}
                    label={<>I agree to the <span className="text-[hsl(var(--green))] font-semibold cursor-pointer hover:underline">Kel Provider Terms of Service</span>. I understand that Kel Health may remove my profile for violations of these terms or the Code of Conduct.</>}
                  />
                  <AgreementCheck
                    id="privacy"
                    checked={form.agreementPrivacySigned}
                    onCheckedChange={(v) => set("agreementPrivacySigned", v)}
                    label={<>I agree to the <span className="text-[hsl(var(--green))] font-semibold cursor-pointer hover:underline">Kel Privacy Policy</span>. I understand how patient and provider data is collected, stored, and used on the platform.</>}
                  />
                </div>

                <div className="border-t pt-4 space-y-3">
                  <div className="p-3 rounded-lg bg-muted/40 text-xs text-muted-foreground space-y-1">
                    <p className="font-semibold">After submission:</p>
                    <p>1. Automated checks will run immediately (NPI validation, license format check, duplicate detection)</p>
                    <p>2. Our team manually reviews your documents within 3–5 business days</p>
                    <p>3. You'll receive email notification when your profile is approved or if we need more information</p>
                    <p>4. Verified providers are listed publicly with a tier badge (🟢 Fully Verified, 🔵 Credential Verified, or 🟡 Self-Reported)</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button variant="outline" onClick={() => setStep(8)}>Back</Button>
                    <Button variant="outline" onClick={() => save()} disabled={saving}>
                      {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null} Save draft
                    </Button>
                    <Button
                      onClick={submit}
                      disabled={
                        submitting ||
                        !form.agreementConductSigned ||
                        !form.agreementCulturalSigned ||
                        !form.agreementTosSigned ||
                        !form.agreementPrivacySigned ||
                        (form.acceptsWellnessRx && !form.agreementWellnessRxSigned)
                      }
                      className="bg-navy hover:bg-navy/90 text-white"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                      Submit for verification
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
