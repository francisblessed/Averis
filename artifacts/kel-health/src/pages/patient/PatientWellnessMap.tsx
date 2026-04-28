import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WellnessRadar } from "@/components/WellnessRadar";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Legend, Tooltip, CartesianGrid } from "recharts";
import { DOMAINS, fmtDate } from "@/lib/domain";

export default function PatientWellnessMap() {
  const [d, setD] = useState<any | null>(null);
  useEffect(() => { api("/dashboard/patient").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;
  const latest = d.latestCheckin;
  const previous = d.checkins?.[1];
  const trend = [...(d.checkins ?? [])].reverse().map((c: any) => ({
    date: new Date(c.visitDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    Mind: c.mindScore, Body: c.bodyScore, Nutrition: c.nutritionScore, Spirit: c.spiritScore, Community: c.communityScore,
  }));
  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Wellness Map</h1>
        <p className="text-muted-foreground mt-1">Your whole-person picture across the five Kel domains.</p>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Current snapshot</CardTitle></CardHeader>
          <CardContent>
            {latest ? (
              <WellnessRadar
                current={{ mind: latest.mindScore, body: latest.bodyScore, nutrition: latest.nutritionScore, spirit: latest.spiritScore, community: latest.communityScore }}
                previous={previous && { mind: previous.mindScore, body: previous.bodyScore, nutrition: previous.nutritionScore, spirit: previous.spiritScore, community: previous.communityScore }}
              />
            ) : <p className="text-sm text-muted-foreground py-12 text-center">No data yet.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Trend over time</CardTitle></CardHeader>
          <CardContent>
            {trend.length > 1 ? (
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {DOMAINS.map((d) => (
                    <Line key={d.key} type="monotone" dataKey={d.label} stroke={d.color} strokeWidth={2} dot={{ r: 3 }} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground py-12 text-center">Need at least 2 visits to show trend.</p>}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>All visits</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(d.checkins ?? []).map((c: any) => (
            <div key={c.id} className="flex items-center justify-between border-b last:border-0 py-2.5 text-sm">
              <span className="font-medium">{fmtDate(c.visitDate)}</span>
              <div className="flex gap-3">
                {DOMAINS.map((dom) => (
                  <span key={dom.key} className="text-xs">
                    <span className="text-muted-foreground">{dom.label[0]}</span>{" "}
                    <span className="font-bold tabular-nums" style={{ color: dom.color }}>{(c as any)[`${dom.key}Score`]}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
          {(!d.checkins || d.checkins.length === 0) && <p className="text-sm text-muted-foreground">No visits yet.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
