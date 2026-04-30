import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtDate, fmtRelative, flagLabel } from "@/lib/domain";
import { AlertCircle, ArrowRight, Calendar, Users, Bell, Trophy, PartyPopper, CheckCircle2, Sparkles, TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "@/components/ui/sonner";

const NOTIF_ICON: Record<string, string> = {
  achievement: "🏅",
  medal: "🌟",
  level_up: "⬆️",
};

function MilestoneCard() {
  const [notifs, setNotifs] = useState<any[] | null>(null);
  const [celebrating, setCelebrating] = useState<string | null>(null);

  const load = () =>
    api("/provider-notifications")
      .then((rows: any[]) => setNotifs(rows))
      .catch(() => setNotifs([]));

  useEffect(() => { load(); }, []);

  const celebrate = async (id: string) => {
    setCelebrating(id);
    try {
      await api(`/provider-notifications/${id}/celebrate`, { method: "POST" });
      toast.success("Celebration message sent!", { style: { background: "#277458", color: "#fff" } });
      await api(`/provider-notifications/${id}/read`, { method: "PUT" });
      load();
    } catch (e: any) {
      toast.error(e.message || "Could not send message.");
    } finally {
      setCelebrating(null);
    }
  };

  const markAllRead = async () => {
    await api("/provider-notifications/read-all", { method: "PUT" });
    load();
  };

  if (!notifs || notifs.length === 0) return null;

  const unread = notifs.filter((n) => !n.isRead);

  return (
    <Card className="border-[hsl(var(--green))]/30 bg-gradient-to-br from-teal/5 to-transparent">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-5 w-5 text-[hsl(var(--green))]" />
            Patient Milestones
            {unread.length > 0 && (
              <Badge className="bg-[hsl(var(--green))] text-white text-xs">{unread.length} new</Badge>
            )}
          </CardTitle>
          {unread.length > 0 && (
            <button onClick={markAllRead} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2">
              Mark all read
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {notifs.slice(0, 6).map((n) => (
          <div
            key={n.id}
            className={`flex items-start gap-3 rounded-lg p-3 transition-colors ${n.isRead ? "bg-muted/30" : "bg-white border border-[hsl(var(--green))]/20 shadow-sm"}`}
          >
            <span className="text-lg shrink-0 mt-0.5">{NOTIF_ICON[n.type] ?? "🎉"}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-navy font-medium leading-snug">{n.message}</p>
              <p className="text-xs text-muted-foreground mt-1">{fmtRelative(n.createdAt)}</p>
              <div className="flex gap-2 mt-2">
                <Link href={`/patients/${n.patientId}`}>
                  <Button variant="outline" size="sm" className="h-7 text-xs">View profile <ArrowRight className="h-3 w-3 ml-1" /></Button>
                </Link>
                {n.celebrated ? (
                  <span className="flex items-center gap-1 text-xs text-[hsl(var(--green))] font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Celebrated
                  </span>
                ) : (
                  <Button
                    size="sm"
                    className="h-7 text-xs bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
                    disabled={celebrating === n.id}
                    onClick={() => celebrate(n.id)}
                  >
                    <PartyPopper className="h-3.5 w-3.5 mr-1" />
                    {celebrating === n.id ? "Sending…" : "Celebrate with Patient"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
        {notifs.length > 6 && (
          <p className="text-xs text-center text-muted-foreground">+ {notifs.length - 6} older notifications</p>
        )}
      </CardContent>
    </Card>
  );
}

export default function ProviderDashboard() {
  const [d, setD] = useState<any | null>(null);
  useEffect(() => { api("/dashboard/provider").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-navy">Today</h1>
          <p className="text-muted-foreground mt-1">Your panel and what needs attention.</p>
        </div>
        <Link href="/patients">
          <Button variant="outline">All patients <ArrowRight className="h-4 w-4 ml-1" /></Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={Users} label="Patients on panel" value={d.totalPatients} accent="bg-teal/10 text-teal" />
        <StatCard icon={AlertCircle} label="Action required" value={d.actionRequiredCount} accent="bg-coral/10 text-coral" />
        <StatCard icon={Calendar} label="Upcoming visits" value={d.upcoming.length} accent="bg-navy/10 text-navy" />
      </div>

      <MilestoneCard />

      <RevenueOptimizerCard />

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertCircle className="h-5 w-5 text-coral" /> Action required</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {d.actionRequired.length === 0 && <p className="text-sm text-muted-foreground">All caught up.</p>}
            {d.actionRequired.map((p: any) => (
              <Link key={p.id} href={`/patients/${p.id}`} className="block">
                <div className="flex items-center justify-between p-3 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <div>
                    <div className="font-medium text-navy">{p.name}</div>
                    <div className="text-xs text-muted-foreground">
                      Last check-in: {p.latestCheckin ? fmtRelative(p.latestCheckin.visitDate) : "never"}
                    </div>
                  </div>
                  <div className="flex gap-1.5 flex-wrap justify-end">
                    {p.flags.map((f: string) => (
                      <Badge key={f} variant="secondary" className="bg-coral/10 text-coral hover:bg-coral/15">{flagLabel(f)}</Badge>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5 text-teal" /> Upcoming</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {d.upcoming.length === 0 && <p className="text-sm text-muted-foreground">Nothing on the schedule.</p>}
            {d.upcoming.map((u: any) => (
              <Link key={u.id} href={`/patients/${u.patientId}`} className="block">
                <div className="flex items-center justify-between p-3 rounded-md bg-muted/50 hover:bg-muted">
                  <div>
                    <div className="font-medium text-navy">{u.patientName}</div>
                    <div className="text-xs text-muted-foreground">{u.reason ?? "Visit"}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-teal">{fmtDate(u.scheduledFor)}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(u.scheduledFor).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function RevenueOptimizerCard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [expanded, setExpanded] = useState(false);

  const run = async () => {
    if (loading || !user) return;
    setLoading(true);
    try {
      const data = await api("/ai/revenue-optimizer", {
        method: "POST",
        body: JSON.stringify({ providerId: user.id }),
      });
      setResult(data);
      setExpanded(true);
    } catch (err: any) {
      toast.error(err?.message ?? "Revenue optimizer unavailable — try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-5 w-5 text-[#277458]" /> Revenue Optimizer
          </CardTitle>
          <Badge variant="secondary" className="text-[10px] bg-[#277458]/10 text-[#277458]">Powered by Kel AI</Badge>
        </div>
        <p className="text-xs text-muted-foreground">AI-powered recommendations to grow your practice revenue</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {!result ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Get personalized strategies based on your current billing patterns, patient panel, and available wellness packages.</p>
            <Button
              size="sm"
              className="bg-[#277458] hover:bg-[#277458]/90 gap-1.5"
              onClick={run}
              disabled={loading}
            >
              {loading ? <><Sparkles className="h-3.5 w-3.5 animate-spin" /> Analyzing…</> : <><Sparkles className="h-3.5 w-3.5" /> Run Analysis</>}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {result.summary && (
              <div className="rounded-lg bg-[#277458]/5 border border-[#277458]/20 px-3 py-2.5">
                <p className="text-sm text-[#0A1628] leading-relaxed">{result.summary}</p>
              </div>
            )}
            <button
              className="flex items-center gap-1 text-xs text-[#277458] font-medium"
              onClick={() => setExpanded((e) => !e)}
            >
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {expanded ? "Hide" : "Show"} recommendations
            </button>
            {expanded && result.recommendations && (
              <div className="space-y-2">
                {result.recommendations.map((rec: any, i: number) => (
                  <div key={i} className="rounded-lg border bg-white px-3 py-2.5 space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#0A1628]">{rec.title ?? rec.recommendation}</p>
                      {rec.impact && (
                        <Badge variant="secondary" className="text-[10px] shrink-0 bg-emerald-50 text-emerald-700">{rec.impact}</Badge>
                      )}
                    </div>
                    {rec.detail && <p className="text-xs text-muted-foreground">{rec.detail}</p>}
                    {rec.action && <p className="text-xs font-medium text-[#277458]">→ {rec.action}</p>}
                  </div>
                ))}
              </div>
            )}
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1.5 text-[#277458] border-[#277458]/30"
              onClick={() => { setResult(null); setExpanded(false); }}
            >
              <Sparkles className="h-3 w-3" /> Run again
            </Button>
            <p className="text-[10px] text-muted-foreground">Generated by Kel AI — reviewed by {user?.name ?? "Provider"}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StatCard({ icon: Icon, label, value, accent }: { icon: any; label: string; value: number; accent: string }) {
  return (
    <Card>
      <CardContent className="p-5 flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
          <div className="text-3xl font-bold text-navy mt-1 tabular-nums">{value}</div>
        </div>
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
