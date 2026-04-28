import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AutoSaveIndicator } from "@/components/AutoSaveIndicator";
import { useAutoSave } from "@/lib/useAutoSave";
import { Save, Loader2, X } from "lucide-react";

const HERITAGE_OPTIONS = [
  "African American / Black", "Afro-Caribbean", "African (West African)", "African (East African)",
  "African (Central/Southern)", "Mexican / Mexican American", "Puerto Rican", "Cuban",
  "Dominican", "Central American", "South American", "Haitian / Caribbean",
  "Indigenous / Native American", "South Asian (Indian, Pakistani, Bangladeshi)",
  "East Asian (Chinese, Japanese, Korean)", "Southeast Asian (Filipino, Vietnamese, Thai)",
  "Middle Eastern / Arab", "South Asian – Sri Lankan / Nepali", "Pacific Islander",
  "White / European", "Mixed / Multi-racial", "Prefer to self-describe",
];

const FAITH_OPTIONS = [
  "Christianity (non-denominational)", "Catholic", "Baptist", "Pentecostal / Charismatic",
  "Islam (Sunni)", "Islam (Shia)", "Judaism (Reform)", "Judaism (Orthodox)",
  "Buddhism", "Hinduism", "Sikhism", "Indigenous / Traditional Spirituality",
  "Yoruba / Ifa", "Vodou / Vodun", "Rastafari", "Mindfulness / Secular",
  "Agnostic", "Atheist", "Prefer not to say", "Other",
];

const FAMILY_OPTIONS = [
  { value: "individual",         label: "Individual / Living alone"     },
  { value: "couple",             label: "Couple"                         },
  { value: "nuclear",            label: "Nuclear family"                 },
  { value: "multigenerational",  label: "Multigenerational household"    },
  { value: "extended",           label: "Extended family"                },
  { value: "chosen_family",      label: "Chosen / Found family"          },
  { value: "co_parenting",       label: "Co-parenting arrangement"       },
  { value: "other",              label: "Other"                          },
];

const COMMUNITY_ROLES = [
  "Elder / Matriarch / Patriarch", "Parent / Guardian", "Caregiver",
  "Community leader / Organizer", "Faith leader / Clergy", "Sibling",
  "Youth / Young adult", "Grandparent", "Single adult", "Immigrant / Refugee",
  "First-generation professional", "Other",
];

const CAREER_OPTIONS = [
  "Healthcare / Medicine", "Education / Teaching", "Social Work / Human Services",
  "Religious / Clergy", "Business / Entrepreneurship", "Technology",
  "Arts / Creative", "Law / Legal", "Finance / Accounting", "Trades / Labor",
  "Military / Veterans", "Homemaker / Caregiver (full-time)", "Student",
  "Government / Public Service", "Agriculture / Farming", "Retired",
  "Unemployed / Seeking", "Other",
];

function MultiSelect({
  options, selected, onChange, max = 3, placeholder,
}: {
  options: string[];
  selected: string[];
  onChange: (v: string[]) => void;
  max?: number;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  const toggle = (v: string) => {
    if (selected.includes(v)) {
      onChange(selected.filter((x) => x !== v));
    } else if (selected.length < max) {
      onChange([...selected, v]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5 min-h-9 p-2 border rounded-md bg-background cursor-pointer" onClick={() => setOpen((o) => !o)}>
        {selected.length === 0 && <span className="text-sm text-muted-foreground">{placeholder ?? "Select…"}</span>}
        {selected.map((s) => (
          <Badge key={s} variant="secondary" className="gap-1 pr-1 text-xs">
            {s}
            <button
              onClick={(e) => { e.stopPropagation(); onChange(selected.filter((x) => x !== s)); }}
              className="hover:text-destructive"
            ><X className="h-3 w-3" /></button>
          </Badge>
        ))}
      </div>
      {open && (
        <div className="border rounded-md shadow-md bg-background p-2 max-h-52 overflow-y-auto space-y-0.5 z-10">
          {options.map((o) => {
            const sel = selected.includes(o);
            const disabled = !sel && selected.length >= max;
            return (
              <button
                key={o}
                disabled={disabled}
                onClick={() => toggle(o)}
                className={`w-full text-left text-sm px-3 py-1.5 rounded transition-colors ${sel ? "bg-teal-50 text-teal-800 font-medium" : disabled ? "text-muted-foreground/40 cursor-not-allowed" : "hover:bg-muted"}`}
              >
                {sel ? "✓ " : ""}{o}
              </button>
            );
          })}
          <button onClick={() => setOpen(false)} className="w-full text-xs text-center text-muted-foreground hover:text-foreground pt-1.5 border-t mt-1">Done</button>
        </div>
      )}
      {max > 1 && <p className="text-xs text-muted-foreground">{selected.length}/{max} selected</p>}
    </div>
  );
}

export default function PatientCulturalLens() {
  const [d, setD] = useState<any | null>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/dashboard/patient").then((r: any) => {
      setD(r);
      const heritageRaw = r.patient.heritage ?? r.patient.culturalIdentity ?? "";
      const heritageArr = Array.isArray(heritageRaw) ? heritageRaw : (heritageRaw ? [heritageRaw] : []);
      setForm({
        culturalIdentity: r.patient.culturalIdentity ?? "",
        heritage: heritageArr,
        faithTradition: r.patient.faithTradition ?? "",
        familyStructure: r.patient.familyStructure ?? "",
        communityRole: r.patient.communityRole ?? "",
        career: r.patient.career ?? "",
        languages: (r.patient.languages ?? []).join(", "),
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
        culturalIdentity: form.heritage.join(", ") || form.culturalIdentity,
      }),
    });
    setSaving(false);
  };

  const { status: autoStatus } = useAutoSave(doSave, Object.values(form));
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  if (!d) return (
    <div className="p-8 flex items-center gap-2 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" /> Loading…
    </div>
  );

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">My Cultural Identity</h1>
        <p className="text-muted-foreground mt-1">
          This shapes how your provider understands and serves you. Update it any time — this is your story.
        </p>
      </div>

      {/* Heritage & Identity */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Heritage & Identity</CardTitle>
            <AutoSaveIndicator status={autoStatus} />
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <Label className="mb-1.5 block">Ethnicity / Heritage <span className="text-muted-foreground font-normal">(select up to 3)</span></Label>
            <MultiSelect
              options={HERITAGE_OPTIONS}
              selected={form.heritage ?? []}
              onChange={(v) => set("heritage", v)}
              max={3}
              placeholder="Select your heritage backgrounds…"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Faith / Spiritual Tradition</Label>
              <Select value={form.faithTradition ?? ""} onValueChange={(v) => set("faithTradition", v)}>
                <SelectTrigger><SelectValue placeholder="Select tradition…" /></SelectTrigger>
                <SelectContent className="max-h-64 overflow-y-auto">
                  {FAITH_OPTIONS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">Languages <span className="text-muted-foreground font-normal">(comma-separated)</span></Label>
              <Input value={form.languages ?? ""} onChange={(e) => set("languages", e.target.value)} placeholder="English, Spanish…" />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Family Structure</Label>
              <Select value={form.familyStructure ?? ""} onValueChange={(v) => set("familyStructure", v)}>
                <SelectTrigger><SelectValue placeholder="Select structure…" /></SelectTrigger>
                <SelectContent>
                  {FAMILY_OPTIONS.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">Role in Family / Community</Label>
              <Select value={form.communityRole ?? ""} onValueChange={(v) => set("communityRole", v)}>
                <SelectTrigger><SelectValue placeholder="Select role…" /></SelectTrigger>
                <SelectContent>
                  {COMMUNITY_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Career & Position */}
      <Card>
        <CardHeader>
          <CardTitle>Position & Career</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Career / Industry</Label>
              <Select value={form.career ?? ""} onValueChange={(v) => set("career", v)}>
                <SelectTrigger><SelectValue placeholder="Select your field…" /></SelectTrigger>
                <SelectContent className="max-h-64 overflow-y-auto">
                  {CAREER_OPTIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">Provider Matching Preference</Label>
              <Select value={form.matchPreference ?? "no_preference"} onValueChange={(v) => set("matchPreference", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Prioritize cultural / language match</SelectItem>
                  <SelectItem value="no">No preference for cultural match</SelectItem>
                  <SelectItem value="no_preference">No preference</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History & Context */}
      <Card>
        <CardHeader>
          <CardTitle>History & Context</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="mb-1.5 block">Immigration / Generational History</Label>
            <Textarea rows={2} value={form.immigrationHistory ?? ""} onChange={(e) => set("immigrationHistory", e.target.value)} placeholder="Describe your family's journey, generation in country, etc." />
          </div>
          <div>
            <Label className="mb-1.5 block">Cultural Strengths & Support</Label>
            <Textarea rows={2} value={form.culturalStrengths ?? ""} onChange={(e) => set("culturalStrengths", e.target.value)} placeholder="What supports, traditions, or practices give you strength?" />
          </div>
          <div>
            <Label className="mb-1.5 block">Prior Care Experiences We Should Know About</Label>
            <Textarea rows={2} value={form.priorNegativeExperiences ?? ""} onChange={(e) => set("priorNegativeExperiences", e.target.value)} placeholder="Any past negative experiences with healthcare or providers?" />
          </div>

          <Button onClick={doSave} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
            {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Saving…</> : <><Save className="h-4 w-4 mr-1.5" /> Save Profile</>}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
