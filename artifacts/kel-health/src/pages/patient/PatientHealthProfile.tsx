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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/sonner";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from "recharts";
import {
  Brain, Dumbbell, Salad, Sparkles, Users, Loader2, Plus, Camera,
  Flame, BookOpen, Heart, Star, TrendingUp, Footprints, Target, Upload, Check,
} from "lucide-react";

// ─── Brand colours ────────────────────────────────────────────────────────────
const PILLAR = {
  Mind:      { color: "#7F77DD", bg: "bg-purple-50",  border: "border-purple-200",  Icon: Brain     },
  Body:      { color: "#277458", bg: "bg-teal-50",    border: "border-teal-200",    Icon: Dumbbell  },
  Nutrition: { color: "#639922", bg: "bg-green-50",   border: "border-green-200",   Icon: Salad     },
  Spirit:    { color: "#BA7517", bg: "bg-amber-50",   border: "border-amber-200",   Icon: Sparkles  },
  Community: { color: "#378ADD", bg: "bg-blue-50",    border: "border-blue-200",    Icon: Users     },
} as const;

const MOOD_EMOJIS = ["😔", "😐", "🙂", "😊", "🤩"];
const MOOD_LABELS = ["Low", "Neutral", "Good", "Great", "Amazing"];
const MEAL_TYPES  = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;

const FAITH_PROMPTS = [
  "What am I grateful for today that I may have taken for granted?",
  "How can I bring more peace into my interactions this week?",
  "What spiritual practice nourished me most recently?",
  "How has my faith guided a recent decision?",
  "Where do I find my greatest sense of belonging and purpose?",
  "What scripture, verse, or wisdom teaching speaks to me today?",
  "How can I be a source of healing for someone around me?",
  "What do I need to surrender or release in this season?",
  "How is my inner life reflected in my outer actions?",
  "What brings me a deep sense of spiritual peace?",
  "How have my ancestors' resilience shaped who I am?",
  "What practice helps me feel most connected to something greater?",
  "What am I being called toward in this chapter of my life?",
  "How do I experience the sacred in everyday moments?",
];

const COMMUNITY_GROUPS = [
  { id: "1", name: "Black Mental Health Circle",   members: 142, emoji: "🧠", category: "Cultural"   },
  { id: "2", name: "Latina Wellness Colectiva",    members: 89,  emoji: "🌺", category: "Cultural"   },
  { id: "3", name: "South Asian Healing Network",  members: 67,  emoji: "🪷", category: "Cultural"   },
  { id: "4", name: "Indigenous Wellness Collective",members: 53, emoji: "🌿", category: "Cultural"   },
  { id: "5", name: "LGBTQ+ Affirming Wellness",    members: 201, emoji: "🌈", category: "Connections"},
  { id: "6", name: "Faith & Healing Community",    members: 178, emoji: "✨", category: "Connections"},
  { id: "7", name: "Immigrant Family Support",     members: 94,  emoji: "🤝", category: "Connections"},
  { id: "8", name: "Men of Color Health Circle",   members: 61,  emoji: "💪", category: "Connections"},
];

const PROTOCOLS = [
  {
    title: "Communal Healing Circle",
    description: "A structured group dialogue for processing stress and grief rooted in African oral tradition and storytelling.",
    domains: ["Mind", "Spirit", "Community"],
    emoji: "🔵",
  },
  {
    title: "Curanderismo Wellness Ritual",
    description: "Plant-based medicine and energy healing practices from Mesoamerican tradition — adapted for holistic self-care.",
    domains: ["Body", "Spirit", "Nutrition"],
    emoji: "🌿",
  },
  {
    title: "Ubuntu Care Framework",
    description: "'I am because we are.' A community-centered approach to mental health rooted in African philosophy.",
    domains: ["Mind", "Community"],
    emoji: "🤝",
  },
  {
    title: "Mindful Prayer Practice",
    description: "Combines contemplative prayer with mindfulness techniques, accessible across faith traditions.",
    domains: ["Mind", "Spirit"],
    emoji: "🙏",
  },
  {
    title: "Family Systems Healing",
    description: "Generational trauma work that honors family structure and cultural roles while supporting individual recovery.",
    domains: ["Mind", "Community"],
    emoji: "👨‍👩‍👧‍👦",
  },
];

const FEED_POSTS = [
  { id: "1", author: "Amara K.", time: "2h ago", content: "Hit my step goal 5 days in a row! The morning walks are becoming my favourite ritual. 🌅", likes: 12, group: "Black Mental Health Circle", emoji: "🧠" },
  { id: "2", author: "Sofia R.", time: "4h ago", content: "Sharing a new recipe from my abuela — arroz con leche with less sugar. Turns out healing tastes sweet too. 🍚", likes: 9, group: "Latina Wellness Colectiva", emoji: "🌺" },
  { id: "3", author: "Priya M.", time: "6h ago", content: "Started Ayurvedic morning rituals this week. Oil pulling + tongue scraping changed my mornings. Anyone else do this?", likes: 24, group: "South Asian Healing Network", emoji: "🪷" },
  { id: "4", author: "David T.", time: "Yesterday", content: "Reminder: vulnerability is not weakness. It took me 3 years of therapy to believe that. Sharing for anyone who needs it today.", likes: 47, group: "Men of Color Health Circle", emoji: "💪" },
  { id: "5", author: "Rosa L.", time: "Yesterday", content: "Grateful for this community. Feeling seen for the first time in a healthcare setting is something I never take for granted. 💙", likes: 31, group: "LGBTQ+ Affirming Wellness", emoji: "🌈" },
];

// ─── SVG Ring Progress ────────────────────────────────────────────────────────
function RingProgress({ value, max, color, size = 120, label }: {
  value: number; max: number; color: string; size?: number; label?: string;
}) {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct  = Math.max(0, Math.min(value / max, 1));
  const offset = circ * (1 - pct);
  const cx = size / 2; const cy = size / 2;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e5e7eb" strokeWidth={stroke} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%", transition: "stroke-dashoffset 0.7s ease" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold text-navy leading-none">{value.toLocaleString()}</span>
        {label && <span className="text-[10px] text-muted-foreground mt-0.5">{label}</span>}
      </div>
    </div>
  );
}

// ─── MIND TAB ─────────────────────────────────────────────────────────────────
function MindTab() {
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [moodNote, setMoodNote]         = useState("");
  const [submitted, setSubmitted]       = useState(false);
  const [history, setHistory]           = useState<any[]>([]);
  const [loading, setLoading]           = useState(false);
  const [journalText, setJournalText]   = useState("");
  const [journalTitle, setJournalTitle] = useState("");
  const [journalSaving, setJournalSaving] = useState(false);
  const todayKey = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    api<any[]>("/mood-checkins").then(setHistory).catch(() => {});
    const saved = localStorage.getItem(`mood-done-${todayKey}`);
    if (saved) setSubmitted(true);
  }, [todayKey]);

  const submitMood = async () => {
    if (!selectedMood) return;
    setLoading(true);
    try {
      await api("/mood-checkins", {
        method: "POST",
        body: JSON.stringify({ mood: selectedMood, note: moodNote }),
      });
      localStorage.setItem(`mood-done-${todayKey}`, "1");
      setSubmitted(true);
      toast.success("Mood logged!");
      const updated = await api<any[]>("/mood-checkins");
      setHistory(updated);
    } finally { setLoading(false); }
  };

  const saveJournal = async () => {
    if (!journalText.trim()) return;
    setJournalSaving(true);
    try {
      await api("/journal", {
        method: "POST",
        body: JSON.stringify({ title: journalTitle || "Quick reflection", content: journalText, domainTag: "Mind", moodTag: selectedMood ?? 3 }),
      });
      setJournalText(""); setJournalTitle("");
      toast.success("Journal entry saved!");
    } finally { setJournalSaving(false); }
  };

  const chartData = (() => {
    const days: { date: string; label: string; mood: number | null }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayLabel = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()];
      const entry = history.find((h) => h.loggedAt && new Date(h.loggedAt).toISOString().slice(0, 10) === key);
      days.push({ date: key, label: dayLabel, mood: entry?.mood ?? null });
    }
    return days;
  })();

  return (
    <div className="space-y-6">
      {/* Today's Mood */}
      <Card className="border-purple-200 bg-purple-50/40">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Brain className="h-5 w-5" style={{ color: PILLAR.Mind.color }} />
            Today's Mood Check-In
            {submitted && <Badge variant="outline" className="ml-auto text-xs border-purple-300 text-purple-700">✓ Logged today</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {submitted ? (
            <div className="flex items-center gap-3 p-3 bg-purple-100/60 rounded-lg">
              <span className="text-2xl">{MOOD_EMOJIS[(selectedMood ?? 3) - 1]}</span>
              <div>
                <p className="text-sm font-medium text-purple-800">Mood logged for today!</p>
                <p className="text-xs text-muted-foreground">Come back tomorrow for your next check-in</p>
              </div>
            </div>
          ) : (
            <>
              <div>
                <p className="text-sm font-medium mb-3 text-navy">How are you feeling right now?</p>
                <div className="flex gap-3 flex-wrap">
                  {MOOD_EMOJIS.map((e, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedMood(i + 1)}
                      className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all ${selectedMood === i + 1 ? "border-purple-400 bg-purple-100" : "border-transparent bg-white hover:border-purple-200"}`}
                    >
                      <span className="text-3xl">{e}</span>
                      <span className="text-[10px] text-muted-foreground">{MOOD_LABELS[i]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <Textarea
                placeholder="Optional: what's on your mind today?"
                value={moodNote}
                onChange={(e) => setMoodNote(e.target.value)}
                rows={2}
                className="text-sm"
              />
              <Button
                onClick={submitMood}
                disabled={!selectedMood || loading}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Heart className="h-4 w-4 mr-1.5" />}
                Log Mood
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* 7-Day Mood Trend */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4 text-purple-500" />
            7-Day Mood Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.every((d) => d.mood === null) ? (
            <p className="text-sm text-muted-foreground py-4 text-center">Log your mood daily to see your trend here.</p>
          ) : (
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={chartData}>
                <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[1, 5]} ticks={[1,2,3,4,5]} tick={{ fontSize: 10 }} width={20} />
                <Tooltip
                  formatter={(v: number) => [MOOD_EMOJIS[v - 1] + " " + MOOD_LABELS[v - 1], "Mood"]}
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                />
                <Line
                  type="monotone"
                  dataKey="mood"
                  stroke={PILLAR.Mind.color}
                  strokeWidth={2.5}
                  dot={{ fill: PILLAR.Mind.color, r: 4 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Journal Quick Entry */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-purple-500" />
            Quick Journal Entry
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            placeholder="Entry title (optional)"
            value={journalTitle}
            onChange={(e) => setJournalTitle(e.target.value)}
            className="text-sm"
          />
          <Textarea
            placeholder="What's on your mind? How are you processing life today?"
            value={journalText}
            onChange={(e) => setJournalText(e.target.value)}
            rows={4}
          />
          <div className="flex items-center justify-between">
            <Link href="/journal" className="text-xs text-purple-600 hover:underline">View all journal entries →</Link>
            <Button onClick={saveJournal} disabled={!journalText.trim() || journalSaving} size="sm" className="bg-purple-600 hover:bg-purple-700 text-white">
              {journalSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Check className="h-3.5 w-3.5 mr-1.5" />}
              Save entry
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── BODY TAB ─────────────────────────────────────────────────────────────────
function BodyTab() {
  const STEP_GOAL = 10000;
  const [steps, setSteps]       = useState(0);
  const [stepsInput, setStepsInput] = useState("");
  const [activeMin, setActiveMin] = useState(0);
  const [activeInput, setActiveInput] = useState("");
  const [history, setHistory]   = useState<any[]>([]);
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [saving, setSaving]     = useState(false);
  const todayKey = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    Promise.all([
      api<any[]>("/steps").catch(() => []),
      api<any[]>("/activities?domain=Body&limit=10").catch(() => []),
    ]).then(([s, w]) => {
      const todayEntry = s.find((r: any) => r.loggedAt && new Date(r.loggedAt).toISOString().slice(0, 10) === todayKey);
      if (todayEntry) { setSteps(todayEntry.steps ?? 0); setActiveMin(todayEntry.activeMinutes ?? 0); }
      setHistory(s);
      setWorkouts(w.filter((a: any) => a.activityType !== "step_log"));
    });
  }, [todayKey]);

  const logSteps = async () => {
    const s = parseInt(stepsInput, 10);
    if (!s || s < 0) return;
    setSaving(true);
    try {
      await api("/steps/today", {
        method: "POST",
        body: JSON.stringify({ steps: s, goal: STEP_GOAL, activeMinutes: parseInt(activeInput, 10) || 0 }),
      });
      setSteps(s); setStepsInput(""); setActiveInput("");
      toast.success("Steps logged!");
      const updated = await api<any[]>("/steps");
      setHistory(updated);
    } finally { setSaving(false); }
  };

  const weekData = (() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = ["S","M","T","W","T","F","S"][d.getDay()];
      const entry = history.find((r: any) => r.loggedAt && new Date(r.loggedAt).toISOString().slice(0, 10) === key);
      days.push({ label, steps: entry?.steps ?? 0, isToday: i === 0 });
    }
    return days;
  })();

  const pct = Math.min(steps / STEP_GOAL, 1) * 100;

  return (
    <div className="space-y-6">
      {/* Step Tracker */}
      <Card className="border-teal-200 bg-teal-50/40">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Footprints className="h-5 w-5 text-teal-600" />
            Daily Step Tracker
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-8">
            <RingProgress value={steps} max={STEP_GOAL} color={PILLAR.Body.color} size={130} label={`/ ${STEP_GOAL.toLocaleString()}`} />
            <div className="flex-1 space-y-3">
              <div>
                <p className="text-2xl font-bold text-navy">{steps.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">steps · {Math.round(pct)}% of daily goal</p>
                {activeMin > 0 && <p className="text-xs text-teal-600 font-medium mt-0.5">{activeMin} active minutes</p>}
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Steps today"
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  className="h-8 text-sm w-32"
                />
                <Input
                  type="number"
                  placeholder="Active min"
                  value={activeInput}
                  onChange={(e) => setActiveInput(e.target.value)}
                  className="h-8 text-sm w-28"
                />
                <Button onClick={logSteps} disabled={saving || !stepsInput} size="sm" className="h-8 bg-teal-600 hover:bg-teal-700 text-white whitespace-nowrap">
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Weekly Steps Bar */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Steps This Week</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={100}>
            <BarChart data={weekData} barCategoryGap="20%">
              <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: number) => [v.toLocaleString(), "Steps"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="steps" radius={[4, 4, 0, 0]}>
                {weekData.map((d, i) => (
                  <Cell key={i} fill={d.isToday ? PILLAR.Body.color : `${PILLAR.Body.color}60`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Recent Workouts */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Dumbbell className="h-4 w-4 text-teal-600" />
              Recent Workouts
            </CardTitle>
            <Link href="/progress">
              <Button variant="ghost" size="sm" className="h-7 text-xs text-teal-600 hover:text-teal-700">Log activity →</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {workouts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No workouts logged yet. <Link href="/progress" className="text-teal-600 hover:underline">Add your first!</Link></p>
          ) : (
            <div className="space-y-2">
              {workouts.slice(0, 5).map((w: any) => (
                <div key={w.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                  <span className="text-xl">💪</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy truncate">{w.activityType}</p>
                    <p className="text-xs text-muted-foreground">{w.duration ?? ""}{w.intensity ? ` · ${w.intensity}` : ""}</p>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {new Date(w.loggedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── NUTRITION TAB ────────────────────────────────────────────────────────────
function NutritionTab() {
  const [meals, setMeals]         = useState<any[]>([]);
  const [totals, setTotals]       = useState({ calories: 0, protein: 0 });
  const [mealType, setMealType]   = useState<string>("Lunch");
  const [mealName, setMealName]   = useState("");
  const [calories, setCalories]   = useState("");
  const [protein, setProtein]     = useState("");
  const [userNote, setUserNote]   = useState("");
  const [saving, setSaving]       = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [weekStreaks, setWeekStreaks]    = useState<{ day: string; count: number }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadMeals = useCallback(async () => {
    const m = await api<any[]>("/meals").catch(() => []);
    setMeals(m);
    const cal = (m as any[]).reduce((s: number, x: any) => s + (Number(x.calories) || 0), 0 as number);
    const pro = (m as any[]).reduce((s: number, x: any) => s + (Number(x.protein) || 0), 0 as number);
    setTotals({ calories: cal, protein: pro });
  }, []);

  const loadStreaks = useCallback(async () => {
    const acts = await api<any[]>("/activities?domain=Nutrition&limit=50").catch(() => []);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = ["S","M","T","W","T","F","S"][d.getDay()];
      const count = acts.filter((a: any) => a.loggedAt && new Date(a.loggedAt).toISOString().slice(0, 10) === key).length;
      days.push({ day: label, count });
    }
    setWeekStreaks(days);
  }, []);

  useEffect(() => { loadMeals(); loadStreaks(); }, [loadMeals, loadStreaks]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { setImagePreview(ev.target?.result as string); };
    reader.readAsDataURL(file);
    const name = file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ");
    setMealName(name || "Scanned meal");
  };

  const logMeal = async () => {
    if (!mealName.trim()) return;
    setSaving(true);
    try {
      await api("/meals", {
        method: "POST",
        body: JSON.stringify({ mealType, name: mealName, calories: parseInt(calories,10)||0, protein: parseInt(protein,10)||0, userNote }),
      });
      setMealName(""); setCalories(""); setProtein(""); setUserNote(""); setImagePreview(null);
      toast.success("Meal logged!");
      await loadMeals();
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      {/* Daily Totals */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="border-green-200 bg-green-50/40 text-center">
          <CardContent className="pt-5 pb-4">
            <p className="text-3xl font-bold text-navy">{totals.calories}</p>
            <p className="text-xs text-muted-foreground mt-1">Calories today</p>
          </CardContent>
        </Card>
        <Card className="border-green-200 bg-green-50/40 text-center">
          <CardContent className="pt-5 pb-4">
            <p className="text-3xl font-bold text-navy">{totals.protein}g</p>
            <p className="text-xs text-muted-foreground mt-1">Protein today</p>
          </CardContent>
        </Card>
      </div>

      {/* Log Meal */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-green-600" />
            Log a Meal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {imagePreview && (
            <div className="relative w-full h-36 rounded-lg overflow-hidden bg-muted">
              <img src={imagePreview} alt="Meal preview" className="w-full h-full object-cover" />
              <button
                onClick={() => setImagePreview(null)}
                className="absolute top-1.5 right-1.5 bg-black/50 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
              >×</button>
            </div>
          )}
          <div className="flex gap-2">
            <Select value={mealType} onValueChange={setMealType}>
              <SelectTrigger className="w-36 h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MEAL_TYPES.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 border-green-300 text-green-700 hover:bg-green-50"
              onClick={() => fileRef.current?.click()}
            >
              <Camera className="h-3.5 w-3.5" /> Scan
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 border-green-300 text-green-700 hover:bg-green-50"
              onClick={() => { if (fileRef.current) { fileRef.current.removeAttribute("capture"); fileRef.current.click(); } }}
            >
              <Upload className="h-3.5 w-3.5" /> Upload
            </Button>
          </div>
          <Input
            placeholder="Food name (e.g. Grilled salmon with rice)"
            value={mealName}
            onChange={(e) => setMealName(e.target.value)}
            className="text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs mb-1.5 block">Calories (kcal)</Label>
              <Input type="number" placeholder="450" value={calories} onChange={(e) => setCalories(e.target.value)} className="h-9 text-sm" />
            </div>
            <div>
              <Label className="text-xs mb-1.5 block">Protein (g)</Label>
              <Input type="number" placeholder="35" value={protein} onChange={(e) => setProtein(e.target.value)} className="h-9 text-sm" />
            </div>
          </div>
          <Textarea placeholder="Any notes (e.g. homemade, restaurant, felt great after)" value={userNote} onChange={(e) => setUserNote(e.target.value)} rows={2} className="text-sm" />
          <Button onClick={logMeal} disabled={!mealName.trim() || saving} className="bg-green-600 hover:bg-green-700 text-white w-full">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Salad className="h-4 w-4 mr-1.5" />}
            Save Meal
          </Button>
        </CardContent>
      </Card>

      {/* Today's meals */}
      {meals.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Today's Meals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {meals.map((m: any) => (
                <div key={m.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                  <span className="text-lg">🍽️</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{m.mealType} · {m.calories > 0 ? `${m.calories} kcal` : "–"}{m.protein > 0 ? ` · ${m.protein}g protein` : ""}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Habit Streaks */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Flame className="h-4 w-4 text-orange-500" />
            Nutrition Activity This Week
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={90}>
            <BarChart data={weekStreaks} barCategoryGap="20%">
              <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: number) => [v, "Activities"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {weekStreaks.map((d, i) => (
                  <Cell key={i} fill={d.count > 0 ? PILLAR.Nutrition.color : "#e5e7eb"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── SPIRIT TAB ───────────────────────────────────────────────────────────────
function SpiritTab() {
  const promptIdx = new Date().getDate() % FAITH_PROMPTS.length;
  const [reflection, setReflection] = useState("");
  const [prayerType, setPrayerType] = useState("Gratitude");
  const [saving, setSaving]         = useState(false);
  const [recent, setRecent]         = useState<any[]>([]);

  useEffect(() => {
    api<any[]>("/activities?domain=Spirit&limit=10").then(setRecent).catch(() => {});
  }, []);

  const PRAYER_TYPES = ["Morning Prayer", "Evening Prayer", "Gratitude", "Intercession", "Reflection", "Meditation", "Bible Study", "Fasting"];

  const logPrayer = async () => {
    if (!reflection.trim()) return;
    setSaving(true);
    try {
      await api("/activities", {
        method: "POST",
        body: JSON.stringify({ domain: "Spirit", activityType: prayerType, notes: reflection, mood: 4 }),
      });
      setReflection("");
      toast.success("Reflection saved!");
      const updated = await api<any[]>("/activities?domain=Spirit&limit=10");
      setRecent(updated);
    } finally { setSaving(false); }
  };

  const FAITH_EVENTS = [
    { title: "Communal Prayer Circle",    date: "Fri 6:00 PM",  location: "Virtual",       emoji: "🙏" },
    { title: "Bible Study Group",          date: "Wed 7:30 PM",  location: "Community Hall", emoji: "📖" },
    { title: "Mindfulness Meditation",     date: "Daily 7:00 AM",location: "Virtual",        emoji: "🧘" },
    { title: "Gratitude Journal Workshop", date: "Sat 10:00 AM", location: "Kel Wellness",   emoji: "✍️" },
    { title: "Sacred Dance Healing",       date: "Sun 3:00 PM",  location: "Cultural Center",emoji: "💃" },
  ];

  return (
    <div className="space-y-6">
      {/* Daily Faith Prompt */}
      <Card className="border-amber-200 bg-amber-50/40">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-amber-600" />
            Today's Reflection Prompt
          </CardTitle>
        </CardHeader>
        <CardContent>
          <blockquote className="text-base italic text-amber-900 border-l-4 border-amber-400 pl-4 py-1">
            "{FAITH_PROMPTS[promptIdx]}"
          </blockquote>
          <p className="text-xs text-muted-foreground mt-2">Reflect on this throughout your day. Use the journal below to capture your thoughts.</p>
        </CardContent>
      </Card>

      {/* Prayer / Gratitude Log */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Heart className="h-4 w-4 text-amber-600" />
            Prayer & Gratitude Log
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={prayerType} onValueChange={setPrayerType}>
            <SelectTrigger className="text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRAYER_TYPES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Textarea
            placeholder="Write your prayer, reflection, or gratitude entry…"
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            rows={4}
          />
          <Button onClick={logPrayer} disabled={!reflection.trim() || saving} className="bg-amber-600 hover:bg-amber-700 text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Sparkles className="h-4 w-4 mr-1.5" />}
            Save Reflection
          </Button>
        </CardContent>
      </Card>

      {/* Recent Spirit entries */}
      {recent.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Recent Spirit Log</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recent.slice(0, 5).map((r: any) => (
                <div key={r.id} className="flex gap-3 py-2 border-b last:border-0">
                  <span className="text-lg">✨</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-navy">{r.activityType}</p>
                      <span className="text-xs text-muted-foreground ml-auto shrink-0">
                        {new Date(r.loggedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                    {r.notes && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{r.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Faith-Based Events */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Star className="h-4 w-4 text-amber-500" />
            Upcoming Faith & Wellness Events
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {FAITH_EVENTS.map((ev) => (
              <div key={ev.title} className="flex items-center gap-3 p-3 rounded-lg border bg-amber-50/30">
                <span className="text-2xl">{ev.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy">{ev.title}</p>
                  <p className="text-xs text-muted-foreground">{ev.date} · {ev.location}</p>
                </div>
                <Button variant="outline" size="sm" className="h-7 text-xs border-amber-300 text-amber-700 hover:bg-amber-50 shrink-0">RSVP</Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── COMMUNITY TAB ────────────────────────────────────────────────────────────
function CommunityTab() {
  const [feedTab, setFeedTab] = useState<"Cultural" | "Connections" | "Protocols">("Cultural");
  const [likedPosts, setLikedPosts] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("kel-liked-posts") ?? "[]")); } catch { return new Set(); }
  });
  const [joinedGroups, setJoinedGroups] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("kel-joined-groups") ?? "[]")); } catch { return new Set(); }
  });

  const toggleLike = (id: string) => {
    setLikedPosts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      localStorage.setItem("kel-liked-posts", JSON.stringify([...next]));
      return next;
    });
  };
  const toggleJoin = (id: string) => {
    setJoinedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      localStorage.setItem("kel-joined-groups", JSON.stringify([...next]));
      return next;
    });
  };

  const filteredGroups = COMMUNITY_GROUPS.filter((g) =>
    feedTab === "Cultural" ? g.category === "Cultural" : g.category === "Connections",
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b pb-1">
        {(["Cultural", "Connections", "Protocols"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setFeedTab(t)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${feedTab === t ? "border-b-2 border-blue-500 text-blue-700" : "text-muted-foreground hover:text-foreground"}`}
          >{t}</button>
        ))}
      </div>

      {feedTab === "Protocols" ? (
        <div className="space-y-4">
          {PROTOCOLS.map((p) => (
            <Card key={p.title} className="border-blue-100">
              <CardContent className="pt-4 pb-4">
                <div className="flex gap-3">
                  <span className="text-3xl">{p.emoji}</span>
                  <div className="flex-1">
                    <p className="font-semibold text-navy">{p.title}</p>
                    <p className="text-sm text-muted-foreground mt-1">{p.description}</p>
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {p.domains.map((d) => (
                        <Badge key={d} variant="outline" className="text-xs" style={{ borderColor: PILLAR[d as keyof typeof PILLAR]?.color, color: PILLAR[d as keyof typeof PILLAR]?.color }}>
                          {d}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Groups list */}
          <div className="space-y-3">
            {filteredGroups.map((g) => (
              <Card key={g.id} className="border-blue-100">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{g.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-navy">{g.name}</p>
                      <p className="text-xs text-muted-foreground">{g.members} members</p>
                    </div>
                    <Button
                      size="sm"
                      variant={joinedGroups.has(g.id) ? "default" : "outline"}
                      className={`h-8 text-xs shrink-0 ${joinedGroups.has(g.id) ? "bg-blue-600 hover:bg-blue-700 text-white" : "border-blue-300 text-blue-700 hover:bg-blue-50"}`}
                      onClick={() => { toggleJoin(g.id); toast.success(joinedGroups.has(g.id) ? "Left group" : "Joined group!"); }}
                    >
                      {joinedGroups.has(g.id) ? "✓ Joined" : "+ Join"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Feed */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Community Feed</h3>
            <div className="space-y-3">
              {FEED_POSTS.filter((_, i) => feedTab === "Connections" || i < 3).map((post) => (
                <Card key={post.id} className="border-blue-100">
                  <CardContent className="pt-4 pb-3">
                    <div className="flex items-start gap-2 mb-2">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-semibold text-blue-700 shrink-0">
                        {post.author[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-medium text-navy">{post.author}</span>
                          <span className="text-xs text-muted-foreground">· {post.time}</span>
                        </div>
                        <span className="text-xs text-blue-600">{post.emoji} {post.group}</span>
                      </div>
                    </div>
                    <p className="text-sm text-foreground">{post.content}</p>
                    <div className="flex gap-4 mt-3">
                      <button
                        onClick={() => toggleLike(post.id)}
                        className={`flex items-center gap-1.5 text-xs transition-colors ${likedPosts.has(post.id) ? "text-red-500" : "text-muted-foreground hover:text-red-400"}`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${likedPosts.has(post.id) ? "fill-current" : ""}`} />
                        {post.likes + (likedPosts.has(post.id) ? 1 : 0)}
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── PAGE SHELL ───────────────────────────────────────────────────────────────
export default function PatientHealthProfile() {
  const TABS = [
    { key: "Mind",      label: "Mind",      emoji: "🧠" },
    { key: "Body",      label: "Body",      emoji: "💪" },
    { key: "Nutrition", label: "Nutrition", emoji: "🥗" },
    { key: "Spirit",    label: "Spirit",    emoji: "✨" },
    { key: "Community", label: "Community", emoji: "🤝" },
  ] as const;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">My Health Profile</h1>
        <p className="text-muted-foreground mt-1">Track your wellbeing across all 5 pillars — mind, body, nutrition, spirit, and community.</p>
      </div>

      <Tabs defaultValue="Mind">
        <TabsList className="grid grid-cols-5 w-full">
          {TABS.map((t) => (
            <TabsTrigger key={t.key} value={t.key} className="flex flex-col gap-0.5 py-2 h-auto">
              <span className="text-base">{t.emoji}</span>
              <span className="text-xs hidden sm:block">{t.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="Mind"      className="mt-4"><MindTab      /></TabsContent>
        <TabsContent value="Body"      className="mt-4"><BodyTab      /></TabsContent>
        <TabsContent value="Nutrition" className="mt-4"><NutritionTab /></TabsContent>
        <TabsContent value="Spirit"    className="mt-4"><SpiritTab    /></TabsContent>
        <TabsContent value="Community" className="mt-4"><CommunityTab /></TabsContent>
      </Tabs>
    </div>
  );
}
