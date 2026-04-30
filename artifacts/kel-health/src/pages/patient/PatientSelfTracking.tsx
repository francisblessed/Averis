import confetti from "canvas-confetti";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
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
import { Plus, Flame, Star, Loader2, ChevronRight, Check, Lock, TrendingUp, Activity, Trophy } from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────
const DOMAINS = [
  { key: "Body",      label: "Body",      color: "#277458", emoji: "💪", bg: "bg-teal-50"   },
  { key: "Nutrition", label: "Nutrition", color: "#639922", emoji: "🥗", bg: "bg-green-50"  },
  { key: "Community", label: "Community", color: "#378ADD", emoji: "🤝", bg: "bg-blue-50"   },
  { key: "Spirit",    label: "Spirit",    color: "#BA7517", emoji: "✨", bg: "bg-amber-50"  },
  { key: "Mind",      label: "Mind",      color: "#7F77DD", emoji: "🧠", bg: "bg-purple-50" },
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
const WHO_WITH = ["Family", "Friend", "Community", "Colleague", "Support group"];

const LEVELS = [
  { name: "Wellness Starter",   stars: 1, color: "#9CA3AF", badge: "⬜", bg: "#F9FAFB", minPts: 0    },
  { name: "Wellness Explorer",  stars: 2, color: "#CD7F32", badge: "🥉", bg: "#FEF9EE", minPts: 200  },
  { name: "Wellness Builder",   stars: 3, color: "#C0C0C0", badge: "🥈", bg: "#F8FAFC", minPts: 500  },
  { name: "Wellness Champion",  stars: 4, color: "#FFD700", badge: "🥇", bg: "#FFFBEB", minPts: 1000 },
  { name: "Wellness Legend",    stars: 5, color: "#E5E4E2", badge: "💎", bg: "#0A1628", minPts: 2000, dark: true as const },
];

const DOMAIN_MEDAL_COLORS: Record<string, string> = {
  Body: "#277458", Nutrition: "#639922", Community: "#378ADD", Spirit: "#BA7517", Mind: "#7F77DD",
};
const DOMAIN_MEDAL_EMOJIS: Record<string, string> = {
  Body: "💪", Nutrition: "🥗", Community: "🤝", Spirit: "✨", Mind: "🧠",
};
const STREAK_BADGES: Record<string, { name: string; emoji: string; days: number }> = {
  week_warrior: { name: "Week Warrior",  emoji: "🎗️",  days: 7  },
  month_strong: { name: "Month Strong",  emoji: "🔥", days: 30 },
  unstoppable:  { name: "Unstoppable",   emoji: "🏆", days: 90 },
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function RingProgress({
  score, color, size = 88, label,
}: { score: number; color: string; size?: number; label?: string }) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const cx = size / 2; const cy = size / 2;
  return (
    <svg width={size} height={size} aria-label={label} role="img">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e5e7eb" strokeWidth={stroke} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%", transition: "stroke-dashoffset 0.7s ease" }} />
    </svg>
  );
}

function MindDualRing({
  clinicalScore,
  effortScore,
  size = 88,
}: {
  clinicalScore: number | null;
  effortScore: number;
  size?: number;
}) {
  const strokeOuter = 9;
  const gap = 4;
  const strokeInner = 7;
  const rOuter = (size - strokeOuter) / 2;
  const rInner = rOuter - strokeOuter / 2 - gap - strokeInner / 2;
  const circumOuter = 2 * Math.PI * rOuter;
  const circumInner = 2 * Math.PI * rInner;
  const offsetOuter = clinicalScore !== null
    ? circumOuter * (1 - Math.max(0, Math.min(100, clinicalScore)) / 100)
    : circumOuter;
  const offsetInner = circumInner * (1 - Math.max(0, Math.min(100, effortScore)) / 100);
  const cx = size / 2; const cy = size / 2;

  return (
    <svg width={size} height={size} role="img"
      aria-label={`Mind — Clinical score: ${clinicalScore ?? "n/a"}, Self-care effort: ${effortScore}%`}
    >
      {/* Track rings */}
      <circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="#e5e7eb" strokeWidth={strokeOuter} />
      <circle cx={cx} cy={cy} r={rInner} fill="none" stroke="#e5e7eb" strokeWidth={strokeInner} />
      {/* Outer ring — clinical score */}
      {clinicalScore !== null && (
        <circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="#7F77DD" strokeWidth={strokeOuter}
          strokeDasharray={circumOuter} strokeDashoffset={offsetOuter} strokeLinecap="round"
          style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%", transition: "stroke-dashoffset 0.7s ease" }} />
      )}
      {/* Inner ring — self-care effort */}
      <circle cx={cx} cy={cy} r={rInner} fill="none" stroke="#a5b4fc" strokeWidth={strokeInner}
        strokeDasharray={circumInner} strokeDashoffset={offsetInner} strokeLinecap="round"
        style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%", transition: "stroke-dashoffset 0.7s ease" }} />
    </svg>
  );
}

function MoodPicker({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  const emojis = ["😔", "😐", "🙂", "😊", "🤩"];
  return (
    <div className="flex gap-2">
      {emojis.map((e, i) => (
        <button key={i} type="button"
          className={`text-2xl rounded-lg p-1.5 border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--green))] ${value === i + 1 ? "border-[hsl(var(--green))] bg-teal/10" : "border-transparent hover:border-muted"}`}
          onClick={() => onChange(i + 1)} aria-label={`Mood ${i + 1}`} aria-pressed={value === i + 1}
        >{e}</button>
      ))}
    </div>
  );
}

function PresencePicker({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  const labels = ["Distracted", "Wandering", "Present", "Connected", "Fully here"];
  return (
    <div className="flex gap-1 flex-wrap">
      {labels.map((l, i) => (
        <button key={i} type="button"
          className={`px-2.5 py-1 rounded-full text-xs border transition-colors focus-visible:outline-none ${value === i + 1 ? "bg-amber-500 text-white border-amber-500" : "border-muted text-muted-foreground hover:border-amber-400"}`}
          onClick={() => onChange(i + 1)} aria-pressed={value === i + 1}
        >{i + 1} · {l}</button>
      ))}
    </div>
  );
}

// ─── Level-Up Celebration Modal ───────────────────────────────────────────────
function LevelUpModal({ levelUp, onClose }: { levelUp: { from: any; to: any } | null; onClose: () => void }) {
  const fired = useRef(false);

  useEffect(() => {
    if (!levelUp || fired.current) return;
    fired.current = true;

    // Confetti burst
    const burst = () => {
      confetti({ particleCount: 80, spread: 100, origin: { y: 0.55 }, colors: ["#277458", "#FFD700", "#FF6B5C", "#7F77DD", "#CD7F32"] });
    };
    burst();
    const t1 = setTimeout(() => burst(), 600);
    const t2 = setTimeout(() => burst(), 1200);

    // Subtle chime via Web Audio API
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
      osc.start(); osc.stop(ctx.currentTime + 1.5);
    } catch {}

    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [levelUp]);

  if (!levelUp) return null;

  const lvMeta = LEVELS.find((l) => l.name === levelUp.to?.name) ?? LEVELS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="relative max-w-sm w-full rounded-2xl p-8 text-center shadow-2xl animate-in zoom-in-90 duration-300"
        style={{ background: lvMeta.dark ? "#0A1628" : lvMeta.bg, border: `3px solid ${lvMeta.color}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-6xl mb-3 animate-bounce">{levelUp.to?.badge ?? "🏆"}</div>
        <div className="text-sm font-medium mb-1" style={{ color: lvMeta.color }}>LEVEL UP!</div>
        <h2 className="text-2xl font-bold mb-1" style={{ color: lvMeta.dark ? "#E5E4E2" : "#0A1628" }}>
          {levelUp.to?.name}
        </h2>
        <div className="flex gap-0.5 justify-center mb-4">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className="h-5 w-5" style={{ fill: i < (levelUp.to?.stars ?? 0) ? lvMeta.color : "transparent", stroke: i < (levelUp.to?.stars ?? 0) ? lvMeta.color : "#9CA3AF" }} />
          ))}
        </div>
        <p className="text-sm mb-6" style={{ color: lvMeta.dark ? "#9CA3AF" : "#6B7280" }}>
          Congratulations! You've reached a new wellness level. Your dedication is paying off.
        </p>
        <Button
          className="w-full font-semibold"
          style={{ background: lvMeta.color, color: lvMeta.dark ? "#0A1628" : "#fff" }}
          onClick={onClose}
        >
          Keep going! 🚀
        </Button>
      </div>
    </div>
  );
}

// ─── New Achievement Toast ────────────────────────────────────────────────────
function showAchievementToast(achievements: any[]) {
  for (const a of achievements) {
    setTimeout(() => {
      toast(`${a.emoji} ${a.name}`, {
        description: a.description,
        duration: 6000,
        style: { background: "#0A1628", color: "#E5E4E2" },
      });
    }, 200);
  }
}

// ─── Log Activity Modal ───────────────────────────────────────────────────────
function LogActivityModal({
  open, onClose, onSaved,
}: { open: boolean; onClose: () => void; onSaved: (result: any) => void }) {
  const [step, setStep] = useState<"domain" | "activity" | "form">("domain");
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<string | null>(null);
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
    setDuration(""); setIntensity(""); setMood(null); setPresenceFeeling(null);
    setOneWord(""); setNotes(""); setPrivateNote(""); setExtraData({}); setSaving(false);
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
      const result = await api("/activities", { method: "POST", body: JSON.stringify(body) });
      toast.success("Activity logged! Great work on your wellness journey.", {
        style: { background: "#277458", color: "#fff" },
      });
      onSaved(result);
      reset(); onClose();
    } catch {
      toast.error("Could not save activity. Please try again.", {
        style: { background: "#E8593C", color: "#fff" },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { reset(); onClose(); } }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-navy">
            <Plus className="h-5 w-5 text-[hsl(var(--green))]" />
            {step === "domain" ? "Log an Activity" : step === "activity" ? `${selectedDomain} — Choose Activity` : `Log ${selectedActivity}`}
          </DialogTitle>
        </DialogHeader>

        {step === "domain" && (
          <div className="grid grid-cols-1 gap-2 mt-2">
            {DOMAINS.map((d) => (
              <button key={d.key}
                className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-colors hover:border-[hsl(var(--green))]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--green))] ${d.bg}`}
                onClick={() => { setSelectedDomain(d.key); setStep("activity"); }}
                style={{ borderColor: `${d.color}30` }}
              >
                <span className="text-2xl">{d.emoji}</span>
                <div className="flex-1">
                  <div className="font-semibold text-navy">{d.label}</div>
                  <div className="text-xs text-muted-foreground">{DOMAIN_ACTIVITIES[d.key].length} activities</div>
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
                <button key={a}
                  className="w-full text-left px-4 py-2.5 rounded-lg border hover:bg-muted/60 text-sm font-medium text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--green))] flex items-center justify-between"
                  onClick={() => { setSelectedActivity(a); setStep("form"); }}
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
              <div className="rounded-lg border border-teal/30 bg-teal/5 p-3 text-sm text-[hsl(var(--green))] font-medium">
                That took courage. +30 points for this brave action.
              </div>
            )}

            {/* Body fields */}
            {selectedDomain === "Body" && (
              <>
                {selectedActivity === "Walk or run" && (
                  <div><Label>Distance (optional)</Label>
                    <Input placeholder="e.g. 3 miles, 5 km" value={extraData.distance ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, distance: e.target.value }))} />
                  </div>
                )}
                {selectedActivity === "Sports" && (
                  <div><Label>Which sport?</Label>
                    <Input placeholder="e.g. Basketball, Tennis" value={extraData.sport ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, sport: e.target.value }))} />
                  </div>
                )}
                <div><Label>Duration</Label>
                  <Select value={duration} onValueChange={setDuration}>
                    <SelectTrigger><SelectValue placeholder="Select duration" /></SelectTrigger>
                    <SelectContent>{DURATIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Intensity</Label>
                  <Select value={intensity} onValueChange={setIntensity}>
                    <SelectTrigger><SelectValue placeholder="Select intensity" /></SelectTrigger>
                    <SelectContent>{INTENSITIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label className="mb-2 block">How do you feel after?</Label><MoodPicker value={mood} onChange={setMood} /></div>
                <div><Label>Notes (optional)</Label>
                  <Textarea rows={2} placeholder="Any notes?" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </>
            )}

            {/* Nutrition fields */}
            {selectedDomain === "Nutrition" && (
              <>
                {selectedActivity === "Fasting" && (
                  <div><Label>Fasting type</Label>
                    <Input placeholder="e.g. Intermittent, 24hr, Religious" value={extraData.fastingType ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, fastingType: e.target.value }))} />
                  </div>
                )}
                <div><Label className="mb-2 block">How do you feel?</Label><MoodPicker value={mood} onChange={setMood} /></div>
                <div><Label>Notes (optional)</Label>
                  <Textarea rows={2} placeholder="Any notes?" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </>
            )}

            {/* Community fields */}
            {selectedDomain === "Community" && (
              <>
                <div><Label>Who was it with?</Label>
                  <Select value={extraData.whoWith ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, whoWith: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select (optional)" /></SelectTrigger>
                    <SelectContent>{WHO_WITH.map((w) => <SelectItem key={w} value={w}>{w}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label className="mb-2 block">How do you feel after?</Label><MoodPicker value={mood} onChange={setMood} /></div>
                <div><Label>Notes (optional)</Label>
                  <Textarea rows={2} placeholder="Any notes?" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </>
            )}

            {/* Spirit fields */}
            {selectedDomain === "Spirit" && (
              <>
                {selectedActivity === "Prayer" && (
                  <div><Label>Prayer type</Label>
                    <Select value={extraData.prayerType ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, prayerType: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>{PRAYER_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {selectedActivity === "Yoga" && (
                  <div><Label>Yoga style</Label>
                    <Select value={extraData.yogaStyle ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, yogaStyle: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select style" /></SelectTrigger>
                      <SelectContent>{YOGA_STYLES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {(selectedActivity === "Bible reading" || selectedActivity === "Bible study group or religious class") && (
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label>Book</Label><Input placeholder="e.g. Psalms" value={extraData.bibleBook ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, bibleBook: e.target.value }))} /></div>
                    <div><Label>Chapter</Label><Input placeholder="e.g. 23" value={extraData.bibleChapter ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, bibleChapter: e.target.value }))} /></div>
                  </div>
                )}
                {selectedActivity === "Quran reading" && (
                  <div><Label>Surah (optional)</Label><Input placeholder="e.g. Al-Fatiha" value={extraData.surah ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, surah: e.target.value }))} /></div>
                )}
                <div><Label className="mb-2 block">Presence feeling</Label><PresencePicker value={presenceFeeling} onChange={setPresenceFeeling} /></div>
                <div><Label>One word to describe it</Label>
                  <Input placeholder="e.g. Peaceful, Grateful, Connected" value={oneWord} onChange={(e) => setOneWord(e.target.value)} />
                </div>
                <div><Label>Private note <span className="text-[10px] text-muted-foreground ml-1">(only you can see this)</span></Label>
                  <Textarea rows={2} placeholder="A personal reflection — never shared with your provider." value={privateNote} onChange={(e) => setPrivateNote(e.target.value)} />
                </div>
                <div><Label>Notes (optional)</Label>
                  <Textarea rows={2} placeholder="Any additional notes?" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </>
            )}

            {/* Mind fields */}
            {selectedDomain === "Mind" && (
              <>
                {selectedActivity === "Used a coping skill today" && (
                  <div><Label>Which coping skill?</Label>
                    <Select value={extraData.copingSkill ?? ""} onValueChange={(v) => setExtraData((p) => ({ ...p, copingSkill: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select skill" /></SelectTrigger>
                      <SelectContent>{COPING_SKILLS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {selectedActivity === "Did something that brought me joy" && (
                  <div><Label>What was it?</Label><Input placeholder="e.g. Painted, Cooked, Danced" value={extraData.joyActivity ?? ""} onChange={(e) => setExtraData((p) => ({ ...p, joyActivity: e.target.value }))} /></div>
                )}
                <div><Label className="mb-2 block">How do you feel?</Label><MoodPicker value={mood} onChange={setMood} /></div>
                <div><Label>Notes (optional)</Label>
                  <Textarea rows={2} placeholder="Any notes about this activity?" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </>
            )}

            <div className="flex justify-between pt-2 border-t">
              <Button variant="ghost" onClick={() => setStep("activity")}>← Back</Button>
              <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90" onClick={handleSubmit} disabled={saving}>
                {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Saving…</> : <><Check className="h-4 w-4 mr-1.5" /> Log Activity</>}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Utilities ────────────────────────────────────────────────────────────────
function fmtTime(d: string | Date) {
  return new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function PatientSelfTracking() {
  const [summary, setSummary] = useState<any | null>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [loadingSum, setLoadingSum] = useState(true);
  const [loadingActs, setLoadingActs] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [levelUp, setLevelUp] = useState<{ from: any; to: any } | null>(null);

  const loadSummary = useCallback(async () => {
    try { const s = await api("/activities/summary"); setSummary(s); } catch { setSummary(null); } finally { setLoadingSum(false); }
  }, []);

  const loadActivities = useCallback(async () => {
    try { const a = await api("/activities?limit=20"); setActivities(a); } catch { setActivities([]); } finally { setLoadingActs(false); }
  }, []);

  useEffect(() => { loadSummary(); loadActivities(); }, [loadSummary, loadActivities]);

  const handleSaved = useCallback((result: any) => {
    loadSummary(); loadActivities();
    if (result?.newAchievements?.length) showAchievementToast(result.newAchievements);
    if (result?.levelUp) setLevelUp(result.levelUp);
  }, [loadSummary, loadActivities]);

  // Derive level from summary
  const lifetimePts = summary?.lifetimePoints ?? 0;
  const level = summary?.level ?? LEVELS[0];
  const lvMeta = LEVELS.find((l) => l.name === level.name) ?? LEVELS[0];
  const currentMonthMedals: string[] = summary?.currentMonthMedals ?? [];
  const streakBadges: string[] = summary?.streakBadges ?? [];

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy">My Progress</h1>
          <p className="text-muted-foreground mt-1">Your personal wellness activity log — owned by you.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/achievements">
            <Button variant="outline" size="sm" className="hidden sm:flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-yellow-500" /> Achievements
            </Button>
          </Link>
          <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90" onClick={() => setShowModal(true)} aria-label="Log a new wellness activity">
            <Plus className="h-4 w-4 mr-1.5" /> Log Activity
          </Button>
        </div>
      </div>

      {loadingSum ? (
        <Card><CardContent className="p-8 flex items-center justify-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading your progress…</CardContent></Card>
      ) : (
        <>
          {/* Level Banner */}
          <Card style={{ background: lvMeta.bg, borderColor: `${lvMeta.color}50` }}>
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div
                  className="h-14 w-14 rounded-full flex items-center justify-center text-2xl shrink-0 shadow"
                  style={{ background: lvMeta.dark ? "#0A1628" : `${lvMeta.color}20`, border: `2.5px solid ${lvMeta.color}` }}
                >
                  {level.badge ?? "⬜"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-lg" style={{ color: lvMeta.dark ? "#E5E4E2" : "#0A1628" }}>{level.name}</span>
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className="h-3.5 w-3.5" style={{ fill: i < (level.stars ?? 0) ? lvMeta.color : "transparent", stroke: i < (level.stars ?? 0) ? lvMeta.color : "#D1D5DB" }} />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm font-semibold" style={{ color: lvMeta.dark ? "#9CA3AF" : "#6B7280" }}>
                      {lifetimePts.toLocaleString()} lifetime pts
                    </span>
                    {level.nextLevelPts && (
                      <span className="text-xs text-muted-foreground">→ {level.nextLevelPts.toLocaleString()} for {LEVELS[lvMeta.minPts === level.minPts ? LEVELS.indexOf(lvMeta) + 1 : LEVELS.indexOf(lvMeta) + 1]?.name ?? "max"}</span>
                    )}
                  </div>
                  {level.nextLevelPts && (
                    <div className="h-1.5 rounded-full bg-gray-200 mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.min(100, ((lifetimePts - (lvMeta.minPts)) / (level.nextLevelPts - lvMeta.minPts)) * 100)}%`,
                          background: lvMeta.color,
                        }}
                      />
                    </div>
                  )}
                </div>
                <Link href="/achievements" className="shrink-0">
                  <Trophy className="h-5 w-5 text-yellow-500" aria-label="View achievements" />
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Domain Rings — monthly points progress */}
          <Card>
            <CardContent className="p-6">
              <div className="text-xs text-muted-foreground text-center mb-4">Ring = monthly points toward 100-pt domain medal</div>
              <div className="flex flex-wrap gap-6 items-center justify-center">
                {DOMAINS.map((d) => {
                  const monthlyPts = summary?.monthlyPoints?.[d.key] ?? 0;
                  const ringPct = Math.min(100, monthlyPts);
                  const hasMedal = currentMonthMedals.includes(d.key);
                  const isMind = d.key === "Mind";
                  const mindClinical: number | null = summary?.mindClinicalScore ?? null;
                  return (
                    <div key={d.key} className="flex flex-col items-center gap-1.5 text-center w-[88px]">
                      <div className="relative">
                        {isMind ? (
                          <MindDualRing clinicalScore={mindClinical} effortScore={ringPct} />
                        ) : (
                          <RingProgress score={ringPct} color={d.color} label={`${d.label}: ${monthlyPts} pts`} />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center flex-col gap-0.5">
                          {isMind ? (
                            <span className="text-[11px] font-bold tabular-nums leading-tight text-center" style={{ color: "#7F77DD" }}>
                              {mindClinical !== null ? mindClinical : "—"}<br />
                              <span style={{ color: "#a5b4fc", fontSize: "9px" }}>{monthlyPts}pts</span>
                            </span>
                          ) : (
                            <span className="text-base font-bold tabular-nums" style={{ color: d.color }}>{monthlyPts}</span>
                          )}
                          {hasMedal && <span className="text-[10px]">🏅</span>}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-navy">{d.label}</span>
                      {isMind ? (
                        <div className="space-y-0.5 text-center">
                          <div className="text-[9px] text-[#7F77DD] font-medium leading-tight">● Clinical score</div>
                          <div className="text-[9px] text-[#a5b4fc] font-medium leading-tight">● Self-care effort</div>
                        </div>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">{monthlyPts}/100 pts</span>
                      )}
                    </div>
                  );
                })}

                {/* Monthly total */}
                <div className="flex flex-col items-center gap-2 pl-4 border-l ml-2">
                  <div className="text-4xl font-bold text-navy tabular-nums">{summary?.monthlyPoints?.total ?? 0}</div>
                  <div className="text-xs text-muted-foreground text-center">This month's<br />points</div>
                </div>
              </div>

              {/* Stats row */}
              <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t justify-center text-center">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-500" />
                  <div>
                    <div className="text-lg font-bold text-navy tabular-nums">{summary?.streakDays ?? 0}</div>
                    <div className="text-xs text-muted-foreground">Day streak</div>
                  </div>
                </div>
                <div className="w-px bg-border self-stretch" />
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-[hsl(var(--green))]" />
                  <div>
                    <div className="text-lg font-bold text-navy tabular-nums">{summary?.weeklyActivities ?? 0}</div>
                    <div className="text-xs text-muted-foreground">This week</div>
                  </div>
                </div>
                <div className="w-px bg-border self-stretch" />
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-[hsl(var(--green))]" />
                  <div>
                    <div className="text-lg font-bold text-navy tabular-nums">{summary?.weeklyDomains ?? 0}/5</div>
                    <div className="text-xs text-muted-foreground">Domains touched</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Streak Badges */}
          {streakBadges.length > 0 && (
            <Card className="border-orange-200 bg-orange-50">
              <CardContent className="p-4">
                <div className="text-xs font-semibold text-orange-700 mb-2 flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5" /> Streak Badges Earned
                </div>
                <div className="flex flex-wrap gap-2">
                  {streakBadges.map((type) => {
                    const b = STREAK_BADGES[type];
                    if (!b) return null;
                    return (
                      <Badge key={type} className="text-xs bg-orange-100 text-orange-700 border-orange-300 gap-1">
                        {b.emoji} {b.name}
                      </Badge>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* This month's domain medals trophy shelf */}
          {currentMonthMedals.length > 0 && (
            <Card className="border-yellow-200 bg-yellow-50">
              <CardContent className="p-4">
                <div className="text-xs font-semibold text-yellow-700 mb-3 flex items-center gap-1">
                  <Trophy className="h-3.5 w-3.5" /> This Month's Domain Medals
                </div>
                <div className="flex flex-wrap gap-3">
                  {currentMonthMedals.map((domain) => (
                    <div key={domain} className="flex flex-col items-center gap-1">
                      <div className="h-12 w-12 rounded-full bg-navy flex items-center justify-center text-xl shadow">
                        {DOMAIN_MEDAL_EMOJIS[domain] ?? "🏅"}
                      </div>
                      <span className="text-[10px] font-semibold text-navy text-center leading-tight max-w-[56px]">{domain}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Empty state */}
          {(summary?.streakDays === 0) && activities.length === 0 && (
            <Card className="border-teal/20">
              <CardContent className="py-10 text-center flex flex-col items-center gap-3">
                <div className="h-14 w-14 rounded-full bg-teal/10 flex items-center justify-center text-2xl">🌱</div>
                <div>
                  <p className="font-semibold text-navy">Start your wellness journey</p>
                  <p className="text-sm text-muted-foreground mt-1 max-w-xs">Log your first activity to earn points, build streaks, and unlock badges.</p>
                </div>
                <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90" onClick={() => setShowModal(true)}>
                  <Plus className="h-4 w-4 mr-1.5" /> Log your first activity
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Recent Activity */}
      {!loadingActs && activities.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Recent Activity</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {activities.map((a) => {
              const d = DOMAINS.find((x) => x.key === a.domain);
              return (
                <div key={a.id} className="flex items-start gap-3 border-b pb-2 last:border-0 last:pb-0">
                  <span className="text-xl shrink-0 mt-0.5">{d?.emoji ?? "⭐"}</span>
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
                    <div className="text-xs font-semibold text-[hsl(var(--green))]">+{a.pointsEarned} pts</div>
                    <div className="text-[11px] text-muted-foreground">{fmtTime(a.loggedAt)}</div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <LogActivityModal open={showModal} onClose={() => setShowModal(false)} onSaved={handleSaved} />
      <LevelUpModal levelUp={levelUp} onClose={() => setLevelUp(null)} />
    </div>
  );
}
