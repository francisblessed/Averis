import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DOMAINS } from "@/lib/domain";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";

export default function AdminReports() {
  const [d, setD] = useState<any | null>(null);
  useEffect(() => { api("/dashboard/admin").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;

  const domainData = DOMAINS.map((dom) => ({
    name: dom.label,
    avg: (d.avgDomain as any)[dom.key] ?? 0,
    color: dom.color,
  }));

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Reports</h1>
        <p className="text-muted-foreground mt-1">Practice-wide clinical quality metrics.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <MetricCard label="Total patients" value={d.totalPatients} />
        <MetricCard label="Sessions (30d)" value={d.sessionsThisMonth} />
        <MetricCard label="Est. revenue (30d)" value={`$${d.revenueThisMonth?.toLocaleString() ?? 0}`} />
      </div>

      <Card>
        <CardHeader><CardTitle>Average wellness by domain</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={domainData} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 13, fontWeight: 600 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => [`${v}`, "Avg score"]} />
              <Bar dataKey="avg" radius={[4, 4, 0, 0]}>
                {domainData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Clinical quality indicators</CardTitle></CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-6">
            <QualBar label="Care plan update rate" value={d.carePlanUpdateRate} />
            <QualBar label="Rx issuance rate" value={d.rxIssuanceRate} />
            <QualBar label="Follow-up compliance" value={d.followUpRate} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
        <div className="text-3xl font-bold text-navy mt-1.5 tabular-nums">{value}</div>
      </CardContent>
    </Card>
  );
}

function QualBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm mb-2">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-bold tabular-nums">{value}%</span>
      </div>
      <div className="h-2.5 bg-muted rounded-full overflow-hidden">
        <div className="h-full rounded-full bg-[hsl(var(--green))] transition-all" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
