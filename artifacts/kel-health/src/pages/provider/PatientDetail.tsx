import { useEffect, useState, useCallback } from "react";
import { Link, useParams, useLocation } from "wouter";
import { api, apiUrl, tokenStorage } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { WellnessRadar } from "@/components/WellnessRadar";
import { AutoSaveIndicator } from "@/components/AutoSaveIndicator";
import { useAutoSave } from "@/lib/useAutoSave";
import { DOMAINS, fmtDate, fmtRelative } from "@/lib/domain";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  ArrowLeft, Save, FileText, Download, Plus, ClipboardList, History, Loader2,
  Eye, Clock, MapPin, Calendar, Trophy, AlertTriangle, CheckCircle, CheckCircle2, ShieldCheck,
  Smartphone, Zap, Activity, Target, Star, Flag, Info, ChevronDown, ChevronUp, Sparkles,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { PatientHistoryTab } from "./PatientHistoryTab";
import { ExternalNotesTab } from "./ExternalNotesTab";
import { QuestionnairesTab } from "./QuestionnairesTab";

// ── Level constants ──────────────────────────────────────────────────────────
const LEVELS = [
  { name: "Wellness Starter",  badge: "⬜", minPts: 0,    color: "#9CA3AF" },
  { name: "Wellness Explorer", badge: "🥉", minPts: 200,  color: "#CD7F32" },
  { name: "Wellness Builder",  badge: "🥈", minPts: 500,  color: "#C0C0C0" },
  { name: "Wellness Champion", badge: "🥇", minPts: 1000, color: "#FFD700" },
  { name: "Wellness Legend",   badge: "💎", minPts: 2000, color: "#E5E4E2" },
];

// ── Domain colour helper ──────────────────────────────────────────────────────
function domainColor(d: string) {
  const m: Record<string, string> = {
    Mind: "#7F77DD", Body: "#277458", Nutrition: "#639922",
    Spirit: "#BA7517", Community: "#378ADD",
  };
  return m[d] ?? "#277458";
}

function domainEmoji(d: string) {
  const m: Record<string, string> = {
    Mind: "🧠", Body: "💪", Nutrition: "🥦", Spirit: "✨", Community: "🤝",
  };
  return m[d] ?? "🌿";
}

// ── Row helper ───────────────────────────────────────────────────────────────
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm py-2 border-b last:border-0">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="font-medium text-right text-navy">{value}</span>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// CLINICIAN FIRST-VISIT MODAL
// ══════════════════════════════════════════════════════════════════════════════
function PatientWellnessContextModal({
  open, snapshot, onClose, onStartSession,
}: {
  open: boolean;
  snapshot: any;
  onClose: () => void;
  onStartSession: () => void;
}) {
  if (!snapshot) return null;
  const { patient, levelInfo, top3ThisMonth, sinceStrip, daysSinceLastVisit } = snapshot;

  const appDaysAgo = patient.createdAt
    ? Math.floor((Date.now() - new Date(patient.createdAt).getTime()) / 86_400_000)
    : null;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-navy">Patient Wellness Context</DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            A 15-second overview before your session with {patient.name}.
          </p>
        </DialogHeader>
        <div className="space-y-4 pt-1">
          {/* App usage context */}
          <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 space-y-1">
            <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5" /> App Context
            </p>
            {appDaysAgo !== null && (
              <p className="text-sm text-blue-900">
                Using Kel for <strong>{appDaysAgo} day{appDaysAgo !== 1 ? "s" : ""}</strong>
                {snapshot.firstClinicalVisitDate && appDaysAgo > 0 && (
                  <span className="text-blue-700"> — was self-managing before first clinical visit</span>
                )}
              </p>
            )}
          </div>

          {/* Current level */}
          <div className="rounded-lg border px-4 py-3 flex items-center gap-3">
            <span className="text-3xl" aria-hidden="true">{levelInfo?.badge}</span>
            <div>
              <p className="font-semibold text-navy">{levelInfo?.name}</p>
              <p className="text-xs text-muted-foreground">{snapshot.lifetimePts ?? 0} lifetime wellness points</p>
            </div>
          </div>

          {/* Top 3 activities */}
          {top3ThisMonth?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Top Activities This Month
              </p>
              <div className="space-y-1.5">
                {top3ThisMonth.map((a: any) => (
                  <div key={a.activityType} className="flex items-center gap-2 text-sm">
                    <span className="text-base">{domainEmoji(a.domain)}</span>
                    <span className="font-medium text-navy">{a.activityType}</span>
                    <span className="text-muted-foreground ml-auto">{a.count}×</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Since last visit strip */}
          {sinceStrip?.length > 0 && daysSinceLastVisit !== null && (
            <div className="rounded-lg bg-teal-50 border border-teal-200 px-4 py-3">
              <p className="text-xs font-semibold text-teal-700 uppercase tracking-wide mb-1">
                Since Last Visit ({daysSinceLastVisit} days ago)
              </p>
              <p className="text-sm text-teal-900">
                This patient logged: <strong>{sinceStrip.join(", ")}</strong>
              </p>
            </div>
          )}

          <div className="pt-2 flex gap-3">
            <Button
              className="flex-1 bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90"
              onClick={onStartSession}
            >
              <ClipboardList className="h-4 w-4 mr-1.5" aria-hidden="true" /> Start Session
            </Button>
            <Button variant="outline" onClick={onClose}>View Profile</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 1 — SNAPSHOT
// ══════════════════════════════════════════════════════════════════════════════
function SnapshotTab({ snapshot, loading, patientId }: { snapshot: any; loading: boolean; patientId: string }) {
  if (loading) return (
    <div className="flex items-center gap-2 py-12 text-muted-foreground" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> Loading snapshot…
    </div>
  );
  if (!snapshot) return <p className="text-muted-foreground py-8">Snapshot unavailable.</p>;

  const {
    patient, firstClinicalVisitDate, lastCheckin, lastProviderName,
    levelInfo, activeRx, top3ThisMonth, sinceStrip, daysSinceLastVisit, flags,
  } = snapshot;

  const age = patient.age;

  return (
    <div className="space-y-4">
      {/* Flags */}
      {flags?.length > 0 && (
        <div className="space-y-2">
          {flags.map((f: any, i: number) => (
            <div key={i} className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">{f.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Before-this-visit strip */}
      {sinceStrip?.length > 0 && (
        <div className="rounded-lg bg-teal-50 border border-teal-300 px-4 py-3">
          <p className="text-xs font-semibold text-teal-700 uppercase tracking-wide mb-1">
            Since Last Visit {daysSinceLastVisit !== null ? `(${daysSinceLastVisit} days ago)` : ""}
          </p>
          <p className="text-sm text-teal-900">
            This patient logged: <strong>{sinceStrip.join(", ")}</strong>. Use this to open the session with something specific.
          </p>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Quick facts */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Patient Overview</CardTitle></CardHeader>
          <CardContent className="space-y-0.5">
            {age !== null && <Row label="Age" value={`${age} years old`} />}
            {patient.pronouns && <Row label="Pronouns" value={patient.pronouns} />}
            {patient.culturalIdentity && <Row label="Cultural identity" value={patient.culturalIdentity} />}
            {(patient.languages || []).length > 0 && (
              <Row label="Languages" value={patient.languages.join(", ")} />
            )}
            {patient.faithTradition && <Row label="Faith tradition" value={patient.faithTradition} />}
            <Row label="Patient since" value={fmtDate(patient.createdAt)} />
            {firstClinicalVisitDate && (
              <Row label="First clinical visit" value={fmtDate(firstClinicalVisitDate)} />
            )}
            <Row label="Last clinical visit" value={lastCheckin ? fmtDate(lastCheckin.visitDate) : "None yet"} />
            {lastProviderName && <Row label="Last seen by" value={lastProviderName} />}
          </CardContent>
        </Card>

        {/* Wellness level */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Wellness Engagement</CardTitle></CardHeader>
          <CardContent>
            {levelInfo ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <span className="text-5xl">{levelInfo.badge}</span>
                <p className="font-bold text-navy text-center">{levelInfo.name}</p>
                <p className="text-xs text-muted-foreground">{snapshot.lifetimePts ?? 0} lifetime points</p>
                {levelInfo.nextLevelPts !== null && (
                  <div className="w-full mt-1">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>{levelInfo.minPts} pts</span>
                      <span>{levelInfo.nextLevelPts} pts</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100">
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.round(((snapshot.lifetimePts - levelInfo.minPts) / (levelInfo.nextLevelPts - levelInfo.minPts)) * 100))}%`,
                          background: "hsl(var(--green))",
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">No wellness data yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Top 3 activities */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Top Activities This Month</CardTitle></CardHeader>
          <CardContent>
            {top3ThisMonth?.length > 0 ? (
              <div className="space-y-2">
                {top3ThisMonth.map((a: any, i: number) => (
                  <div key={a.activityType} className="flex items-center gap-2">
                    <span className="text-lg shrink-0">{domainEmoji(a.domain)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy truncate">{a.activityType}</p>
                      <p className="text-xs text-muted-foreground">{a.domain}</p>
                    </div>
                    <Badge variant="secondary">{a.count}×</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">No activities logged this month.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Wellness radar */}
        {lastCheckin && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Current Domain Scores</CardTitle></CardHeader>
            <CardContent>
              <WellnessRadar
                chartName="snapshot-radar"
                current={{
                  mind: lastCheckin.mindScore, body: lastCheckin.bodyScore,
                  nutrition: lastCheckin.nutritionScore, spirit: lastCheckin.spiritScore,
                  community: lastCheckin.communityScore,
                }}
              />
            </CardContent>
          </Card>
        )}

        {/* Active Rx */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Active Wellness Rx</CardTitle></CardHeader>
          <CardContent>
            {activeRx?.length > 0 ? (
              <div className="space-y-2">
                {activeRx.map((r: any) => (
                  <div key={r.id} className="flex items-center gap-2 rounded-md border p-2.5">
                    <Badge style={{ background: domainColor(r.domain), color: "white" }}>{r.domain}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy truncate">{r.serviceType}</p>
                      <p className="text-xs text-muted-foreground">Issued {fmtDate(r.issuedDate)}</p>
                    </div>
                    <Badge className="bg-teal-100 text-teal-700 border-0">active</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">No active Wellness Rx.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pre-Session Screening */}
      <ScreeningPanel patientId={patientId} />
    </div>
  );
}

// ── Pre-Session Screening Panel ───────────────────────────────────────────────
function ScreeningPanel({ patientId }: { patientId: string }) {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api(`/patients/${patientId}/intake`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [patientId]);

  useEffect(() => { load(); }, [load]);

  const markReviewed = async () => {
    setReviewing(true);
    try {
      await api(`/patients/${patientId}/intake/review`, { method: "PUT" });
      toast.success("Screening marked as reviewed.", { style: { background: "#277458", color: "#fff" } });
      load();
    } finally {
      setReviewing(false);
    }
  };

  const columbiaColors: Record<string, string> = {
    "No Ideation": "bg-green-100 text-green-700 border-green-200",
    "Passive Ideation": "bg-yellow-100 text-yellow-800 border-yellow-300",
    "Active Ideation without Plan": "bg-amber-100 text-amber-800 border-amber-300",
    "Active Ideation with Intent": "bg-red-100 text-red-700 border-red-300",
    "Recent Attempt": "bg-red-200 text-red-900 border-red-400",
  };
  const phq9Colors: Record<string, string> = {
    "Minimal": "bg-green-100 text-green-700 border-green-200",
    "Mild": "bg-blue-100 text-blue-700 border-blue-200",
    "Moderate": "bg-yellow-100 text-yellow-800 border-yellow-300",
    "Moderately Severe": "bg-amber-100 text-amber-800 border-amber-300",
    "Severe": "bg-red-100 text-red-700 border-red-300",
  };
  const gad7Colors: Record<string, string> = {
    "Minimal": "bg-green-100 text-green-700 border-green-200",
    "Mild": "bg-blue-100 text-blue-700 border-blue-200",
    "Moderate": "bg-amber-100 text-amber-800 border-amber-300",
    "Severe": "bg-red-100 text-red-700 border-red-300",
  };

  if (loading) return (
    <Card className="mt-4">
      <CardContent className="p-4 flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading screening data…
      </CardContent>
    </Card>
  );

  const s = data?.screening;
  const consent = data?.consent;

  if (!s) return (
    <Card className="mt-4">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-muted-foreground" /> Pre-Session Screening
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">Patient has not completed intake screening yet.</p>
        {consent && <p className="text-xs text-muted-foreground mt-1">Consent signed: {fmtDate(consent.signedAt)}</p>}
      </CardContent>
    </Card>
  );

  const isReviewed = !!s.reviewedByProviderId;

  return (
    <Card className={`mt-4 border-2 ${isReviewed ? "border-[#277458]/20" : "border-amber-300"}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <ShieldCheck className={`h-4 w-4 ${isReviewed ? "text-[#277458]" : "text-amber-600"}`} />
            Pre-Session Screening
          </CardTitle>
          {isReviewed
            ? <Badge className="text-[10px] bg-[#277458]/10 text-[#277458] border-0">Reviewed</Badge>
            : <Badge className="text-[10px] bg-amber-100 text-amber-800 border-amber-300">Review Required</Badge>
          }
        </div>
        <p className="text-xs text-muted-foreground">Completed {fmtDate(s.completedAt)}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2">
          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <div>
              <p className="text-xs font-semibold text-[#0A1628]">Columbia C-SSRS</p>
              <p className="text-xs text-muted-foreground">Suicide risk screener</p>
            </div>
            <Badge className={`text-[11px] border ${columbiaColors[s.columbiaRiskLevel] ?? "bg-muted text-muted-foreground"}`}>
              {s.columbiaRiskLevel ?? "—"}
            </Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <div>
              <p className="text-xs font-semibold text-[#0A1628]">PHQ-9 Depression</p>
              <p className="text-xs text-muted-foreground">Score: {s.phq9Score ?? "—"} / 27</p>
            </div>
            <Badge className={`text-[11px] border ${phq9Colors[s.phq9Severity] ?? "bg-muted text-muted-foreground"}`}>
              {s.phq9Severity ?? "—"}
            </Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <div>
              <p className="text-xs font-semibold text-[#0A1628]">GAD-7 Anxiety</p>
              <p className="text-xs text-muted-foreground">Score: {s.gad7Score ?? "—"} / 21</p>
            </div>
            <Badge className={`text-[11px] border ${gad7Colors[s.gad7Severity] ?? "bg-muted text-muted-foreground"}`}>
              {s.gad7Severity ?? "—"}
            </Badge>
          </div>
        </div>

        {!isReviewed && (
          <div className="rounded-lg border-2 border-amber-200 bg-amber-50 px-3 py-3 space-y-2">
            <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" /> Provider Review Required
            </p>
            <p className="text-xs text-amber-800">You must review the screening results before beginning this patient's session.</p>
            <Button
              size="sm"
              className="bg-[#277458] hover:bg-[#277458]/90 text-white text-xs gap-1.5"
              disabled={reviewing}
              onClick={markReviewed}
            >
              {reviewing ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
              Mark as Reviewed
            </Button>
          </div>
        )}

        {isReviewed && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-[#277458]" />
            Reviewed {s.reviewedAt ? fmtDate(s.reviewedAt) : ""}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 2 — WELLNESS JOURNEY
// ══════════════════════════════════════════════════════════════════════════════
function WellnessJourneyTab({ patientId, checkins }: { patientId: string; checkins: any[] }) {
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api(`/activities?patientId=${patientId}&limit=200`)
      .then((r: any) => setActivities(r))
      .finally(() => setLoading(false));
  }, [patientId]);

  // Build heatmap: last 84 days
  const heatmapData = (() => {
    const map: Record<string, number> = {};
    for (const a of activities) {
      const day = new Date(a.loggedAt).toISOString().slice(0, 10);
      map[day] = (map[day] ?? 0) + 1;
    }
    const cells: { date: string; count: number }[] = [];
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today); d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      cells.push({ date: key, count: map[key] ?? 0 });
    }
    return cells;
  })();

  const heatColor = (count: number) => {
    if (count === 0) return "#F3F4F6";
    if (count === 1) return "#99E6DE";
    if (count <= 3) return "#33CEC0";
    return "#277458";
  };

  // Domain trend chart from checkins
  const trendData = [...checkins]
    .reverse()
    .slice(-12)
    .map((c) => ({
      date: fmtDate(c.visitDate),
      Mind: c.mindScore,
      Body: c.bodyScore,
      Nutrition: c.nutritionScore,
      Spirit: c.spiritScore,
      Community: c.communityScore,
    }));

  // Group activities by month for medals
  const medalMonths: Record<string, Record<string, number>> = {};
  for (const a of activities) {
    const monthKey = new Date(a.loggedAt).toISOString().slice(0, 7);
    if (!medalMonths[monthKey]) medalMonths[monthKey] = {};
    medalMonths[monthKey][a.domain] = (medalMonths[monthKey][a.domain] ?? 0) + (a.pointsEarned ?? 0);
  }
  const earnedMedals: { domain: string; month: string }[] = [];
  for (const [month, domains] of Object.entries(medalMonths)) {
    for (const [domain, pts] of Object.entries(domains)) {
      if (pts >= 100) earnedMedals.push({ domain, month });
    }
  }

  if (loading) return (
    <div className="flex items-center gap-2 py-12 text-muted-foreground" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> Loading wellness journey…
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Activity heatmap */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="h-4 w-4 text-[hsl(var(--green))]" /> Activity Heatmap — Last 12 Weeks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(12, 1fr)", minWidth: 480 }}>
              {Array.from({ length: 12 }).map((_, weekIdx) => (
                <div key={weekIdx} className="flex flex-col gap-1">
                  {heatmapData.slice(weekIdx * 7, weekIdx * 7 + 7).map((cell) => (
                    <div
                      key={cell.date}
                      title={`${cell.date}: ${cell.count} activity${cell.count !== 1 ? "ies" : "y"}`}
                      className="h-5 w-5 rounded-sm cursor-default"
                      style={{ background: heatColor(cell.count) }}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
              <span>Less</span>
              {[0, 1, 2, 4].map((n) => (
                <div key={n} className="h-3.5 w-3.5 rounded-sm" style={{ background: heatColor(n) }} />
              ))}
              <span>More</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Domain trend lines */}
      {trendData.length > 1 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="h-4 w-4 text-[hsl(var(--green))]" /> Domain Scores Over Time
            </CardTitle>
            <CardDescription className="text-xs">From clinical wellness check-ins</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {DOMAINS.map((d) => (
                  <Line
                    key={d.key}
                    type="monotone"
                    dataKey={d.label}
                    stroke={d.hex}
                    strokeWidth={2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Medals earned */}
      {earnedMedals.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" /> Domain Medals Earned
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {earnedMedals.map((m, i) => (
                <div
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border"
                  style={{ borderColor: domainColor(m.domain), color: domainColor(m.domain), background: `${domainColor(m.domain)}15` }}
                >
                  🏅 {m.domain} — {new Date(m.month + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Activity timeline */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="h-4 w-4 text-[hsl(var(--green))]" /> Activity Log
          </CardTitle>
          <CardDescription className="text-xs">Private notes and private journal entries are not shown.</CardDescription>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No activities logged yet.</p>
          ) : (
            <div className="space-y-2" role="list">
              {activities.map((a) => (
                <div key={a.id} className="flex items-start gap-3 rounded-lg border p-3" role="listitem">
                  <span className="text-xl shrink-0 mt-0.5">{domainEmoji(a.domain)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-navy text-sm">{a.activityType}</span>
                      <Badge variant="secondary" className="text-xs" style={{ color: domainColor(a.domain) }}>
                        {a.domain}
                      </Badge>
                      {a.duration && <span className="text-xs text-muted-foreground">{a.duration}</span>}
                      {a.intensity && <span className="text-xs text-muted-foreground">· {a.intensity}</span>}
                    </div>
                    {a.mood && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Mood: {a.mood}/5{a.oneWord ? ` · "${a.oneWord}"` : ""}
                      </p>
                    )}
                    {a.notes && (
                      <p className="text-xs text-muted-foreground mt-0.5 italic truncate">"{a.notes}"</p>
                    )}
                  </div>
                  <time className="text-xs text-muted-foreground shrink-0 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />{fmtDate(a.loggedAt)}
                  </time>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 3 — CLINICAL RECORD
// ══════════════════════════════════════════════════════════════════════════════
function ClinicalRecordTab({ data, onReload, patientId }: { data: any; onReload: () => void; patientId: string }) {
  const p = data.patient;
  const [subTab, setSubTab] = useState<"cultural" | "careplan" | "rx" | "history">("cultural");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["cultural", "careplan", "rx", "history"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setSubTab(t)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              subTab === t
                ? "bg-[hsl(var(--navy))] text-white"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {{ cultural: "Cultural Lens", careplan: "Care Plan", rx: "Wellness Rx", history: "History" }[t]}
          </button>
        ))}
      </div>
      {subTab === "cultural" && <CulturalLensPanel patient={p} onSaved={onReload} />}
      {subTab === "careplan" && <CarePlanPanel patientId={patientId} plan={data.carePlan} onSaved={onReload} />}
      {subTab === "rx" && <RxPanel patientId={patientId} list={data.wellnessRx} onChanged={onReload} />}
      {subTab === "history" && <HistoryPanel checkins={data.checkins} planId={data.carePlan?.id} patientId={patientId} />}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 4 — APP USAGE CONTEXT
// ══════════════════════════════════════════════════════════════════════════════
function AppContextTab({ patientId }: { patientId: string }) {
  const [ctx, setCtx] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api(`/patients/${patientId}/app-context`)
      .then(setCtx)
      .finally(() => setLoading(false));
  }, [patientId]);

  if (loading) return (
    <div className="flex items-center gap-2 py-12 text-muted-foreground" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> Loading app context…
    </div>
  );
  if (!ctx) return <p className="text-muted-foreground py-8">No app context available.</p>;

  const DOMAINS_LIST = ["Mind", "Body", "Nutrition", "Spirit", "Community"];

  const statCards = [
    {
      icon: <Smartphone className="h-5 w-5" />,
      label: "App First Downloaded",
      value: fmtDate(ctx.appJoinDate),
      sub: ctx.wasIndependentUser ? "Before first clinical visit" : "After first clinical visit",
      color: ctx.wasIndependentUser ? "text-teal-700" : "text-gray-500",
    },
    {
      icon: <Zap className="h-5 w-5" />,
      label: "Active Days (Last 30)",
      value: `${ctx.daysActiveInPast30} days`,
      sub: "Days with at least one logged activity",
      color: "text-gray-500",
    },
    {
      icon: <Activity className="h-5 w-5" />,
      label: "Total Activities",
      value: String(ctx.totalActivities),
      sub: "Lifetime logged activities",
      color: "text-gray-500",
    },
    {
      icon: <Star className="h-5 w-5" />,
      label: "Favorite Domain",
      value: ctx.favoriteDomain ? `${domainEmoji(ctx.favoriteDomain)} ${ctx.favoriteDomain}` : "—",
      sub: ctx.favoriteDomain ? `${ctx.domainCounts?.[ctx.favoriteDomain] ?? 0} activities logged` : "",
      color: ctx.favoriteDomain ? `text-[${domainColor(ctx.favoriteDomain)}]` : "text-gray-500",
    },
    {
      icon: <AlertTriangle className="h-5 w-5" />,
      label: "Least Engaged Domain",
      value: ctx.leastEngagedDomain ? `${domainEmoji(ctx.leastEngagedDomain)} ${ctx.leastEngagedDomain}` : "—",
      sub: ctx.leastEngagedDomain && ctx.daysWithoutLeastEngaged > 0
        ? `${ctx.daysWithoutLeastEngaged} days since last ${ctx.leastEngagedDomain} activity`
        : "",
      color: ctx.daysWithoutLeastEngaged > 14 ? "text-amber-600" : "text-gray-500",
    },
    {
      icon: <FileText className="h-5 w-5" />,
      label: "Journal Entries",
      value: String(ctx.journalTotal),
      sub: `${ctx.journalShared} shared with care team`,
      color: "text-gray-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stats grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((s, i) => (
          <Card key={i}>
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-muted text-[hsl(var(--green))]">{s.icon}</div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="font-bold text-navy text-base mt-0.5">{s.value}</p>
                  {s.sub && <p className={`text-xs mt-0.5 ${s.color}`}>{s.sub}</p>}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Domain activity breakdown */}
      {ctx.domainCounts && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Activity Breakdown by Domain</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {DOMAINS_LIST.map((d) => {
                const count = ctx.domainCounts[d] ?? 0;
                const max = Math.max(...DOMAINS_LIST.map((x) => ctx.domainCounts[x] ?? 0), 1);
                return (
                  <div key={d} className="flex items-center gap-3">
                    <span className="text-sm w-24 shrink-0 text-navy font-medium">{domainEmoji(d)} {d}</span>
                    <div className="flex-1 h-2 rounded-full bg-gray-100">
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.round((count / max) * 100)}%`,
                          background: domainColor(d),
                        }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground w-8 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Auto-generated clinical context note */}
      <div
        className="rounded-xl border p-5 space-y-2"
        style={{ background: "#FAEEDA", borderColor: "#E8C98A" }}
      >
        <div className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-amber-700" />
          <p className="font-semibold text-amber-900 text-sm">Auto-Generated Clinical Context</p>
        </div>
        <p className="text-sm text-amber-900 leading-relaxed">{ctx.contextNote}</p>
        <p className="text-xs text-amber-700 italic">
          This note is generated from app data — not written by a clinician.
        </p>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 5 — GOALS & REWARDS
// ══════════════════════════════════════════════════════════════════════════════
function GoalsRewardsTab({ patientId }: { patientId: string }) {
  const [summary, setSummary] = useState<any>(null);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api(`/activities/summary?patientId=${patientId}`),
      api(`/achievements?patientId=${patientId}`),
    ]).then(([s, a]: any) => {
      setSummary(s);
      setAchievements(a);
    }).finally(() => setLoading(false));
  }, [patientId]);

  if (loading) return (
    <div className="flex items-center gap-2 py-12 text-muted-foreground" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> Loading goals & rewards…
    </div>
  );
  if (!summary) return <p className="text-muted-foreground py-8">No rewards data yet.</p>;

  const level = LEVELS.find((l) => summary.level?.name === l.name) ?? LEVELS[0];
  const nextLevel = LEVELS.find((l) => l.minPts === summary.level?.nextLevelPts) ?? null;

  return (
    <div className="space-y-4">
      {/* Level card */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center gap-4">
            <span className="text-5xl shrink-0">{level.badge}</span>
            <div className="flex-1">
              <h3 className="font-bold text-navy text-lg">{summary.level?.name}</h3>
              <p className="text-sm text-muted-foreground">{summary.lifetimePoints ?? 0} lifetime points</p>
              {nextLevel && (
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>{level.minPts} pts</span>
                    <span>{nextLevel.minPts} pts (next level)</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-gray-100">
                    <div
                      className="h-2.5 rounded-full"
                      style={{
                        width: `${Math.min(100, Math.round(((summary.lifetimePoints - level.minPts) / (nextLevel.minPts - level.minPts)) * 100))}%`,
                        background: "hsl(var(--green))",
                      }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {nextLevel.minPts - (summary.lifetimePoints ?? 0)} points to {nextLevel.name}
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monthly points by domain */}
      {summary.monthlyPoints && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">This Month's Points by Domain</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-3">
              {["Mind", "Body", "Nutrition", "Spirit", "Community"].map((d) => {
                const pts = summary.monthlyPoints[d] ?? 0;
                const hasMedal = pts >= 100;
                return (
                  <div key={d} className="text-center">
                    <div
                      className="h-12 w-12 rounded-full mx-auto flex items-center justify-center text-xl font-bold border-4 relative"
                      style={{
                        borderColor: domainColor(d),
                        color: domainColor(d),
                        background: `${domainColor(d)}10`,
                      }}
                    >
                      {hasMedal ? "🏅" : pts}
                    </div>
                    <p className="text-xs mt-1 text-muted-foreground">{d}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current month medals */}
      {summary.currentMonthMedals?.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Domain Medals Earned This Month</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {summary.currentMonthMedals.map((d: string) => (
                <div
                  key={d}
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold"
                  style={{ background: `${domainColor(d)}15`, color: domainColor(d), border: `1.5px solid ${domainColor(d)}` }}
                >
                  🏅 {d}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Streak */}
      {summary.streakDays > 0 && (
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🔥</span>
              <div>
                <p className="font-bold text-navy">{summary.streakDays}-day streak</p>
                <p className="text-xs text-muted-foreground">Consecutive days with at least one logged activity</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Achievements */}
      {achievements.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Achievements Unlocked</CardTitle></CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 gap-2">
              {achievements.filter((a: any) => a.earned).map((a: any) => (
                <div key={a.type} className="flex items-start gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3">
                  <span className="text-2xl shrink-0">{a.emoji}</span>
                  <div>
                    <p className="font-semibold text-sm text-navy">{a.name}</p>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                  </div>
                  <CheckCircle className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// CARE TEAM TAB
// ══════════════════════════════════════════════════════════════════════════════
const CARE_TEAM_DEMO = [
  { name: "Dr. Priya Sharma", type: "Psychiatrist",          access: "Clinical summary",          status: "accepted", since: "Jan 2025", badge: "Clinical" },
  { name: "Marcus Williams, LCSW", type: "Therapist",        access: "Care plan summary",         status: "accepted", since: "Feb 2025", badge: "Clinical" },
  { name: "Sofia Reyes, RDN",  type: "Registered Dietitian", access: "Wellness activities only",  status: "accepted", since: "Mar 2025", badge: "Wellness" },
  { name: "Carlos Mendez",     type: "Fitness Trainer",       access: "Goals only",                status: "pending",  since: "Apr 2025", badge: "Wellness" },
];

const ACCESS_COLORS: Record<string, string> = {
  "Clinical summary":         "bg-purple-100 text-purple-700",
  "Care plan summary":        "bg-blue-100 text-blue-700",
  "Wellness activities only": "bg-teal-100 text-teal-700",
  "Goals only":               "bg-green-100 text-green-700",
  "No health information":    "bg-gray-100 text-gray-600",
};

function CareTeamTab({ patientId: _patientId }: { patientId: string }) {
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [localMembers, setLocalMembers] = useState(CARE_TEAM_DEMO);

  const remove = (name: string) => {
    setRemovingId(name);
    setTimeout(() => {
      setLocalMembers((m) => m.filter((x) => x.name !== name));
      setRemovingId(null);
      toast.success("Provider removed from care team.");
    }, 600);
  };

  return (
    <div className="space-y-4">
      {/* Access control warning */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-900">Provider access is patient-controlled</p>
          <p className="text-xs text-amber-800 mt-0.5">
            Each provider below can only see the information the patient explicitly approved. Diagnosis, medications, and psychiatric notes are never shared with wellness partners. All access is audit logged.
          </p>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center"><CardContent className="pt-4 pb-3">
          <p className="text-2xl font-bold text-navy">{localMembers.filter((m) => m.status === "accepted").length}</p>
          <p className="text-xs text-muted-foreground">Active providers</p>
        </CardContent></Card>
        <Card className="text-center"><CardContent className="pt-4 pb-3">
          <p className="text-2xl font-bold text-amber-600">{localMembers.filter((m) => m.status === "pending").length}</p>
          <p className="text-xs text-muted-foreground">Pending</p>
        </CardContent></Card>
        <Card className="text-center"><CardContent className="pt-4 pb-3">
          <p className="text-2xl font-bold text-purple-600">{localMembers.filter((m) => m.badge === "Clinical").length}</p>
          <p className="text-xs text-muted-foreground">Clinical providers</p>
        </CardContent></Card>
      </div>

      {/* Team members */}
      <div className="space-y-3">
        {localMembers.map((m) => (
          <Card key={m.name} className={`transition-opacity ${removingId === m.name ? "opacity-40" : ""}`}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${m.badge === "Clinical" ? "bg-purple-100 text-purple-700" : "bg-teal-100 text-teal-700"}`}>
                    {m.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-navy">{m.name}</p>
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${m.badge === "Clinical" ? "border-purple-200 text-purple-700" : "border-teal-200 text-teal-700"}`}>
                        {m.badge}
                      </Badge>
                      {m.status === "pending" && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-200 text-amber-700">Pending</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{m.type} · Connected since {m.since}</p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <Eye className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Patient approved:</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${ACCESS_COLORS[m.access] ?? "bg-gray-100 text-gray-600"}`}>{m.access}</span>
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs text-muted-foreground hover:text-red-600 hover:border-red-300 shrink-0"
                  disabled={removingId === m.name}
                  onClick={() => remove(m.name)}
                >
                  Remove
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {localMembers.length === 0 && (
          <Card><CardContent className="py-10 text-center text-muted-foreground text-sm">No care team members yet.</CardContent></Card>
        )}
      </div>

      {/* Access level legend */}
      <Card className="bg-muted/20 border-muted/60">
        <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground uppercase tracking-wide">Patient-Controlled Access Levels</CardTitle></CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-2">
            {Object.entries(ACCESS_COLORS).map(([level, cls]) => (
              <div key={level} className="flex items-center gap-2">
                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${cls}`}>{level}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// EXISTING PANEL COMPONENTS (moved from old tabs to Clinical Record sub-tabs)
// ══════════════════════════════════════════════════════════════════════════════
function CulturalLensPanel({ patient, onSaved }: { patient: any; onSaved: () => void }) {
  const [form, setForm] = useState({
    culturalIdentity: patient.culturalIdentity ?? "",
    languages: (patient.languages ?? []).join(", "),
    faithTradition: patient.faithTradition ?? "",
    familyStructure: patient.familyStructure ?? "",
    immigrationHistory: patient.immigrationHistory ?? "",
    priorNegativeExperiences: patient.priorNegativeExperiences ?? "",
    culturalStrengths: patient.culturalStrengths ?? "",
    matchPreference: patient.matchPreference ?? "no_preference",
  });
  const [saving, setSaving] = useState(false);

  const doSave = async () => {
    setSaving(true);
    await api(`/patients/${patient.id}/cultural-lens`, {
      method: "PUT",
      body: JSON.stringify({
        ...form,
        languages: form.languages.split(",").map((s: string) => s.trim()).filter(Boolean),
      }),
    });
    setSaving(false);
    onSaved();
    toast.success("Patient profile updated.", { style: { background: "#277458", color: "#fff" } });
  };

  const { status: autoStatus } = useAutoSave(doSave, Object.values(form));
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Cultural Lens</CardTitle>
          <AutoSaveIndicator status={autoStatus} />
        </div>
        <CardDescription>A holistic, narrative view of how culture, faith, language, and family shape this patient's care.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div><Label htmlFor="cl-identity">Cultural identity</Label><Input id="cl-identity" value={form.culturalIdentity} onChange={(e) => set("culturalIdentity", e.target.value)} /></div>
          <div><Label htmlFor="cl-languages">Languages (comma separated)</Label><Input id="cl-languages" value={form.languages} onChange={(e) => set("languages", e.target.value)} /></div>
          <div><Label htmlFor="cl-faith">Faith / spiritual tradition</Label><Input id="cl-faith" value={form.faithTradition} onChange={(e) => set("faithTradition", e.target.value)} /></div>
          <div>
            <Label htmlFor="cl-family">Family structure</Label>
            <Select value={form.familyStructure} onValueChange={(v) => set("familyStructure", v)}>
              <SelectTrigger id="cl-family"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="individual">Individual</SelectItem>
                <SelectItem value="couple">Couple</SelectItem>
                <SelectItem value="multigenerational">Multigenerational</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div><Label htmlFor="cl-immigration">Immigration / generational history</Label><Textarea id="cl-immigration" rows={2} value={form.immigrationHistory} onChange={(e) => set("immigrationHistory", e.target.value)} /></div>
        <div><Label htmlFor="cl-strengths">Cultural strengths and supports</Label><Textarea id="cl-strengths" rows={2} value={form.culturalStrengths} onChange={(e) => set("culturalStrengths", e.target.value)} /></div>
        <div><Label htmlFor="cl-negative">Prior negative care experiences</Label><Textarea id="cl-negative" rows={2} value={form.priorNegativeExperiences} onChange={(e) => set("priorNegativeExperiences", e.target.value)} /></div>
        <div>
          <Label htmlFor="cl-match">Provider matching preference</Label>
          <Select value={form.matchPreference} onValueChange={(v) => set("matchPreference", v)}>
            <SelectTrigger id="cl-match"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="yes">Yes — prioritize match</SelectItem>
              <SelectItem value="no">No</SelectItem>
              <SelectItem value="no_preference">No preference</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={doSave} disabled={saving} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
          {saving ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" /> Saving…</> : <><Save className="h-4 w-4 mr-1.5" aria-hidden="true" /> Save</>}
        </Button>
      </CardContent>
    </Card>
  );
}

const DOMAIN_META: Record<string, { label: string; color: string; hex: string }> = {
  Mind:      { label: "Mind",      color: "hsl(var(--mind))",      hex: "#7F77DD" },
  Body:      { label: "Body",      color: "hsl(var(--body))",      hex: "#00B4A0" },
  Nutrition: { label: "Nutrition", color: "hsl(var(--nutrition))", hex: "#8CC23A" },
  Spirit:    { label: "Spirit",    color: "hsl(var(--spirit))",    hex: "#F59E0B" },
  Community: { label: "Community", color: "hsl(var(--community))", hex: "#3B82F6" },
};

const FREQ_OPTIONS = ["Daily", "3×/week", "Weekly", "Monthly", "As needed"];
const MEASURE_OPTIONS = ["Domain score", "Attendance", "Self-report", "Lab values", "Session notes", "Activity log"];

const PHASE_LABELS = [
  { label: "Days 1–30: Stabilize + Engage",         pct: 33 },
  { label: "Days 31–60: Build Routines + Referrals", pct: 33 },
  { label: "Days 61–90: Measure + Adjust",           pct: 34 },
];

function DomainPlanCard({
  domainPlan,
  isPriority,
  onSave,
}: {
  domainPlan: any;
  isPriority: boolean;
  onSave: (domain: string, data: any) => Promise<void>;
}) {
  const dm = DOMAIN_META[domainPlan.domain] ?? { label: domainPlan.domain, color: "#277458", hex: "#277458" };
  const [open, setOpen] = useState(isPriority);
  const [form, setForm] = useState({
    goal: domainPlan.goal ?? "",
    recommendedAction: domainPlan.recommendedAction ?? "",
    frequency: domainPlan.frequency ?? "Weekly",
    patientTask: domainPlan.patientTask ?? "",
    measurement: domainPlan.measurement ?? "Self-report",
    milestone30Day: domainPlan.milestone30Day ?? "",
    notes: domainPlan.notes ?? "",
    isPriority: domainPlan.isPriority ?? isPriority,
    priorityOverrideReason: domainPlan.priorityOverrideReason ?? "",
  });
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    await onSave(domainPlan.domain, form);
    setSaving(false);
  };

  return (
    <Card className={`transition-all ${isPriority ? "border-yellow-400 shadow-md" : ""}`}>
      <CardHeader className="pb-3">
        <button
          type="button"
          className="flex items-center justify-between w-full text-left"
          onClick={() => setOpen((o) => !o)}
        >
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: dm.hex }} />
            <span className="font-bold text-navy text-base">{dm.label}</span>
            {isPriority && (
              <Badge className="text-[10px] bg-yellow-400 text-yellow-900 flex items-center gap-1">
                <Star className="h-2.5 w-2.5" /> Priority Focus
              </Badge>
            )}
            {form.goal && !open && (
              <span className="text-xs text-muted-foreground truncate max-w-[200px] hidden sm:inline">{form.goal}</span>
            )}
          </div>
          {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </button>
      </CardHeader>

      {open && (
        <CardContent className="space-y-4">
          {isPriority && (
            <div className="rounded-lg bg-yellow-50 border border-yellow-200 px-3 py-2 text-xs text-yellow-800 flex items-center gap-2">
              <Flag className="h-3.5 w-3.5 shrink-0" />
              This domain is identified as a priority focus area based on the patient's latest scores.
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">1. Goal</Label>
              <Textarea rows={2} placeholder="What we are working toward in this domain…" value={form.goal}
                onChange={(e) => set("goal", e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">2. Recommended Action</Label>
              <Textarea rows={2} placeholder="Specific clinical or wellness action…" value={form.recommendedAction}
                onChange={(e) => set("recommendedAction", e.target.value)} className="mt-1" />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">3. Frequency</Label>
              <Select value={form.frequency} onValueChange={(v) => set("frequency", v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FREQ_OPTIONS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">5. Measurement</Label>
              <Select value={form.measurement} onValueChange={(v) => set("measurement", v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MEASURE_OPTIONS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">6. 30-Day Milestone</Label>
              <Input placeholder="Measurable target at 30 days…" value={form.milestone30Day}
                onChange={(e) => set("milestone30Day", e.target.value)} className="mt-1" />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">4. Patient Task</Label>
              <Textarea rows={2} placeholder="What the patient does on their own…" value={form.patientTask}
                onChange={(e) => set("patientTask", e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">8. Notes</Label>
              <Textarea rows={2} placeholder="Clinical context, cultural considerations…" value={form.notes}
                onChange={(e) => set("notes", e.target.value)} className="mt-1" />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5" />
              Field 7 (Assigned Provider) set in the Care Team tab.
            </div>
            <Button size="sm" onClick={handleSave} disabled={saving}
              className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90">
              {saving ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</> : <><Save className="h-3.5 w-3.5 mr-1.5" /> Save {dm.label}</>}
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

function CarePlanPanel({ patientId, plan: _plan, onSaved }: { patientId: string; plan: any; onSaved: () => void }) {
  const [loading, setLoading] = useState(true);
  const [domainData, setDomainData] = useState<{ plans: any[]; priorityDomains: string[]; latestScores: Record<string, number> } | null>(null);
  const [generatingAiPlan, setGeneratingAiPlan] = useState(false);
  const [aiCarePlanDraft, setAiCarePlanDraft] = useState<Record<string, any> | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api(`/patients/${patientId}/domain-plans`)
      .then((d: any) => setDomainData(d))
      .catch(() => setDomainData(null))
      .finally(() => setLoading(false));
  }, [patientId]);

  useEffect(() => { load(); }, [load]);

  const handleSaveDomain = async (domain: string, data: any) => {
    await api(`/patients/${patientId}/domain-plans/${domain}`, { method: "PUT", body: JSON.stringify(data) });
    toast.success(`${domain} plan saved.`, { style: { background: "#277458", color: "#fff" } });
    onSaved();
  };

  const generateAiCarePlan = async () => {
    if (generatingAiPlan) return;
    setGeneratingAiPlan(true);
    try {
      const result = await api("/ai/care-plan", {
        method: "POST",
        body: JSON.stringify({ patientId }),
      });
      setAiCarePlanDraft(result.domains ?? result);
    } catch (err: any) {
      toast.error(err?.message ?? "AI care plan unavailable — please try again.");
    } finally {
      setGeneratingAiPlan(false);
    }
  };

  const applyAiCarePlan = async () => {
    if (!aiCarePlanDraft) return;
    for (const [domain, data] of Object.entries(aiCarePlanDraft)) {
      try {
        await api(`/patients/${patientId}/domain-plans/${domain}`, { method: "PUT", body: JSON.stringify(data) });
      } catch {}
    }
    toast.success("AI care plan applied — please review each domain.", { style: { background: "#277458", color: "#fff" } });
    setAiCarePlanDraft(null);
    load();
    onSaved();
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-8">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading domain plans…
      </div>
    );
  }

  const { plans = [], priorityDomains = [] } = domainData ?? {};

  return (
    <div className="space-y-5">
      {/* AI Generate Button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Holistic domain care plans — 5 areas of wellness</p>
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 text-[#277458] border-[#277458]/30 hover:bg-[#277458]/5"
          onClick={generateAiCarePlan}
          disabled={generatingAiPlan}
        >
          {generatingAiPlan ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {generatingAiPlan ? "Kel AI is thinking…" : "Generate with Kel AI"}
        </Button>
      </div>

      {/* AI Draft Panel */}
      {aiCarePlanDraft && (
        <div className="rounded-xl border border-[#277458]/25 bg-[#277458]/5 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#277458] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" /> AI-Drafted Care Plan
            </p>
            <p className="text-[10px] text-muted-foreground">Generated by Kel AI — review before applying</p>
          </div>
          <div className="grid gap-3">
            {Object.entries(aiCarePlanDraft).map(([domain, fields]: [string, any]) => (
              <div key={domain} className="rounded-lg bg-white border px-3 py-2.5 space-y-1">
                <p className="text-xs font-bold text-[#0A1628] capitalize">{domain}</p>
                {fields.goal && <p className="text-xs text-muted-foreground"><span className="font-medium">Goal:</span> {fields.goal}</p>}
                {fields.intervention && <p className="text-xs text-muted-foreground"><span className="font-medium">Intervention:</span> {fields.intervention}</p>}
                {fields.outcome && <p className="text-xs text-muted-foreground"><span className="font-medium">Outcome:</span> {fields.outcome}</p>}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" className="bg-[#277458] hover:bg-[#277458]/90 text-white text-xs" onClick={applyAiCarePlan}>
              Apply to all domains
            </Button>
            <Button size="sm" variant="ghost" className="text-xs" onClick={() => setAiCarePlanDraft(null)}>
              Dismiss
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground">Draft — Provider Review Required</p>
        </div>
      )}

      {/* Banner */}
      {priorityDomains.length > 0 && (
        <div className="rounded-xl border border-yellow-300 bg-yellow-50 px-4 py-3 flex items-center gap-3">
          <Star className="h-4 w-4 text-yellow-600 shrink-0" />
          <p className="text-sm text-yellow-800">
            Based on this patient's scores, <strong>{priorityDomains.join(" and ")}</strong> {priorityDomains.length > 1 ? "are" : "is"} the priority focus area{priorityDomains.length > 1 ? "s" : ""}.
          </p>
        </div>
      )}

      {/* 90-Day Timeline */}
      <Card>
        <CardContent className="p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> 90-Day Care Timeline
          </p>
          <div className="flex rounded-lg overflow-hidden border">
            {PHASE_LABELS.map((phase, i) => (
              <div
                key={i}
                className="flex-1 px-3 py-2 text-center text-xs font-medium border-r last:border-r-0"
                style={{
                  background: i === 0 ? "#277458" : i === 1 ? "#1f5c44" : "#173D31",
                  color: "white",
                  width: `${phase.pct}%`,
                }}
              >
                <div className="font-bold">{i === 0 ? "Phase 1" : i === 1 ? "Phase 2" : "Phase 3"}</div>
                <div className="opacity-80 mt-0.5 hidden sm:block">{phase.label}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2 text-xs text-muted-foreground text-center">
            <div>Provider: Assess & Engage<br /><span className="text-navy font-medium">Patient: Learn tools</span></div>
            <div>Provider: Referrals & Rx<br /><span className="text-navy font-medium">Patient: Build routines</span></div>
            <div>Provider: Review & Adjust<br /><span className="text-navy font-medium">Patient: Reflect & sustain</span></div>
          </div>
        </CardContent>
      </Card>

      {/* Domain Plan Cards */}
      {plans.map((p: any) => (
        <DomainPlanCard
          key={p.domain}
          domainPlan={p}
          isPriority={priorityDomains.includes(p.domain)}
          onSave={handleSaveDomain}
        />
      ))}

      {plans.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-8">No domain plans found. Start a session to initialize.</p>
      )}
    </div>
  );
}

function RxPanel({ patientId, list, onChanged }: { patientId: string; list: any[]; onChanged: () => void }) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const pendingRx = list.find((r) => r.id === confirmId);

  const setStatus = async (id: string, status: string) => {
    setLoadingId(id);
    await api(`/wellness-rx/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
    setLoadingId(null);
    onChanged();
    toast.success("Wellness Rx status updated.", { style: { background: "#277458", color: "#fff" } });
  };

  const downloadPdf = async (id: string) => {
    const tok = tokenStorage.get();
    const res = await fetch(apiUrl(`/wellness-rx/${id}/pdf`), { headers: { authorization: `Bearer ${tok}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `wellness-rx-${id.slice(0, 8)}.pdf`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Card>
        <CardHeader><CardTitle>Wellness Rx</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {list.length === 0 && <p className="text-sm text-muted-foreground">No Wellness Rx issued yet.</p>}
          {list.map((r) => (
            <div key={r.id} className="rounded-lg border p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge style={{ backgroundColor: domainColor(r.domain), color: "white" }}>{r.domain}</Badge>
                    <span className="font-semibold text-navy">{r.serviceType}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">{r.rationale}</p>
                  {r.instructions && <p className="text-sm mt-1"><span className="text-muted-foreground">Instructions:</span> {r.instructions}</p>}
                </div>
                <Badge variant={r.status === "active" ? "default" : "secondary"} className={r.status === "active" ? "bg-[hsl(var(--green))]" : ""}>
                  {r.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-xs text-muted-foreground">Issued {fmtDate(r.issuedDate)} · valid {r.validDays} days</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => downloadPdf(r.id)}>
                    <Download className="h-3.5 w-3.5 mr-1" /> PDF
                  </Button>
                  {r.status === "active" && (
                    <Button size="sm" variant="outline" onClick={() => setConfirmId(r.id)} disabled={loadingId === r.id}>
                      {loadingId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Mark complete"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <AlertDialog open={!!confirmId} onOpenChange={(o) => { if (!o) setConfirmId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark Rx as completed — are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingRx && <>Marking <strong>{pendingRx.serviceType}</strong> ({pendingRx.domain}) as completed cannot be undone.</>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={() => { const id = confirmId!; setConfirmId(null); setStatus(id, "completed"); }}
            >
              Yes, mark as completed
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function HistoryPanel({ checkins, planId, patientId }: { checkins: any[]; planId?: string; patientId: string }) {
  const [history, setHistory] = useState<any[]>([]);
  useEffect(() => {
    if (!planId) return;
    api(`/patients/${patientId}/care-plan/history`).then(setHistory);
  }, [planId, patientId]);

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-4 w-4 text-[hsl(var(--green))]" /> Wellness check-ins</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {checkins.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
          {checkins.map((c) => (
            <div key={c.id} className="rounded-md border p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-navy"><time dateTime={c.visitDate}>{fmtDate(c.visitDate)}</time></span>
                <span className="text-xs text-muted-foreground">{fmtRelative(c.visitDate)}</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 mt-2">
                {DOMAINS.map((d) => {
                  const v = (c as any)[`${d.key}Score`];
                  return (
                    <div key={d.key} className="text-center">
                      <div className="text-[10px] uppercase text-muted-foreground">{d.label}</div>
                      <div className="text-base font-bold tabular-nums" style={{ color: d.hex }}>{v}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><History className="h-4 w-4 text-[hsl(var(--green))]" /> Care Plan revisions</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {history.length === 0 && <p className="text-sm text-muted-foreground">No revisions yet.</p>}
          {history.map((h) => (
            <div key={h.id} className="rounded-md border p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium text-navy">{h.changedByName ?? "Unknown"}</span>
                <span className="text-xs text-muted-foreground"><time dateTime={h.changedAt}>{fmtRelative(h.changedAt)}</time></span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════════════════
function ProviderMatchDialog({ patientId, open, onClose }: { patientId: string; open: boolean; onClose: () => void }) {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setResult(null);
    setError(null);
    api("/ai/provider-match", {
      method: "POST",
      body: JSON.stringify({ patientId }),
    })
      .then((d) => setResult(d))
      .catch((err: any) => setError(err?.message ?? "Provider match unavailable."))
      .finally(() => setLoading(false));
  }, [patientId, open]);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#0A1628]">
            <Sparkles className="h-5 w-5 text-[#277458]" /> Provider Match
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">AI-ranked specialist and wellness provider recommendations</p>
            <span className="text-[10px] bg-[#277458]/10 text-[#277458] px-2 py-0.5 rounded-full font-medium">Powered by Kel AI</span>
          </div>
          {loading && (
            <div className="flex items-center gap-2 text-muted-foreground py-6 justify-center">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Kel AI is analyzing this patient's profile…</span>
            </div>
          )}
          {error && <p className="text-sm text-red-600 py-4 text-center">{error}</p>}
          {result && (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
              {result.rationale && (
                <div className="rounded-lg bg-[#277458]/5 border border-[#277458]/20 px-3 py-2.5 text-sm text-[#0A1628] leading-relaxed">
                  {result.rationale}
                </div>
              )}
              {(result.matches ?? result.providers ?? []).map((m: any, i: number) => (
                <div key={i} className="rounded-lg border bg-white px-4 py-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-[#0A1628]">{m.name ?? m.providerName}</p>
                      {(m.specialty ?? m.specialties) && (
                        <p className="text-xs text-muted-foreground">{Array.isArray(m.specialties) ? m.specialties.join(", ") : (m.specialty ?? m.specialties)}</p>
                      )}
                    </div>
                    {(m.matchScore ?? m.score) !== undefined && (
                      <div className="shrink-0 text-right">
                        <div className="text-lg font-bold text-[#277458]">{m.matchScore ?? m.score}%</div>
                        <div className="text-[10px] text-muted-foreground">match</div>
                      </div>
                    )}
                  </div>
                  {m.rationale && <p className="text-xs text-muted-foreground leading-relaxed">{m.rationale}</p>}
                  {m.reason && <p className="text-xs text-muted-foreground leading-relaxed">{m.reason}</p>}
                  {(m.availability ?? m.nextAvailable) && (
                    <p className="text-xs text-[#277458] font-medium">Next available: {m.availability ?? m.nextAvailable}</p>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="text-[10px] text-muted-foreground pt-1">Generated by Kel AI — verify availability before referral</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function PatientDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [data, setData] = useState<any | null>(null);
  const [snapshot, setSnapshot] = useState<any | null>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(true);
  const [showContextModal, setShowContextModal] = useState(false);
  const [showProviderMatch, setShowProviderMatch] = useState(false);

  const reload = useCallback(() => api(`/patients/${id}`).then(setData), [id]);

  useEffect(() => {
    reload();
    api(`/patients/${id}/snapshot`)
      .then((s) => {
        setSnapshot(s);
        const key = `kel-provider-profile-${id}-seen`;
        if (!localStorage.getItem(key)) {
          setShowContextModal(true);
        }
      })
      .catch(() => {})
      .finally(() => setSnapshotLoading(false));
  }, [id]);

  const handleContextModalClose = () => {
    localStorage.setItem(`kel-provider-profile-${id}-seen`, "1");
    setShowContextModal(false);
  };

  const handleStartSession = () => {
    localStorage.setItem(`kel-provider-profile-${id}-seen`, "1");
    setShowContextModal(false);
    if (data) navigate(`/session/${data.patient.id}`);
  };

  if (!data) return (
    <div className="p-8 flex items-center gap-2 text-muted-foreground" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> Loading…
    </div>
  );

  const p = data.patient;
  const initials = p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2);

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {showProviderMatch && id && (
        <ProviderMatchDialog patientId={id} open={showProviderMatch} onClose={() => setShowProviderMatch(false)} />
      )}

      <PatientWellnessContextModal
        open={showContextModal}
        snapshot={snapshot}
        onClose={handleContextModalClose}
        onStartSession={handleStartSession}
      />

      <Link href="/patients" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--green))] rounded">
        <ArrowLeft className="h-4 w-4" /> Back to patients
      </Link>

      {/* Patient header */}
      <div className="flex flex-wrap gap-4 items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-full bg-teal-50 text-[hsl(var(--green))] flex items-center justify-center font-bold text-lg shrink-0" aria-hidden="true">
            {initials}
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-navy">{p.name}</h1>
            <div className="text-sm text-muted-foreground mt-0.5">
              {p.pronouns && <span>{p.pronouns} · </span>}
              {p.dateOfBirth && <span>DOB {fmtDate(p.dateOfBirth)} · </span>}
              {p.culturalIdentity ?? "Cultural Lens not started"}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">{p.email}</div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" className="text-[#277458] border-[#277458]/30 hover:bg-[#277458]/5 gap-1.5" onClick={() => setShowProviderMatch(true)}>
            <Sparkles className="h-3.5 w-3.5" /> Provider Match
          </Button>
          <Button variant="outline" onClick={() => navigate(`/session/${p.id}`)}>
            <ClipboardList className="h-4 w-4 mr-1.5" /> Start session
          </Button>
          <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90" onClick={() => navigate(`/rx/${p.id}`)}>
            <Plus className="h-4 w-4 mr-1.5" /> Issue Wellness Rx
          </Button>
        </div>
      </div>

      {/* Provider access warning banner */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
        <p className="text-xs text-amber-800 font-medium">
          Only access patient information necessary for your role and authorized by the patient. All data access is audit logged.
        </p>
      </div>

      {/* 7 main tabs */}
      <Tabs defaultValue="snapshot" className="space-y-4">
        <TabsList className="grid grid-cols-9 w-full max-w-5xl">
          <TabsTrigger value="snapshot">Snapshot</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="journey">Journey</TabsTrigger>
          <TabsTrigger value="clinical">Clinical</TabsTrigger>
          <TabsTrigger value="appcontext">App</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="careteam">Care Team</TabsTrigger>
          <TabsTrigger value="uploads">Uploads</TabsTrigger>
          <TabsTrigger value="assessments">Assessments</TabsTrigger>
        </TabsList>

        <TabsContent value="snapshot">
          <SnapshotTab snapshot={snapshot} loading={snapshotLoading} patientId={p.id} />
        </TabsContent>

        <TabsContent value="history">
          <PatientHistoryTab patientId={p.id} />
        </TabsContent>

        <TabsContent value="journey">
          <WellnessJourneyTab patientId={p.id} checkins={data.checkins ?? []} />
        </TabsContent>

        <TabsContent value="clinical">
          <ClinicalRecordTab data={data} onReload={reload} patientId={p.id} />
        </TabsContent>

        <TabsContent value="appcontext">
          <AppContextTab patientId={p.id} />
        </TabsContent>

        <TabsContent value="goals">
          <GoalsRewardsTab patientId={p.id} />
        </TabsContent>

        <TabsContent value="careteam">
          <CareTeamTab patientId={p.id} />
        </TabsContent>

        <TabsContent value="uploads">
          <ExternalNotesTab patientId={p.id} />
        </TabsContent>

        <TabsContent value="assessments">
          <QuestionnairesTab patientId={p.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
