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
import { Check, ChevronRight, Loader2, Building2, User, Send } from "lucide-react";

// ── Lookup data ───────────────────────────────────────────────────────────────
const PROVIDER_TYPES = [
  // Clinical
  "Psychiatrist (MD / DO)", "Psychiatric Mental Health Nurse Practitioner (PMHNP-BC)",
  "Licensed Clinical Social Worker (LCSW)", "Licensed Marriage and Family Therapist (LMFT)",
  "Licensed Professional Counselor (LPC)", "Licensed Clinical Psychologist (PhD / PsyD)",
  "Primary Care Physician (MD / DO)", "Pediatric Mental Health Specialist",
  // Wellness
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

// ── Step indicator ────────────────────────────────────────────────────────────
const STEPS = [
  { num: 1, label: "Account Type" },
  { num: 2, label: "Basic Info" },
  { num: 3, label: "Cultural Profile" },
  { num: 4, label: "Services" },
  { num: 5, label: "Bio & Photos" },
];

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
            className={`px-3 py-1 rounded-full text-xs border transition-colors ${value.includes(o) ? "bg-[hsl(var(--teal))] text-white border-transparent" : "border-border text-muted-foreground hover:border-[hsl(var(--teal))] hover:text-[hsl(var(--teal))]"}`}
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
    status: "draft",
  });

  useEffect(() => {
    api("/marketplace/me")
      .then((d: any) => {
        setForm((f) => ({ ...f, ...d }));
        setStep(Math.max(1, Math.min(5, d.onboardingStep ?? 1)));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const set = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  const save = async (nextStep?: number) => {
    setSaving(true);
    try {
      const ns = nextStep ?? step;
      await api("/marketplace/onboarding", {
        method: "PUT",
        body: JSON.stringify({ ...form, onboardingStep: ns }),
      });
      if (nextStep) setStep(nextStep);
      toast.success("Progress saved.", { style: { background: "#00B4A0", color: "#fff" } });
    } catch (e: any) {
      toast.error(e.message || "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      await api("/marketplace/onboarding", { method: "PUT", body: JSON.stringify({ ...form, onboardingStep: 5 }) });
      await api("/marketplace/submit", { method: "POST" });
      toast.success("Application submitted! We'll review your profile within 3–5 business days.", { style: { background: "#00B4A0", color: "#fff" }, duration: 6000 });
      navigate("/");
    } catch (e: any) {
      toast.error(e.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  if (form.status === "pending") {
    return (
      <div className="min-h-screen grid place-items-center p-6 bg-navy" style={{ backgroundColor: "#0A1628" }}>
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-10 space-y-4">
            <div className="h-16 w-16 rounded-full bg-teal/10 text-[hsl(var(--teal))] flex items-center justify-center mx-auto">
              <Send className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-bold text-navy">Application Under Review</h2>
            <p className="text-muted-foreground">Your profile has been submitted. Our team will review it within 3–5 business days and notify you by email.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="flex justify-center mb-3">
            <div className="h-10 w-10 rounded-xl bg-[#00B4A0] flex items-center justify-center">
              <span className="text-white font-black text-base">K</span>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-navy">Join the Kel Provider Marketplace</h1>
          <p className="text-muted-foreground text-sm">Share your unique approach to care with patients who need you.</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-between">
          {STEPS.map((s, i) => (
            <div key={s.num} className="flex items-center flex-1 last:flex-none">
              <button
                onClick={() => s.num < step && setStep(s.num)}
                className={`flex flex-col items-center gap-1 ${s.num < step ? "cursor-pointer" : "cursor-default"}`}
              >
                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  s.num < step ? "bg-[hsl(var(--teal))] text-white" :
                  s.num === step ? "bg-navy text-white" :
                  "bg-muted text-muted-foreground"
                }`}>
                  {s.num < step ? <Check className="h-4 w-4" /> : s.num}
                </div>
                <span className={`text-[10px] font-medium hidden sm:block ${s.num === step ? "text-navy" : "text-muted-foreground"}`}>{s.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mx-1 ${s.num < step ? "bg-[hsl(var(--teal))]" : "bg-border"}`} />
              )}
            </div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Step {step} — {STEPS[step - 1].label}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">

            {/* ── STEP 1 ── */}
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Are you joining as an individual practitioner or as a business / organization?</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { val: "individual", Icon: User, title: "Individual Provider", desc: "A single practitioner — therapist, coach, dietitian, trainer, etc." },
                    { val: "business",   Icon: Building2, title: "Business / Organization", desc: "A gym, wellness center, spa, clinic, or community group." },
                  ].map(({ val, Icon, title, desc }) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => set("accountType", val)}
                      className={`p-5 rounded-xl border-2 text-left transition-all ${form.accountType === val ? "border-[hsl(var(--teal))] bg-[hsl(var(--teal))]/5" : "border-border hover:border-[hsl(var(--teal))]/40"}`}
                    >
                      <Icon className={`h-6 w-6 mb-2 ${form.accountType === val ? "text-[hsl(var(--teal))]" : "text-muted-foreground"}`} />
                      <div className="font-semibold text-navy">{title}</div>
                      <div className="text-xs text-muted-foreground mt-1">{desc}</div>
                    </button>
                  ))}
                </div>
                <Button onClick={() => save(2)} disabled={saving} className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Continue <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}

            {/* ── STEP 2 ── */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="legalName">Legal name *</Label>
                    <Input id="legalName" value={form.legalName} onChange={(e) => set("legalName", e.target.value)} placeholder="Dr. Jane Smith" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="displayName">Display name (shown publicly) *</Label>
                    <Input id="displayName" value={form.displayName} onChange={(e) => set("displayName", e.target.value)} placeholder="Dr. Jane Smith, LCSW" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="providerType">Provider type *</Label>
                  <select id="providerType" className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm" value={form.providerType} onChange={(e) => set("providerType", e.target.value)}>
                    <option value="">Select type…</option>
                    {PROVIDER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="licenseNumber">License / Certification # (if applicable)</Label>
                    <Input id="licenseNumber" value={form.licenseNumber} onChange={(e) => set("licenseNumber", e.target.value)} placeholder="e.g. LCSW-12345" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="issuingOrganization">Issuing organization</Label>
                    <Input id="issuingOrganization" value={form.issuingOrganization} onChange={(e) => set("issuingOrganization", e.target.value)} placeholder="e.g. California BBS, NASM" />
                  </div>
                </div>
                <MultiSelect label="State(s) of licensure / practice *" options={US_STATES} value={form.statesOfPractice} onChange={(v) => set("statesOfPractice", v)} />
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="npiNumber">NPI number (clinical providers only)</Label>
                    <Input id="npiNumber" value={form.npiNumber} onChange={(e) => set("npiNumber", e.target.value)} placeholder="1234567890" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="yearsInPractice">Years in practice</Label>
                    <Input id="yearsInPractice" type="number" value={form.yearsInPractice} onChange={(e) => set("yearsInPractice", Number(e.target.value))} placeholder="e.g. 8" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="practiceLocation">Primary practice location *</Label>
                  <Input id="practiceLocation" value={form.practiceLocation} onChange={(e) => set("practiceLocation", e.target.value)} placeholder="City, State — or 'Telehealth Only'" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="practiceAddress">Practice address (optional)</Label>
                  <Input id="practiceAddress" value={form.practiceAddress ?? ""} onChange={(e) => set("practiceAddress", e.target.value)} placeholder="123 Main St, City, State 12345" />
                  <div className="flex items-center gap-2 mt-1">
                    <Checkbox id="showAddress" checked={form.showAddress} onCheckedChange={(v) => set("showAddress", !!v)} />
                    <Label htmlFor="showAddress" className="text-xs cursor-pointer">Show address on my public profile</Label>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                  <Button onClick={() => save(3)} disabled={saving || !form.displayName || !form.providerType || !form.statesOfPractice.length} className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 3 ── */}
            {step === 3 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground bg-teal/5 border border-teal/20 rounded-lg p-3">
                  This is what sets Kel apart from every other directory. Your cultural profile helps patients find a provider who truly sees them.
                </p>
                <MultiSelect label="Cultural / ethnic identity (optional)" options={CULTURAL_IDENTITIES} value={form.culturalIdentities} onChange={(v) => set("culturalIdentities", v)} />
                <MultiSelect label="Languages spoken *" options={LANGUAGES} value={form.languagesSpoken} onChange={(v) => set("languagesSpoken", v)} />
                <MultiSelect label="Faith traditions you practice in or are knowledgeable about" options={FAITH_TRADITIONS} value={form.faithTraditions} onChange={(v) => set("faithTraditions", v)} />
                <MultiSelect label="Cultural communities you have specific experience serving" options={COMMUNITIES} value={form.communitiesServed} onChange={(v) => set("communitiesServed", v)} />
                <div className="space-y-1">
                  <Label htmlFor="culturalCompetencyTraining">Cultural competency training completed (if any)</Label>
                  <Textarea id="culturalCompetencyTraining" rows={2} value={form.culturalCompetencyTraining} onChange={(e) => set("culturalCompetencyTraining", e.target.value)} placeholder="e.g. SAMHSA Cultural Competence Training, NASW Cultural Humility Certificate…" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Checkbox id="hasLivedExperience" checked={form.hasLivedExperience} onCheckedChange={(v) => set("hasLivedExperience", !!v)} />
                    <Label htmlFor="hasLivedExperience" className="cursor-pointer text-sm">I have lived experience relevant to the communities I serve</Label>
                  </div>
                  {form.hasLivedExperience && (
                    <Textarea rows={2} value={form.livedExperienceDescription} onChange={(e) => set("livedExperienceDescription", e.target.value)} placeholder="Brief description (optional — will not be shown publicly unless you choose to include it in your bio)" />
                  )}
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
                  <Button onClick={() => save(4)} disabled={saving || !form.languagesSpoken.length} className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Save & continue <ChevronRight className="h-4 w-4 ml-1" />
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
                    <Label htmlFor="avgSessionLength">Average session length</Label>
                    <Input id="avgSessionLength" value={form.avgSessionLength} onChange={(e) => set("avgSessionLength", e.target.value)} placeholder="e.g. 50 minutes, 60 minutes" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="feeRange">Session fee range</Label>
                    <select id="feeRange" className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm" value={form.feeRange} onChange={(e) => set("feeRange", e.target.value)}>
                      <option value="">Prefer not to say</option>
                      {FEE_RANGES.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>
                </div>
                <MultiSelect label="Insurance / payment accepted" options={INSURANCE} value={form.insuranceAccepted} onChange={(v) => set("insuranceAccepted", v)} />
                <div className="flex items-start gap-3 p-3 rounded-lg border border-[hsl(var(--teal))]/30 bg-[hsl(var(--teal))]/5">
                  <Checkbox id="acceptsWellnessRx" checked={form.acceptsWellnessRx} onCheckedChange={(v) => set("acceptsWellnessRx", !!v)} className="mt-0.5" />
                  <div>
                    <Label htmlFor="acceptsWellnessRx" className="cursor-pointer font-semibold text-sm">Accept Wellness Rx referrals from Kel Health providers</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">Kel Health clinical providers can issue Wellness Rx to patients recommending your services. Opting in gives you priority placement in Wellness Rx results.</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(3)}>Back</Button>
                  <Button onClick={() => save(5)} disabled={saving || !form.servicesOffered.length || !form.ageGroupsServed.length || !form.sessionFormats.length} className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Save & continue <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 5 ── */}
            {step === 5 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <Label htmlFor="headshot">Professional headshot URL</Label>
                  <Input id="headshot" value={form.headshot} onChange={(e) => set("headshot", e.target.value)} placeholder="https://example.com/photo.jpg (must show your face clearly)" />
                  <p className="text-xs text-muted-foreground">Required for the verified badge. Must be a publicly accessible URL to a professional headshot.</p>
                  {form.headshot && <img src={form.headshot} alt="Preview" className="h-24 w-24 rounded-full object-cover border-2 border-[hsl(var(--teal))]/30 mt-2" onError={(e) => (e.currentTarget.style.display = "none")} />}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="bio">Professional bio * <span className="text-xs font-normal text-muted-foreground">(500 words max)</span></Label>
                  <Textarea id="bio" rows={6} value={form.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Share your professional background, training, approach, and what makes your practice unique…" />
                  <p className="text-xs text-muted-foreground text-right">{(form.bio?.split(/\s+/).filter(Boolean).length ?? 0)} / 500 words</p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="whyIDoThis">Why I do this work <span className="text-xs font-normal text-muted-foreground">(200 words max)</span></Label>
                  <Textarea id="whyIDoThis" rows={4} value={form.whyIDoThis} onChange={(e) => set("whyIDoThis", e.target.value)} placeholder="A personal statement about your motivation and calling…" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="culturalApproach">Approach to culturally competent care <span className="text-xs font-normal text-muted-foreground">(200 words max)</span></Label>
                  <Textarea id="culturalApproach" rows={4} value={form.culturalApproach} onChange={(e) => set("culturalApproach", e.target.value)} placeholder="How do you honor cultural identity, lived experience, and community context in your practice?" />
                </div>
                <div className="border-t pt-4 space-y-3">
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={() => setStep(4)}>Back</Button>
                    <Button variant="outline" onClick={() => save()} disabled={saving}>
                      {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null} Save draft
                    </Button>
                    <Button
                      onClick={submit}
                      disabled={submitting || !form.bio}
                      className="bg-navy hover:bg-navy/90 text-white"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                      Submit for verification
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Your profile will be reviewed by our team within 3–5 business days. You'll receive an email when it's approved.</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
