import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WellnessRadar } from "@/components/WellnessRadar";
import { DailyContentCard } from "@/components/DailyContentCard";
import { fmtDate, fmtRelative, DOMAINS } from "@/lib/domain";
import { Calendar, MessageSquare, FileText, Heart, BookOpen, TrendingUp, Target, Stethoscope, X, CheckCircle2, Activity } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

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

function getWeekKey() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay() === 0 ? 6 : d.getDay() - 1;
  d.setDate(d.getDate() - dow);
  return `quickwin-${d.toISOString().slice(0, 10)}`;
}

function QuickWinCard({ latest }: { latest: any }) {
  const [done, setDone] = useState(() => localStorage.getItem(getWeekKey()) === "1");
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(getWeekKey() + "-d") === "1");

  if (dismissed) return null;

  const domainScores: Record<string, number> = {
    Mind:      latest.mindScore,
    Body:      latest.bodyScore,
    Nutrition: latest.nutritionScore,
    Spirit:    latest.spiritScore,
    Community: latest.communityScore,
  };

  const lowest = Object.entries(domainScores).sort(([, a], [, b]) => a - b)[0];
  if (!lowest) return null;
  const [domain, score] = lowest;
  const suggestions = DOMAIN_SUGGESTIONS[domain] ?? [];

  const markDone = () => {
    localStorage.setItem(getWeekKey(), "1");
    setDone(true);
  };
  const dismiss = () => {
    localStorage.setItem(getWeekKey() + "-d", "1");
    setDismissed(true);
  };

  return (
    <Card className="border-[hsl(var(--teal))]/40 bg-gradient-to-br from-[hsl(var(--teal))]/8 to-transparent">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-[hsl(var(--teal))]" />
            <div>
              <CardTitle className="text-base">Your Monday Quick Win</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Personalized goal based on your latest wellness scores</p>
            </div>
          </div>
          <button onClick={dismiss} className="text-muted-foreground hover:text-foreground transition-colors ml-2 mt-0.5">
            <X className="h-4 w-4" />
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{DOMAIN_EMOJI[domain]}</span>
          <div>
            <p className="text-sm font-semibold text-navy">
              Focus on <span style={{ color: DOMAINS.find((d) => d.label === domain)?.hex ?? undefined }}>{domain}</span> this week
            </p>
            <p className="text-xs text-muted-foreground">Current score: {score}/100 — your lowest domain right now</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">3 suggested activities:</p>
          {suggestions.map((s) => (
            <div key={s} className="flex items-center gap-2 text-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--teal))] shrink-0" />
              {s}
            </div>
          ))}
        </div>
        {done ? (
          <div className="flex items-center gap-2 text-sm text-[hsl(var(--teal))] font-medium">
            <CheckCircle2 className="h-4 w-4" /> Goal marked complete — great work this week!
          </div>
        ) : (
          <Button
            size="sm"
            className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white"
            onClick={markDone}
          >
            <CheckCircle2 className="h-4 w-4 mr-1.5" /> Mark this week's goal complete
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function ConsultationPromptCard({ daysSince, providerName }: { daysSince: number | null; providerName?: string }) {
  const [dismissed, setDismissed] = useState(() => {
    const key = "consult-prompt-" + new Date().toISOString().slice(0, 7);
    return localStorage.getItem(key) === "1";
  });

  const dismiss = () => {
    const key = "consult-prompt-" + new Date().toISOString().slice(0, 7);
    localStorage.setItem(key, "1");
    setDismissed(true);
  };

  if (dismissed) return null;

  return (
    <Card className="border-coral/30 bg-coral/5">
      <CardContent className="p-5 flex items-start gap-4">
        <div className="h-10 w-10 rounded-full bg-coral/15 text-coral flex items-center justify-center shrink-0">
          <Stethoscope className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-navy">
            {daysSince === null
              ? "Ready for your first visit?"
              : `It's been ${daysSince} days since your last clinical visit`}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {daysSince === null
              ? "Booking a visit with your provider unlocks personalized care planning and wellness check-ins."
              : `Regular check-ins with ${providerName ?? "your provider"} help keep your wellness plan on track.`}
          </p>
          <div className="flex items-center gap-3 mt-3">
            <Link href="/book">
              <Button size="sm" className="bg-coral hover:bg-coral/90 text-white h-8">
                <Calendar className="h-3.5 w-3.5 mr-1.5" /> Book a visit
              </Button>
            </Link>
            <button onClick={dismiss} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2">
              Remind me later
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function WeeklyHighlightsCard() {
  const [highlights, setHighlights] = useState<any | null>(null);
  useEffect(() => {
    api("/wellness/highlights").then(setHighlights).catch(() => {});
  }, []);
  if (!highlights) return null;
  const { visits, journalEntries, savedContent, topDomain } = highlights;
  if (visits === 0 && journalEntries === 0 && savedContent === 0) return null;

  return (
    <Card className="border-teal/30 bg-gradient-to-br from-teal/5 to-transparent">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-[hsl(var(--teal))]" aria-hidden="true" />
          <CardTitle className="text-base">Your Week at a Glance</CardTitle>
          <Badge variant="outline" className="text-xs ml-auto">This Week</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 text-center mb-3">
          <div>
            <div className="text-2xl font-bold text-navy">{visits}</div>
            <div className="text-xs text-muted-foreground">Wellness visit{visits !== 1 ? "s" : ""}</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-navy">{journalEntries}</div>
            <div className="text-xs text-muted-foreground">Journal {journalEntries !== 1 ? "entries" : "entry"}</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-navy">{savedContent}</div>
            <div className="text-xs text-muted-foreground">Content saved</div>
          </div>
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

const PILLAR_LINES = [
  { key: "mindScore",      name: "Mind",      color: "#7F77DD" },
  { key: "bodyScore",      name: "Body",      color: "#00B4A0" },
  { key: "nutritionScore", name: "Nutrition", color: "#639922" },
  { key: "spiritScore",    name: "Spirit",    color: "#BA7517" },
  { key: "communityScore", name: "Community", color: "#378ADD" },
];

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
          <Activity className="h-5 w-5 text-[hsl(var(--teal))]" />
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

export default function PatientDashboard() {
  const [d, setD] = useState<any | null>(null);
  const isMonday = new Date().getDay() === 1;
  const isSunday = new Date().getDay() === 0;
  useEffect(() => { api("/dashboard/patient").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;
  const latest = d.latestCheckin;
  const previous = d.checkins?.[1];

  const daysSinceLastVisit = latest
    ? Math.floor((Date.now() - new Date(latest.visitDate).getTime()) / 86_400_000)
    : null;
  const showConsultationPrompt = daysSinceLastVisit === null || daysSinceLastVisit >= 30;

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Hi, {d.patient.name?.split(" ")[0]}.</h1>
        <p className="text-muted-foreground mt-1">Your whole-person care, in one place.</p>
      </div>

      <DailyContentCard />

      {isSunday && <WeeklyHighlightsCard />}

      {isMonday && latest && <QuickWinCard latest={latest} />}

      {showConsultationPrompt && (
        <ConsultationPromptCard daysSince={daysSinceLastVisit} providerName={d.provider?.name} />
      )}

      {d.upcomingAppointment && (
        <Card className="border-teal/30 bg-teal/5">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-teal flex items-center justify-center text-white">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="text-xs uppercase tracking-wider text-teal font-semibold">Upcoming visit</div>
              <div className="text-lg font-semibold text-navy">{fmtDate(d.upcomingAppointment.scheduledFor)}</div>
              <div className="text-sm text-muted-foreground">
                with {d.provider?.name ?? "your provider"} ·{" "}
                {new Date(d.upcomingAppointment.scheduledFor).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-end justify-between">
              <CardTitle>Your Wellness Map</CardTitle>
              <Link href="/wellness-map" className="text-sm text-teal hover:underline">View detail →</Link>
            </div>
            <p className="text-sm text-muted-foreground">
              {latest ? `Last updated ${fmtRelative(latest.visitDate)} with ${d.provider?.name ?? "your provider"}.` : "No check-ins yet."}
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
                <div className="h-10 w-10 rounded-lg bg-teal/10 text-[hsl(var(--teal))] flex items-center justify-center"><FileText className="h-5 w-5" /></div>
                <div className="flex-1">
                  <div className="font-semibold text-navy">{d.activeRx.length} active Rx</div>
                  <Link href="/rx" className="text-xs text-teal hover:underline">View prescriptions →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-spirit/15 text-spirit flex items-center justify-center"><Heart className="h-5 w-5" /></div>
                <div className="flex-1">
                  <div className="font-semibold text-navy">Care Plan</div>
                  <Link href="/care-plan" className="text-xs text-teal hover:underline">Review your plan →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center"><BookOpen className="h-5 w-5" /></div>
                <div className="flex-1">
                  <div className="font-semibold text-navy">My Journal</div>
                  <Link href="/journal" className="text-xs text-teal hover:underline">Write a new entry →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <Link href="/book"><Button className="w-full bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white"><Calendar className="h-4 w-4 mr-1.5" /> Book a visit</Button></Link>
          <Link href="/messages"><Button variant="outline" className="w-full"><MessageSquare className="h-4 w-4 mr-1.5" /> Message your provider</Button></Link>
        </div>
      </div>

      <HolisticSnapshotCard checkins={d.checkins ?? []} />

      {d.activeRx.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Active Wellness Rx</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {d.activeRx.map((r: any) => (
              <div key={r.id} className="flex items-start justify-between border-b pb-3 last:border-0 last:pb-0">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge>{r.domain}</Badge>
                    <span className="font-semibold text-navy">{r.serviceType}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{r.rationale}</p>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{fmtDate(r.issuedDate)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
