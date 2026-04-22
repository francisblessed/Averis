import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DOMAINS } from "@/lib/domain";
import { Users, UserCog, TrendingUp, ClipboardCheck, FileText, RefreshCw } from "lucide-react";

type AdminData = {
  totalPatients: number;
  providers: { id: string; name: string; credentials: string; patientCount: number }[];
  avgDomain: { mind: number; body: number; nutrition: number; spirit: number; community: number };
  rxIssuanceRate: number;
  carePlanUpdateRate: number;
  followUpRate: number;
  newPatientsThisMonth: number;
  sessionsThisMonth: number;
  revenueThisMonth: number;
};

const Stat = ({ label, value, sub, icon: Icon, accent }: { label: string; value: string | number; sub?: string; icon: any; accent?: string }) => (
  <Card>
    <CardContent className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{label}</div>
          <div className="text-3xl font-bold text-navy mt-1.5 tabular-nums">{value}</div>
          {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
        </div>
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${accent ?? "bg-teal/10 text-teal"}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </CardContent>
  </Card>
);

export default function AdminDashboard() {
  const [d, setD] = useState<AdminData | null>(null);
  useEffect(() => {
    api<AdminData>("/dashboard/admin").then(setD);
  }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;
  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Practice Dashboard</h1>
        <p className="text-muted-foreground mt-1">Operational view of Kel Health & Wellness.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Patients" value={d.totalPatients} sub={`+${d.newPatientsThisMonth} this month`} icon={Users} accent="bg-teal/10 text-teal" />
        <Stat label="Providers" value={d.providers.length} icon={UserCog} accent="bg-navy/10 text-navy" />
        <Stat label="Sessions / 30d" value={d.sessionsThisMonth} sub={`Est. revenue $${d.revenueThisMonth.toLocaleString()}`} icon={TrendingUp} accent="bg-coral/10 text-coral" />
        <Stat label="Rx issuance rate" value={`${d.rxIssuanceRate}%`} sub="Sessions ending with Rx" icon={FileText} accent="bg-spirit/10 text-spirit" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Practice-wide wellness averages</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {DOMAINS.map((dom) => {
              const v = (d.avgDomain as any)[dom.key] as number;
              return (
                <div key={dom.key}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium" style={{ color: dom.color }}>{dom.label}</span>
                    <span className="font-semibold tabular-nums">{v}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${v}%`, backgroundColor: dom.color }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Operational quality</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <QualityRow icon={ClipboardCheck} label="Care Plan update rate" value={d.carePlanUpdateRate} />
            <QualityRow icon={RefreshCw} label="On-time Rx follow-up" value={d.followUpRate} />
            <QualityRow icon={FileText} label="Rx issuance per session" value={d.rxIssuanceRate} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Provider utilization</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {d.providers.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                <div>
                  <div className="font-semibold text-navy">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.credentials}</div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-teal tabular-nums">{p.patientCount}</div>
                  <div className="text-xs text-muted-foreground">patients</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function QualityRow({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm mb-1.5">
        <span className="flex items-center gap-2 text-foreground"><Icon className="h-4 w-4 text-teal" /> {label}</span>
        <span className="font-bold tabular-nums">{value}%</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-teal" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
