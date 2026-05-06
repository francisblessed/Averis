import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WellnessRadar } from "@/components/WellnessRadar";
import { DailyContentCard } from "@/components/DailyContentCard";
import { fmtDate, fmtRelative, DOMAINS } from "@/lib/domain";
import {
  Calendar, MessageSquare, FileText, Heart, BookOpen, TrendingUp,
  Target, Stethoscope, X, CheckCircle2, Activity, Star, Flame,
  Brain, Dumbbell, Salad, Sparkles, Users, Footprints, Utensils,
  Smile, ClipboardList, ThumbsUp,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

// ─── Brand data ───────────────────────────────────────────────────────────────
const DOMAIN_META = [
  { key: "mindScore",      label: "Mind",      emoji: "🧠", color: "#7F77DD", Icon: Brain,     bg: "bg-purple-50",  border: "border-purple-200" },
  { key: "bodyScore",      label: "Body",      emoji: "💚", color: "#277458", Icon: Dumbbell,  bg: "bg-teal-50",    border: "border-teal-200"   },
  { key: "nutritionScore", label: "Nutrition", emoji: "🌿", color: "#639922", Icon: Salad,     bg: "bg-green-50",   border: "border-green-200"  },
  { key: "spiritScore",    label: "Spirit",    emoji: "✨", color: "#BA7517", Icon: Sparkles,  bg: "bg-amber-50",   border: "border-amber-200"  },
  { key: "communityScore", label: "Community", emoji: "🤝", color: "#378ADD", Icon: Users,     bg: "bg-blue-50",    border: "border-blue-200"   },
] as const;

const ACTIVITY_LABELS: Record<string, { label: string; icon: React.ElementType }> = {
  mood_checkin: { label: "Mood Check-in",   icon: Smile      },
  step_log:     { label: "Steps Logged",    icon: Footprints },
  meal_log:     { label: "Meal Logged",     icon: Utensils   },
  journal:      { label: "Journal Entry",   icon: BookOpen   },
  meditation:   { label: "Meditation",      icon: Sparkles   },
  workout:      { label: "Workout",         icon: Dumbbell   },
};

const DOMAIN_EMOJI: Record<string, string> = {
  Mind: "🧠", Body: "💚", Nutrition: "🌿", Spirit: "✨", Community: "🤝",
};

const DOMAIN_SUGGESTIONS: Record<string, string[]> = {
  Mind:      ["Meditation (10 min)", "Journaling", "Therapy or counseling session"],
  Body:      ["Yoga or stretching", "Gym workout", "Walk or jog outside"],
  Nutrition: ["Meal prep healthy lunches", "Hydration tracking", "Cook a new nourishing recipe"],
  Spirit:    ["Prayer or devotional reading", "Gratitude practice", "Quiet reflection time"],
  Community: ["Quality time with family", "Join a community group", "Call or text a friend"],
};

const PILLAR_LINES = [
  { key: "mindScore",      name: "Mind",      color: "#7F77DD" },
  { key: "bodyScore",      name: "Body",      color: "#277458" },
  { key: "nutritionScore", name: "Nutrition", color: "#639922" },
  { key: "spiritScore",    name: "Spirit",    color: "#BA7517" },
  { key: "communityScore", name: "Community", color: "#378ADD" },
];

const CARE_PLAN_SECTIONS = [
  { key: "clinicalGoals",  label: "Mind",      color: "#7F77DD" },
  { key: "movementPlan",   label: "Body",      color: "#277458" },
  { key: "nutritionGoals", label: "Nutrition", color: "#639922" },
  { key: "spiritGrounding",label: "Spirit",    color: "#BA7517" },
  { key: "supportNetwork", label: "Community", color: "#378ADD" },
];

function getWeekKey() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay() === 0 ? 6 : d.getDay() - 1;
  d.setDate(d.getDate() - dow);
  return `quickwin-${d.toISOString().slice(0, 10)}`;
}

// ─── 1. Domain Score Cards ────────────────────────────────────────────────────
function DomainScoreCards({ checkin }: { checkin: any }) {
  if (!checkin) {
    return (
      <Card>
        <CardContent className="p-5 text-center text-sm text-muted-foreground">
          No wellness check-in yet — your domain scores will appear here after your first visit.
        </CardContent>
      </Card>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Your 5 Pillar Scores</h2>
        <Link href="/wellness-map" className="text-xs text-[hsl(var(--green))] hover:underline">View full map →</Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {DOMAIN_META.map(({ key, label, emoji, color, Icon, bg, border }) => {
          const score = checkin[key] as number ?? 0;
          const pct = Math.round((score / 10) * 100);
          return (
            <Card key={key} className={`${bg} ${border} border`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="h-7 w-7 rounded-md flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
                    <Icon className="h-4 w-4" style={{ color }} aria-hidden="true" />
                  </div>
                  <span className="text-lg font-bold text-navy">{score}<span className="text-xs font-normal text-muted-foreground">/10</span></span>
                </div>
                <p className="text-xs font-semibold text-navy mb-1.5">{emoji} {label}</p>
                <div className="w-full h-1.5 rounded-full bg-gray-200 overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── 2. Streak + Level Badge ──────────────────────────────────────────────────
function StreakAndLevelCard({ streakDays, level, lifetimePoints }: {
  streakDays: number;
  level: { name: string; stars: number; badge: string; color: string } | null;
  lifetimePoints: number;
}) {
  const stars = level?.stars ?? 1;
  const badge = level?.badge ?? "⬜";
  const levelName = level?.name ?? "Wellness Starter";
  const levelColor = level?.color ?? "#9CA3AF";

  return (
    <Card className="border-[hsl(var(--green))]/30">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {/* Streak */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="h-10 w-10 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0">
              <Flame className="h-5 w-5 text-orange-500" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-navy">{streakDays}</span>
                <span className="text-xs text-muted-foreground">day streak</span>
              </div>
              <p className="text-xs text-muted-foreground truncate">Keep logging daily to build your streak</p>
            </div>
          </div>

          <div className="w-px h-10 bg-border shrink-0" />

          {/* Star level */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div
              className="h-10 w-10 rounded-full flex items-center justify-center text-lg shrink-0"
              style={{ backgroundColor: `${levelColor}20`, border: `2px solid ${levelColor}` }}
            >
              {badge}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-navy truncate">{levelName}</div>
              <div className="flex gap-0.5 mt-0.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className="h-3 w-3"
                    style={{ fill: i < stars ? levelColor : "transparent", stroke: i < stars ? levelColor : "#D1D5DB" }}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{lifetimePoints.toLocaleString()} pts</p>
            </div>
          </div>

          <Link href="/achievements" className="hidden sm:block shrink-0">
            <Button variant="outline" size="sm" className="h-8 text-xs">View all</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── 3. Recent Activity Log ───────────────────────────────────────────────────
function RecentActivityLog({ activities }: { activities: any[] }) {
  if (!activities || activities.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4 text-[hsl(var(--green))]" />
              Recent Activity
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No activity logged yet. Start tracking to see your progress here.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-[hsl(var(--green))]" />
            Recent Activity
          </CardTitle>
          <Link href="/progress" className="text-xs text-[hsl(var(--green))] hover:underline">View all →</Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-0">
        {activities.map((a: any, i: number) => {
          const meta = ACTIVITY_LABELS[a.activityType] ?? { label: a.activityType, icon: Activity };
          const Icon = meta.icon;
          const domainColor = DOMAIN_META.find(d => d.label === a.domain)?.color ?? "#9CA3AF";

          let detail = "";
          try {
            const notes = a.notes ? JSON.parse(a.notes) : null;
            if (a.activityType === "step_log" && notes?.steps) detail = `${notes.steps.toLocaleString()} steps`;
            else if (a.activityType === "meal_log" && notes?.name) detail = notes.name;
            else if (a.activityType === "mood_checkin" && a.mood) detail = ["", "😔", "😐", "🙂", "😊", "🤩"][a.mood] ?? "";
          } catch {}

          return (
            <div key={a.id} className={`flex items-center gap-3 py-2.5 ${i < activities.length - 1 ? "border-b" : ""}`}>
              <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${domainColor}15` }}>
                <Icon className="h-4 w-4" style={{ color: domainColor }} aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-navy">{meta.label}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0" style={{ borderColor: `${domainColor}60`, color: domainColor }}>
                    {a.domain}
                  </Badge>
                </div>
                {detail && <p className="text-xs text-muted-foreground mt-0.5 truncate">{detail}</p>}
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-muted-foreground">{new Date(a.loggedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
                {a.pointsEarned > 0 && (
                  <div className="text-[10px] font-semibold text-[hsl(var(--green))]">+{a.pointsEarned} pts</div>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ─── 4. Care Plan Summary ─────────────────────────────────────────────────────
function CarePlanSummary({ carePlan }: { carePlan: any }) {
  if (!carePlan) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-[hsl(var(--green))]" />
            Care Plan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Your provider hasn't started your care plan yet.</p>
          <Link href="/care-plan"><Button variant="outline" size="sm" className="mt-3 h-8 text-xs">View care plan →</Button></Link>
        </CardContent>
      </Card>
    );
  }

  const filled = CARE_PLAN_SECTIONS.filter(s => carePlan[s.key] && String(carePlan[s.key]).trim().length > 0);
  const pct = Math.round((filled.length / CARE_PLAN_SECTIONS.length) * 100);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-[hsl(var(--green))]" />
            Care Plan
          </CardTitle>
          <Link href="/care-plan" className="text-xs text-[hsl(var(--green))] hover:underline">Full plan →</Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">{filled.length}/{CARE_PLAN_SECTIONS.length} pillars filled by provider</span>
            <span className="font-semibold text-navy">{pct}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
            <div className="h-full rounded-full bg-[hsl(var(--green))] transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="space-y-2">
          {CARE_PLAN_SECTIONS.map(s => {
            const value = carePlan[s.key] ? String(carePlan[s.key]).trim() : null;
            return (
              <div key={s.key} className="flex items-start gap-2">
                <div className="h-2 w-2 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: value ? s.color : "#D1D5DB" }} />
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold" style={{ color: s.color }}>{s.label}</span>
                  {value ? (
                    <p className="text-xs text-muted-foreground truncate">{value.slice(0, 80)}{value.length > 80 ? "…" : ""}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">Not set yet</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── 5. Holistic Snapshot Trend ───────────────────────────────────────────────
function HolisticSnapshotCard({ checkins }: { checkins: any[] }) {
  if (!checkins || checkins.length < 2) return null;

  const chartData = checkins
    .slice(0, 12)
    .reverse()
    .map((c: any) => ({
      date: new Date(c.visitDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      mindScore:      c.mindScore,
      bodyScore:      c.bodyScore,
      nutritionScore: c.nutritionScore,
      spiritScore:    c.spiritScore,
      communityScore: c.communityScore,
    }));

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-[hsl(var(--green))]" />
          <CardTitle className="text-base">Holistic Score Trends</CardTitle>
          <Badge variant="outline" className="text-xs ml-auto">All 5 Pillars</Badge>
        </div>
        <p className="text-xs text-muted-foreground">Your pillar scores across your last {checkins.length} check-ins</p>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: -28, bottom: 0 }}>
            <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e5e7eb" }}
              formatter={(val: any, name: string) => [`${val}/10`, name]}
            />
            <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: 11 }} />
            {PILLAR_LINES.map((p) => (
              <Line
                key={p.key}
                type="monotone"
                dataKey={p.key}
                name={p.name}
                stroke={p.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

// ─── 6. Weekly Highlights Card ────────────────────────────────────────────────
function WeeklyHighlightsCard() {
  const [highlights, setHighlights] = useState<any | null>(null);
  useEffect(() => { api("/wellness/highlights").then(setHighlights).catch(() => {}); }, []);
  if (!highlights) return null;
  const { visits, journalEntries, savedContent, topDomain } = highlights;
  if (visits === 0 && journalEntries === 0 && savedContent === 0) return null;

  return (
    <Card className="border-teal/30 bg-gradient-to-br from-teal/5 to-transparent">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-[hsl(var(--green))]" />
          <CardTitle className="text-base">Your Week at a Glance</CardTitle>
          <Badge variant="outline" className="text-xs ml-auto">This Week</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 text-center mb-3">
          <div><div className="text-2xl font-bold text-navy">{visits}</div><div className="text-xs text-muted-foreground">Wellness visit{visits !== 1 ? "s" : ""}</div></div>
          <div><div className="text-2xl font-bold text-navy">{journalEntries}</div><div className="text-xs text-muted-foreground">Journal {journalEntries !== 1 ? "entries" : "entry"}</div></div>
          <div><div className="text-2xl font-bold text-navy">{savedContent}</div><div className="text-xs text-muted-foreground">Content saved</div></div>
        </div>
        {topDomain && (
          <div className="text-xs text-center text-muted-foreground border-t pt-2">
            {DOMAIN_EMOJI[topDomain] ?? "⭐"} Most active domain this week: <strong className="text-navy">{topDomain}</strong>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── 7. Quick Win Card ────────────────────────────────────────────────────────
function QuickWinCard({ latest }: { latest: any }) {
  const [done, setDone] = useState(() => localStorage.getItem(getWeekKey()) === "1");
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(getWeekKey() + "-d") === "1");
  if (dismissed) return null;

  const domainScores: Record<string, number> = {
    Mind: latest.mindScore, Body: latest.bodyScore, Nutrition: latest.nutritionScore,
    Spirit: latest.spiritScore, Community: latest.communityScore,
  };
  const lowest = Object.entries(domainScores).sort(([, a], [, b]) => a - b)[0];
  if (!lowest) return null;
  const [domain, score] = lowest;
  const suggestions = DOMAIN_SUGGESTIONS[domain] ?? [];

  return (
    <Card className="border-[hsl(var(--green))]/40 bg-gradient-to-br from-[hsl(var(--green))]/8 to-transparent">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-[hsl(var(--green))]" />
            <div>
              <CardTitle className="text-base">Your Monday Quick Win</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Personalized goal based on your latest wellness scores</p>
            </div>
          </div>
          <button onClick={() => { localStorage.setItem(getWeekKey() + "-d", "1"); setDismissed(true); }} className="text-muted-foreground hover:text-foreground ml-2">
            <X className="h-4 w-4" />
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{DOMAIN_EMOJI[domain]}</span>
          <div>
            <p className="text-sm font-semibold text-navy">Focus on <span style={{ color: DOMAINS.find((d) => d.label === domain)?.hex }}>{domain}</span> this week</p>
            <p className="text-xs text-muted-foreground">Current score: {score}/10 — your lowest domain right now</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">3 suggested activities:</p>
          {suggestions.map((s) => (
            <div key={s} className="flex items-center gap-2 text-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--green))] shrink-0" />
              {s}
            </div>
          ))}
        </div>
        {done
          ? <div className="flex items-center gap-2 text-sm text-[hsl(var(--green))] font-medium"><CheckCircle2 className="h-4 w-4" /> Goal marked complete!</div>
          : <Button size="sm" className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white" onClick={() => { localStorage.setItem(getWeekKey(), "1"); setDone(true); }}><CheckCircle2 className="h-4 w-4 mr-1.5" /> Mark complete</Button>
        }
      </CardContent>
    </Card>
  );
}

// ─── 9. Pending Assessments Card ─────────────────────────────────────────────
function PendingAssessmentsCard() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    api("/assessments/pending").then((rows: any[]) => setCount(rows.length)).catch(() => {});
  }, []);
  if (count === 0) return null;
  return (
    <Card className="border-amber-300 bg-amber-50/60">
      <CardContent className="p-5 flex items-center gap-4">
        <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
          <ClipboardList className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-navy">
            You have {count} pending assessment{count > 1 ? "s" : ""}
          </p>
          <p className="text-sm text-muted-foreground mt-0.5">
            Your provider has sent you a clinical questionnaire to complete before your next appointment.
          </p>
        </div>
        <Link href="/assessments">
          <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white shrink-0">
            Complete now
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

// ─── 10. Review Prompt Card ───────────────────────────────────────────────────
function ReviewPromptCard() {
  const [data, setData] = useState<{ pendingVisits: any[]; marketplaceProviders: any[] } | null>(null);
  const [visitIdx, setVisitIdx] = useState(0);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [step, setStep] = useState<"prompt" | "form" | "done">("prompt");
  const [form, setForm] = useState({ overallRating: 5, culturalRating: 5, wouldRecommend: true, whatWentWell: "", suggestions: "", isPublic: false });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api("/reviews/pending-visits").then((d: any) => {
      setData(d);
      if (d?.marketplaceProviders?.length === 1) setSelectedProvider(d.marketplaceProviders[0].id);
    }).catch(() => {});
  }, []);

  if (!data || data.pendingVisits.length === 0 || data.marketplaceProviders.length === 0) return null;

  const visit = data.pendingVisits[visitIdx];
  if (!visit) return null;

  const skipKey = `review-skip-count-${visit.id}`;
  const skipCount = parseInt(localStorage.getItem(skipKey) ?? "0", 10);
  if (skipCount >= 3) return null;

  const skip = () => {
    const next = skipCount + 1;
    localStorage.setItem(skipKey, String(next));
    if (visitIdx + 1 < data.pendingVisits.length) setVisitIdx((i) => i + 1);
    else setData(null);
    setStep("prompt");
  };

  const submit = async () => {
    if (!selectedProvider) return;
    setSubmitting(true);
    try {
      await api("/provider-reviews", {
        method: "POST",
        body: JSON.stringify({
          marketplaceProviderId: selectedProvider,
          visitId: visit.id,
          ...form,
        }),
      });
      setStep("done");
    } catch {
      setStep("done");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "done") {
    return (
      <Card className="border-[hsl(var(--green))]/40 bg-[hsl(var(--green))]/5">
        <CardContent className="p-5 flex items-center gap-4">
          <CheckCircle2 className="h-8 w-8 text-[hsl(var(--green))] shrink-0" />
          <div>
            <p className="font-semibold text-navy">Review submitted — thank you!</p>
            <p className="text-sm text-muted-foreground mt-0.5">Your feedback helps other patients find culturally-affirming care.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (step === "prompt") {
    return (
      <Card className="border-navy/20 bg-navy/3">
        <CardContent className="p-5 flex items-start gap-4">
          <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <ThumbsUp className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-navy">How was your recent visit?</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              You visited <strong>{visit.placeName}</strong> on{" "}
              {new Date(visit.visitedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.
              Leave a quick rating to help your care team and community.
            </p>
            <div className="flex items-center gap-2 mt-3">
              <Button size="sm" className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white h-8" onClick={() => setStep("form")}>
                <Star className="h-3.5 w-3.5 mr-1.5" /> Leave a review
              </Button>
              <button onClick={skip} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2">
                Not now ({3 - skipCount - 1} skip{3 - skipCount - 1 !== 1 ? "s" : ""} left)
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-[hsl(var(--green))]/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-400" /> Rate your provider
          </CardTitle>
          <button onClick={skip} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
        <p className="text-xs text-muted-foreground">Visit: {visit.placeName} on {new Date(visit.visitedAt).toLocaleDateString()}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.marketplaceProviders.length > 1 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-1.5">Which provider are you reviewing?</p>
            <div className="flex flex-wrap gap-2">
              {data.marketplaceProviders.map((p: any) => (
                <button key={p.id} onClick={() => setSelectedProvider(p.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${selectedProvider === p.id ? "bg-navy text-white border-navy" : "bg-white text-gray-600 border-gray-300 hover:border-gray-400"}`}>
                  {p.displayName}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-1">Overall rating</p>
            <div className="flex gap-0.5">
              {[1,2,3,4,5].map((i) => (
                <button key={i} onClick={() => setForm((f) => ({ ...f, overallRating: i }))}>
                  <Star className={`h-7 w-7 transition-colors ${i <= form.overallRating ? "fill-amber-400 text-amber-400" : "text-gray-200 hover:text-amber-200"}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-1">Cultural competency</p>
            <div className="flex gap-0.5">
              {[1,2,3,4,5].map((i) => (
                <button key={i} onClick={() => setForm((f) => ({ ...f, culturalRating: i }))}>
                  <Star className={`h-7 w-7 transition-colors ${i <= form.culturalRating ? "fill-[hsl(var(--green))] text-[hsl(var(--green))]" : "text-gray-200 hover:text-[hsl(var(--green))]/30"}`} />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-1.5">Would you recommend?</p>
          <div className="flex gap-2">
            {[true, false].map((v) => (
              <Button key={String(v)} size="sm" variant={form.wouldRecommend === v ? "default" : "outline"}
                className={form.wouldRecommend === v ? (v ? "bg-green-600 hover:bg-green-700 text-white h-7 text-xs" : "bg-red-600 hover:bg-red-700 text-white h-7 text-xs") : "h-7 text-xs"}
                onClick={() => setForm((f) => ({ ...f, wouldRecommend: v }))}>
                {v ? "Yes" : "No"}
              </Button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-1">What went well? (optional)</p>
          <textarea value={form.whatWentWell} onChange={(e) => setForm((f) => ({ ...f, whatWentWell: e.target.value }))}
            placeholder="e.g. Very culturally affirming, listened without judgment…"
            rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[hsl(var(--green))]/40" />
        </div>
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-1">Suggestions? (optional)</p>
          <textarea value={form.suggestions} onChange={(e) => setForm((f) => ({ ...f, suggestions: e.target.value }))}
            placeholder="Anything you'd like to see improved…"
            rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[hsl(var(--green))]/40" />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="rp-public" checked={form.isPublic} onChange={(e) => setForm((f) => ({ ...f, isPublic: e.target.checked }))} className="h-3.5 w-3.5 accent-[hsl(var(--green))]" />
          <label htmlFor="rp-public" className="text-xs text-muted-foreground cursor-pointer">Show my name with this review (unchecked = anonymous)</label>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={submit} disabled={!selectedProvider || submitting}
            className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white text-xs">
            {submitting ? "Submitting…" : "Submit Review"}
          </Button>
          <Button size="sm" variant="ghost" className="text-xs" onClick={skip}>Skip</Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── 8. Consultation Prompt ───────────────────────────────────────────────────
function ConsultationPromptCard({ daysSince, providerName }: { daysSince: number | null; providerName?: string }) {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem("consult-prompt-" + new Date().toISOString().slice(0, 7)) === "1");
  if (dismissed) return null;

  return (
    <Card className="border-coral/30 bg-coral/5">
      <CardContent className="p-5 flex items-start gap-4">
        <div className="h-10 w-10 rounded-full bg-coral/15 text-coral flex items-center justify-center shrink-0">
          <Stethoscope className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-navy">
            {daysSince === null ? "Ready for your first visit?" : `It's been ${daysSince} days since your last clinical visit`}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {daysSince === null
              ? "Booking a visit with your provider unlocks personalized care planning and wellness check-ins."
              : `Regular check-ins with ${providerName ?? "your provider"} help keep your wellness plan on track.`}
          </p>
          <div className="flex items-center gap-3 mt-3">
            <Link href="/book"><Button size="sm" className="bg-coral hover:bg-coral/90 text-white h-8"><Calendar className="h-3.5 w-3.5 mr-1.5" /> Book a visit</Button></Link>
            <button onClick={() => { localStorage.setItem("consult-prompt-" + new Date().toISOString().slice(0, 7), "1"); setDismissed(true); }} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2">Remind me later</button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main dashboard ───────────────────────────────────────────────────────────
export default function PatientDashboard() {
  const [d, setD] = useState<any | null>(null);
  const [achData, setAchData] = useState<any | null>(null);
  const [activities, setActivities] = useState<any[]>([]);

  const isMonday = new Date().getDay() === 1;
  const isSunday = new Date().getDay() === 0;

  useEffect(() => {
    // All 3 fetches in parallel — same API source on mobile and desktop
    Promise.all([
      api("/dashboard/patient"),
      api("/achievements").catch(() => null),
      api("/activities?limit=5").catch(() => []),
    ]).then(([dash, ach, acts]) => {
      setD(dash);
      setAchData(ach);
      setActivities(Array.isArray(acts) ? acts : []);
    });
  }, []);

  if (!d) {
    return (
      <div className="p-8 flex items-center gap-3 text-muted-foreground">
        <div className="h-5 w-5 rounded-full border-2 border-[hsl(var(--green))] border-t-transparent animate-spin" />
        Loading your dashboard…
      </div>
    );
  }

  const latest = d.latestCheckin;
  const previous = d.checkins?.[1];
  const daysSinceLastVisit = latest
    ? Math.floor((Date.now() - new Date(latest.visitDate).getTime()) / 86_400_000)
    : null;
  const showConsultationPrompt = daysSinceLastVisit === null || daysSinceLastVisit >= 30;

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">

      {/* ── 1. Patient name + welcome ─────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-navy">
          Hi, {d.patient.name?.split(" ")[0]}.
        </h1>
        <p className="text-muted-foreground mt-1">Your whole-person care, in one place.</p>
      </div>

      {/* ── 2. 5 Domain Score Cards ───────────────────────────────────────── */}
      <DomainScoreCards checkin={latest} />

      {/* ── 6. Streak + Star Level Badge ─────────────────────────────────── */}
      {achData && (
        <StreakAndLevelCard
          streakDays={achData.streakDays ?? 0}
          level={achData.level}
          lifetimePoints={achData.lifetimePoints ?? 0}
        />
      )}

      {/* ── 3. Today's spiritual / daily content card ─────────────────────── */}
      <DailyContentCard />

      {/* ── Weekly highlights (Sundays) + Quick Win (Mondays) ─────────────── */}
      {isSunday && <WeeklyHighlightsCard />}
      {isMonday && latest && <QuickWinCard latest={latest} />}

      {/* ── Pending clinical assessments ──────────────────────────────────── */}
      <PendingAssessmentsCard />

      {/* ── Review prompt for recent wellness visits ──────────────────────── */}
      <ReviewPromptCard />

      {/* ── Consultation prompt ────────────────────────────────────────────── */}
      {showConsultationPrompt && (
        <ConsultationPromptCard daysSince={daysSinceLastVisit} providerName={d.provider?.name} />
      )}

      {/* ── 5. Upcoming appointment + Care Team ───────────────────────────── */}
      {d.upcomingAppointment ? (
        <Card className="border-teal/30 bg-teal/5">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-[hsl(var(--green))] flex items-center justify-center text-white shrink-0">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs uppercase tracking-wider text-[hsl(var(--green))] font-semibold">Upcoming visit</div>
              <div className="text-lg font-semibold text-navy">{fmtDate(d.upcomingAppointment.scheduledFor)}</div>
              <div className="text-sm text-muted-foreground">
                with {d.provider?.name ?? "your provider"} ·{" "}
                {new Date(d.upcomingAppointment.scheduledFor).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
              </div>
            </div>
            <Link href="/book" className="shrink-0">
              <Button size="sm" variant="outline" className="h-8 text-xs hidden sm:flex">Reschedule</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center shrink-0">
              <Calendar className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-navy">No upcoming visit</p>
              <p className="text-sm text-muted-foreground">
                {d.provider?.name ? `Care team: ${d.provider.name}` : "Book a visit to start your care plan."}
              </p>
            </div>
            <Link href="/book" className="shrink-0">
              <Button size="sm" className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white h-8 text-xs">Book visit</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* ── Main 2-col grid: Wellness Map + Quick Actions ─────────────────── */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-end justify-between">
              <CardTitle>Your Wellness Map</CardTitle>
              <Link href="/wellness-map" className="text-sm text-[hsl(var(--green))] hover:underline">View detail →</Link>
            </div>
            <p className="text-sm text-muted-foreground">
              {latest
                ? `Last updated ${fmtRelative(latest.visitDate)} with ${d.provider?.name ?? "your provider"}.`
                : "No check-ins yet."}
            </p>
          </CardHeader>
          <CardContent>
            {latest ? (
              <WellnessRadar
                current={{ mind: latest.mindScore, body: latest.bodyScore, nutrition: latest.nutritionScore, spirit: latest.spiritScore, community: latest.communityScore }}
                previous={previous && { mind: previous.mindScore, body: previous.bodyScore, nutrition: previous.nutritionScore, spirit: previous.spiritScore, community: previous.communityScore }}
              />
            ) : (
              <p className="text-sm text-muted-foreground py-12 text-center">Check back after your first visit.</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-teal/10 text-[hsl(var(--green))] flex items-center justify-center shrink-0"><FileText className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-navy">{d.activeRx.length} active Rx</div>
                  <Link href="/rx" className="text-xs text-[hsl(var(--green))] hover:underline">View prescriptions →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-spirit/15 text-spirit flex items-center justify-center shrink-0"><Heart className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-navy">Care Plan</div>
                  <Link href="/care-plan" className="text-xs text-[hsl(var(--green))] hover:underline">Review your plan →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0"><BookOpen className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-navy">My Journal</div>
                  <Link href="/journal" className="text-xs text-[hsl(var(--green))] hover:underline">Write a new entry →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/book"><Button className="w-full bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white text-xs h-9"><Calendar className="h-3.5 w-3.5 mr-1" /> Book visit</Button></Link>
            <Link href="/messages"><Button variant="outline" className="w-full text-xs h-9"><MessageSquare className="h-3.5 w-3.5 mr-1" /> Message</Button></Link>
          </div>
        </div>
      </div>

      {/* ── 8. Care Plan Progress Summary ─────────────────────────────────── */}
      <CarePlanSummary carePlan={d.carePlan} />

      {/* ── 4. Active Wellness Rx ─────────────────────────────────────────── */}
      {d.activeRx.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-[hsl(var(--green))]" />
                Active Wellness Rx
              </CardTitle>
              <Link href="/rx" className="text-xs text-[hsl(var(--green))] hover:underline">View all →</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {d.activeRx.map((r: any) => (
              <div key={r.id} className="flex items-start justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge style={{ backgroundColor: DOMAIN_META.find(dm => dm.label === r.domain)?.color, color: "#fff" }}>{r.domain}</Badge>
                    <span className="font-semibold text-navy text-sm">{r.serviceType}</span>
                  </div>
                  {r.rationale && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{r.rationale}</p>}
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">{fmtDate(r.issuedDate)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ── 7. Recent Activity Log ────────────────────────────────────────── */}
      <RecentActivityLog activities={activities} />

      {/* ── Holistic Score Trends ─────────────────────────────────────────── */}
      <HolisticSnapshotCard checkins={d.checkins ?? []} />

    </div>
  );
}
