import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtDate, fmtRelative, flagLabel } from "@/lib/domain";
import { AlertCircle, ArrowRight, Calendar, Users } from "lucide-react";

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
