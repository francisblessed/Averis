import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import { Plus, Flame, Star, Loader2, ChevronRight, Check, Lock, TrendingUp, Activity } from "lucide-react";

const DOMAINS = [
  { key: "Body",      label: "Body",      color: "#00B4A0", emoji: "💚", bg: "bg-teal-50",   ring: "teal"    },
  { key: "Nutrition", label: "Nutrition", color: "#639922", emoji: "🌿", bg: "bg-green-50",  ring: "green"   },
  { key: "Community", label: "Community", color: "#378ADD", emoji: "🤝", bg: "bg-blue-50",   ring: "blue"    },
  { key: "Spirit",    label: "Spirit",    color: "#BA7517", emoji: "✨", bg: "bg-amber-50",  ring: "amber"   },
  { key: "Mind",      label: "Mind",      color: "#7F77DD", emoji: "🧠", bg: "bg-purple-50", ring: "purple"  },
] as const;

const DOMAIN_ACTIVITIES: Record<string, string[]> = {
  Body: [
    "Gym workout", "Walk or run", "Swimming", "Dance", "Cycling",
    "Home workout", "Sports", "Stretching", "Physical therapy", "Other movement",
  ],
  Nutrition: [
    "Cooked a healthy meal at home", "Followed a nutrition plan", "Avoided processed food today",
    "Drank 8+ glasses of water", "Tried a new culturally meaningful recipe",
    "Meal prepped for the week", "Met with nutritionist", "Fasting",
    "Took vitamins/supplements", "Other nutrition goal",
  ],
  Community: [
    "Called or visited a friend or family member", "Attended a community event",
    "Joined a support group meeting", "Volunteered", "Attended a class or workshop",
    "Had a meaningful conversation", "Spent quality time with family",
    "Attended a cultural or community celebration", "Helped someone else",
    "Other connection activity",
  ],
  Spirit: [
    "Bible reading", "Quran reading", "Torah/religious text reading",
    "Prayer", "Attended church / mosque / synagogue / temple / place of worship",
    "Bible study group or religious class", "Meditation", "Sound bath",
    "Spiritual cleansing", "Yoga", "Pilates", "Breathwork / Pranayama",
    "Journaling (spiritual reflection)", "Gratitude practice",
    "Reading spiritual or inspirational book", "Positive affirmations",
    "Nature walk or grounding", "Cultural or ancestral practice",
    "Fasting (spiritual)", "Serving others / acts of kindness", "Other spiritual practice",
  ],
  Mind: [
    "Completed a therapy homework assignment", "Used a coping skill today",
    "Slept 7+ hours", "Avoided a known trigger successfully",
    "Completed a mindfulness exercise", "Used the Kel app today",
    "Attended a session", "Did something that brought me joy",
    "Reached out for help when struggling", "Other mental wellness activity",
  ],
};

const DURATIONS = ["15 min", "30 min", "45 min", "1 hr", "1.5 hr", "2 hr+"];
const INTENSITIES = ["Light", "Moderate", "Intense"];
const COPING_SKILLS = ["Deep breathing", "Grounding", "Journaling", "Distraction", "Calling someone", "Other"];
const PRAYER_TYPES = ["Morning", "Evening", "Gratitude", "Intercession", "General"];
const YOGA_STYLES = ["Hatha", "Vinyasa", "Kundalini", "Restorative", "Other"];
const PILATES_TYPES = ["Mat", "Reformer", "Other"];
const WHO_WITH = ["Family", "Friend", "Community", "Colleague", "Support group"];

const TIER_META = {
  bronze:   { label: "Bronze",   color: "text-amber-600",  bg: "bg-amber-100",   stars: [1, 2] },
  silver:   { label: "Silver",   color: "text-gray-500",   bg: "bg-gray-100",    stars: [3] },
  gold:     { label: "Gold",     color: "text-yellow-600", bg: "bg-yellow-100",  stars: [4] },
  platinum: { label: "Platinum", color: "text-teal-600",   bg: "bg-teal-100",    stars: [5] },
};

function RingProgress({ score, color, size = 88 }: { score: number; color: string; size?: number }) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const cx = size / 2;
  const cy = size / 2;
  return (
    <svg width={size} height={size} aria-hidden="true">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e5e7eb" strokeWidth={stroke} />
      <circle
        cx={cx} cy={cy} r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%", transition: "stroke-dashoffset 0.6s ease" }}
      />
    </svg>
  );
}

function MoodPicker({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  const emojis = ["😔", "😐", "🙂", "😊", "🤩"];
  return (
    <div className="flex gap-2">
      {emojis.map((e, i) => (
        <button
          key={i}
          type="button"
          className={`text-2xl rounded-lg p-1.5 border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--teal))] ${value === i + 1 ? "border-[hsl(var(--teal))] bg-teal/10" : "border-transparent hover:border-muted"}`}
          onClick={() => onChange(i + 1)}
          aria-label={`Mood ${i + 1}`}
          aria-pressed={value === i + 1}
        >
          {e}
        </button>
      ))}
    </div>
  );
}

function PresencePicker({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  const labels = ["Distracted", "Wandering", "Present", "Connected", "Fully here"];
  return (
    <div className="flex gap-1 flex-wrap">
      {labels.map((l, i) => (
        <button
          key={i}
          type="button"
          className={`px-2.5 py-1 rounded-full text-xs border transition-colors focus-visible:outline-none ${value === i + 1 ? "bg-amber-500 text-white border-amber-500" : "border-muted text-muted-foreground hover:border-amber-400"}`}
          onClick={() => onChange(i + 1)}
          aria-pressed={value === i + 1}
        >
          {i + 1} · {l}
        </button>
      ))}
    </div>
  );
}

function LogActivityModal({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const [step, setStep] = useState<"domain" | "activity" | "form">("domain");
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<string | null>(null);
  const [showMindBlock, setShowMindBlock] = useState(false);

  const [duration, setDuration] = useState("");
  const [intensity, setIntensity] = useState("");
  const [mood, setMood] = useState<number | null>(null);
  const [presenceFeeling, setPresenceFeeling] = useState<number | null>(null);
  const [oneWord, setOneWord] = useState("");
  const [notes, setNotes] = useState("");
  const [privateNote, setPrivateNote] = useState("");
  const [extraData, setExtraData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setStep("domain"); setSelectedDomain(null); setSelectedActivity(null);
    setShowMindBlock(false); setDuration(""); setIntensity(""); setMood(null);
    setPresenceFeeling(null); setOneWord(""); setNotes(""); setPrivateNote("");
    setExtraData({}); setSaving(false);
  };

  const handleDomainSelect = (d: string) => {
    setSelectedDomain(d);
    setStep("activity");
  };

  const handleActivitySelect = (a: string) => {
    setSelectedActivity(a);
    setStep("form");
  };

  const handleSubmit = async () => {
    if (!selectedDomain || !selectedActivity) return;
    setSaving(true);
    try {
      const body: Record<string, any> = {
        domain: selectedDomain, activityType: selectedActivity,
        duration: duration || null, intensity: intensity || null,
        mood: mood || null, presenceFeeling: presenceFeeling || null,
        oneWord: oneWord || null, notes: notes || null,
        privateNote: privateNote || null,
        extraData: Object.keys(extraData).length ? extraData : null,
      };
      await api("/activities", { method: "POST", body: JSON.stringify(body) });
      toast.success("Activity logged! Great work on your wellness journey.", {
        style: { background: "#00B4A0", color: "#fff" },
      });
      onSaved();
      reset();
      onClose();
    } catch {
      toast.error("Could not save activity. Please try again.", {
        style: { background: "#E8593C", color: "#fff" },
      });
    } finally {
      setSaving(false);
    }
  };

  const domain = DOMAINS.find((d) => d.key === selectedDomain);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { reset(); onClose(); } }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-navy">
            <Plus className="h-5 w-5 text-[hsl(var(--teal))]" />
            {step === "domain" ? "Log an Activity" : step === "activity" ? `${selectedDomain} — Choose Activity` : `Log ${selectedActivity}`}
          </DialogTitle>
        </DialogHeader>

        {step === "domain" && (
          <div className="grid grid-cols-1 gap-2 mt-2">
            {DOMAINS.map((d) => (
              <button
                key={d.key}
                className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-colors hover:border-[hsl(var(--teal))]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--teal))] ${d.bg}`}
                onClick={() => handleDomainSelect(d.key)}
                style={{ borderColor: `${d.color}30` }}
              >
                <span className="text-2xl">{d.emoji}</span>
                <div className="flex-1">
                  <div className="font-semibold text-navy">{d.label}</div>
                  <div className="text-xs text-muted-foreground">{DOMAIN_ACTIVITIES[d.key].length} activities to choose from</div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        )}

        {step === "activity" && selectedDomain && (
          <div className="space-y-2 mt-2">
            {selectedDomain === "Mind" && (
              <div className="rounded-lg border border-purple-200 bg-purple-50 p-3 text-sm text-purple-800 mb-3">
                <div className="flex items-start gap-2">
                  <Lock className="h-4 w-4 mt-0.5 shrink-0" />
                  <p>Your Mind wellness score is updated by your care team at each visit. Log your activities here — they count toward your Self-Care Effort score.</p>
                </div>
              </div>
            )}
            <div className="max-h-[50vh] overflow-y-auto space-y-1.5">
              {DOMAIN_ACTIVITIES[selectedDomain].map((a) => (
                <button
                  key={a}
                  className="w-full text-left px-4 py-2.5 rounded-lg border hover:bg-muted/60 text-sm font-medium text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--teal))] flex items-center justify-between"
                  onClick={() => handleActivitySelect(a)}
                >
                  {a}
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 ml-2" />
                </button>
              ))}
            </div>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setStep("domain")}>← Back</Button>
          </div>
        )}

        {step === "form" && selectedDomain && selectedActivity && (
          <div className="space-y-4 mt-2">
            {selectedActivity === "Reached out for help when struggling" && (
              <div className="rounded-lg border border-teal/30 bg-teal/5 p-3 text-sm text-[hsl(var(--teal))] font-medium">
                That took courage. +30 points for this brave action.
              </div>
            )}

            {selectedDomain === "Body" && (
              <>
                {selectedActivity === "Walk or run" && (
                  <div>
                    <Label>Distance (optional)</Label>
                    <Input placeholder="e.g. 3 miles, 5 km" value={extraData.distance ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, distance: e.target.value }))} />
                  </div>
                )}
                {selectedActivity === "Sports" && (
                  <div>
                    <Label>Which sport?</Label>
                    <Input placeholder="e.g. Basketball, Tennis, Soccer" value={extraData.sport ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, sport: e.target.value }))} />
                  </div>
                )}
                <div>
                  <Label>Duration</Label>
                  <Select value={duration} onValueChange={setDuration}>
                    <SelectTrigger><SelectValue placeholder="How long?" /></SelectTrigger>
                    <SelectContent>{DURATIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Intensity</Label>
                  <Select value={intensity} onValueChange={setIntensity}>
                    <SelectTrigger><SelectValue placeholder="How hard did you push?" /></SelectTrigger>
                    <SelectContent>{INTENSITIES.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </>
            )}

            {selectedDomain === "Spirit" && (
              <>
                {selectedActivity === "Bible reading" && (
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label>Book (optional)</Label><Input placeholder="e.g. Psalms" value={extraData.book ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, book: e.target.value }))} /></div>
                    <div><Label>Chapter (optional)</Label><Input placeholder="e.g. 23" value={extraData.chapter ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, chapter: e.target.value }))} /></div>
                  </div>
                )}
                {selectedActivity === "Quran reading" && (
                  <div><Label>Surah (optional)</Label><Input placeholder="e.g. Al-Fatiha" value={extraData.surah ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, surah: e.target.value }))} /></div>
                )}
                {selectedActivity === "Prayer" && (
                  <div>
                    <Label>Prayer type</Label>
                    <Select value={extraData.prayerType ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, prayerType: v }))}>
                      <SelectTrigger><SelectValue placeholder="What kind of prayer?" /></SelectTrigger>
                      <SelectContent>{PRAYER_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {selectedActivity === "Meditation" && (
                  <div>
                    <Label>Duration (optional)</Label>
                    <Select value={duration} onValueChange={setDuration}>
                      <SelectTrigger><SelectValue placeholder="How long?" /></SelectTrigger>
                      <SelectContent>{DURATIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {selectedActivity === "Yoga" && (
                  <div>
                    <Label>Style</Label>
                    <Select value={extraData.yogaStyle ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, yogaStyle: v }))}>
                      <SelectTrigger><SelectValue placeholder="Choose style" /></SelectTrigger>
                      <SelectContent>{YOGA_STYLES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {selectedActivity === "Pilates" && (
                  <div>
                    <Label>Type</Label>
                    <Select value={extraData.pilatesType ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, pilatesType: v }))}>
                      <SelectTrigger><SelectValue placeholder="Choose type" /></SelectTrigger>
                      <SelectContent>{PILATES_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {selectedActivity === "Spiritual cleansing" && (
                  <div><Label>Describe (optional)</Label><Input placeholder="e.g. Smudging, salt bath…" value={extraData.cleansingType ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, cleansingType: e.target.value }))} /></div>
                )}
                {selectedActivity === "Reading spiritual or inspirational book" && (
                  <div><Label>Book title (optional)</Label><Input placeholder="What are you reading?" value={extraData.bookTitle ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, bookTitle: e.target.value }))} /></div>
                )}
                {selectedActivity === "Positive affirmations" && (
                  <div><Label>How many? (optional)</Label><Input type="number" placeholder="e.g. 5" value={extraData.affirmationCount ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, affirmationCount: e.target.value }))} /></div>
                )}
                {selectedActivity === "Cultural or ancestral practice" && (
                  <div><Label>Describe your practice</Label><Input placeholder="Describe it in your own words" value={extraData.culturalPractice ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, culturalPractice: e.target.value }))} /></div>
                )}
                <div>
                  <Label className="mb-2 block">How present did you feel?</Label>
                  <PresencePicker value={presenceFeeling} onChange={setPresenceFeeling} />
                </div>
                <div>
                  <Label>One word to describe the experience (optional)</Label>
                  <Input placeholder="e.g. Peaceful, Grounded, Joyful…" value={oneWord} onChange={(e) => setOneWord(e.target.value)} maxLength={30} />
                </div>
                <div>
                  <Label>Private reflection (never shared with your provider)</Label>
                  <Textarea rows={3} placeholder="Write freely — this is just for you." value={privateNote} onChange={(e) => setPrivateNote(e.target.value)} />
                </div>
              </>
            )}

            {selectedDomain === "Community" && (
              <div>
                <Label>Who was it with? (optional)</Label>
                <Select value={extraData.whoWith ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, whoWith: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>{WHO_WITH.map((w) => <SelectItem key={w} value={w}>{w}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}

            {selectedDomain === "Mind" && selectedActivity === "Used a coping skill today" && (
              <div>
                <Label>Which coping skill?</Label>
                <Select value={extraData.copingSkill ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, copingSkill: v }))}>
                  <SelectTrigger><SelectValue placeholder="Choose skill" /></SelectTrigger>
                  <SelectContent>{COPING_SKILLS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}

            {selectedDomain === "Nutrition" && selectedActivity === "Fasting" && (
              <div><Label>Fasting type</Label><Input placeholder="e.g. Intermittent, Ramadan, health fast" value={extraData.fastingType ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, fastingType: e.target.value }))} /></div>
            )}
            {selectedDomain === "Mind" && selectedActivity === "Did something that brought me joy" && (
              <div><Label>What was it?</Label><Input placeholder="Describe what brought you joy" value={extraData.joyActivity ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, joyActivity: e.target.value }))} /></div>
            )}

            {selectedDomain !== "Spirit" && (
              <>
                <div>
                  <Label className="mb-2 block">
                    {selectedDomain === "Mind" ? "How do you feel?" : "How do you feel after?"}
                  </Label>
                  <MoodPicker value={mood} onChange={setMood} />
                </div>
                <div>
                  <Label>Notes (optional)</Label>
                  <Textarea rows={2} placeholder="Any notes about this activity?" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </>
            )}

            {selectedDomain === "Spirit" && (
              <div>
                <Label>Notes (optional)</Label>
                <Textarea rows={2} placeholder="Any additional notes?" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            )}

            <div className="flex justify-between pt-2 border-t">
              <Button variant="ghost" onClick={() => setStep("activity")}>← Back</Button>
              <Button
                className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90"
                onClick={handleSubmit}
                disabled={saving}
              >
                {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Saving…</> : <><Check className="h-4 w-4 mr-1.5" /> Log Activity</>}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function fmtTime(d: string | Date) {
  return new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function PatientSelfTracking() {
  const [summary, setSummary] = useState<any | null>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [loadingSum, setLoadingSum] = useState(true);
  const [loadingActs, setLoadingActs] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const s = await api("/activities/summary");
      setSummary(s);
    } catch {
      setSummary(null);
    } finally {
      setLoadingSum(false);
    }
  }, []);

  const loadActivities = useCallback(async () => {
    try {
      const a = await api("/activities?limit=20");
      setActivities(a);
    } catch {
      setActivities([]);
    } finally {
      setLoadingActs(false);
    }
  }, []);

  useEffect(() => { loadSummary(); loadActivities(); }, [loadSummary, loadActivities]);

  const handleSaved = () => { loadSummary(); loadActivities(); };

  const wellnessScore = summary?.wellnessScore ?? 0;
  const stars = summary?.stars ?? 0;
  const tier = (summary?.tier ?? "bronze") as keyof typeof TIER_META;
  const tierMeta = TIER_META[tier];

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy">My Progress</h1>
          <p className="text-muted-foreground mt-1">Your personal wellness activity log — owned by you.</p>
        </div>
        <Button
          className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 shrink-0"
          onClick={() => setShowModal(true)}
          aria-label="Log a new wellness activity"
        >
          <Plus className="h-4 w-4 mr-1.5" /> Log Activity
        </Button>
      </div>

      {loadingSum ? (
        <Card><CardContent className="p-8 flex items-center justify-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading your progress…</CardContent></Card>
      ) : (
        <>
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-wrap gap-6 items-center justify-center">
                {DOMAINS.map((d) => {
                  const score = summary?.domainScores?.[d.key] ?? 0;
                  const isMind = d.key === "Mind";
                  const selfCare = isMind ? score : null;
                  return (
                    <div key={d.key} className="flex flex-col items-center gap-1.5 text-center w-[88px]">
                      <div className="relative">
                        <RingProgress score={score} color={d.color} />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-lg font-bold tabular-nums" style={{ color: d.color }}>{score}</span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-navy">{d.label}</span>
                      {isMind && (
                        <span className="text-[10px] text-[hsl(var(--teal))] font-medium leading-tight">Self-Care Effort</span>
                      )}
                      <span className="text-[11px] text-muted-foreground">{score}%</span>
                    </div>
                  );
                })}

                <div className="flex flex-col items-center gap-2 pl-4 border-l ml-2">
                  <div className="text-4xl font-bold text-navy tabular-nums">{wellnessScore}</div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${i < stars ? "fill-yellow-400 text-yellow-400" : "text-muted"}`}
                      />
                    ))}
                  </div>
                  <Badge className={`text-xs ${tierMeta.bg} ${tierMeta.color} border-0`}>
                    {tierMeta.label}
                  </Badge>
                  <div className="text-xs text-muted-foreground">Wellness Score</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t justify-center text-center">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-500" aria-hidden="true" />
                  <div>
                    <div className="text-lg font-bold text-navy tabular-nums">{summary?.streakDays ?? 0}</div>
                    <div className="text-xs text-muted-foreground">Day streak</div>
                  </div>
                </div>
                <div className="w-px bg-border self-stretch" />
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-[hsl(var(--teal))]" aria-hidden="true" />
                  <div>
                    <div className="text-lg font-bold text-navy tabular-nums">{summary?.weeklyActivities ?? 0}</div>
                    <div className="text-xs text-muted-foreground">This week</div>
                  </div>
                </div>
                <div className="w-px bg-border self-stretch" />
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-[hsl(var(--teal))]" aria-hidden="true" />
                  <div>
                    <div className="text-lg font-bold text-navy tabular-nums">{summary?.weeklyDomains ?? 0}/5</div>
                    <div className="text-xs text-muted-foreground">Domains touched</div>
                  </div>
                </div>
              </div>

              {summary?.weeklyActivities > 0 && (
                <p className="text-sm text-center text-muted-foreground mt-3">
                  This week: <strong className="text-navy">{summary.weeklyActivities} {summary.weeklyActivities === 1 ? "activity" : "activities"}</strong> logged across <strong className="text-navy">{summary.weeklyDomains} {summary.weeklyDomains === 1 ? "domain" : "domains"}</strong>
                </p>
              )}
            </CardContent>
          </Card>

          {summary?.streakDays === 0 && activities.length === 0 && (
            <Card className="border-teal/20">
              <CardContent className="py-10 text-center flex flex-col items-center gap-3">
                <div className="h-14 w-14 rounded-full bg-teal/10 flex items-center justify-center text-2xl" aria-hidden="true">🌱</div>
                <div>
                  <p className="font-semibold text-navy">Start your wellness journey</p>
                  <p className="text-sm text-muted-foreground mt-1 max-w-xs">Log your first activity and start building your daily streak.</p>
                </div>
                <Button className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90" onClick={() => setShowModal(true)}>
                  <Plus className="h-4 w-4 mr-1.5" /> Log your first activity
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {!loadingActs && activities.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Recent Activity</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {activities.map((a) => {
              const d = DOMAINS.find((x) => x.key === a.domain);
              return (
                <div key={a.id} className="flex items-start gap-3 border-b pb-2 last:border-0 last:pb-0">
                  <span className="text-xl shrink-0 mt-0.5" aria-hidden="true">{d?.emoji ?? "⭐"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-navy text-sm">{a.activityType}</span>
                      <Badge variant="outline" className="text-xs" style={{ borderColor: `${d?.color}50`, color: d?.color }}>{a.domain}</Badge>
                      {a.duration && <Badge variant="secondary" className="text-xs">{a.duration}</Badge>}
                      {a.intensity && <Badge variant="secondary" className="text-xs">{a.intensity}</Badge>}
                    </div>
                    {a.notes && <p className="text-xs text-muted-foreground mt-0.5 truncate">{a.notes}</p>}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xs font-semibold text-[hsl(var(--teal))]">+{a.pointsEarned} pts</div>
                    <div className="text-[11px] text-muted-foreground">{fmtTime(a.loggedAt)}</div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <LogActivityModal open={showModal} onClose={() => setShowModal(false)} onSaved={handleSaved} />
    </div>
  );
}
