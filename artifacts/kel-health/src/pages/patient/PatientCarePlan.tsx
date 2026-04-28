import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fmtRelative } from "@/lib/domain";

const SECTIONS = [
  { key: "clinicalGoals", label: "Mind", color: "hsl(var(--mind))", desc: "Mental health goals" },
  { key: "movementPlan", label: "Body", color: "hsl(var(--body))", desc: "Movement & physical care" },
  { key: "nutritionGoals", label: "Nutrition", color: "hsl(var(--nutrition))", desc: "Food & nourishment" },
  { key: "spiritGrounding", label: "Spirit", color: "hsl(var(--spirit))", desc: "Grounding practices & meaning" },
  { key: "supportNetwork", label: "Community", color: "hsl(var(--community))", desc: "Support network" },
];

export default function PatientCarePlan() {
  const [d, setD] = useState<any | null>(null);
  useEffect(() => { api("/dashboard/patient").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;
  const plan = d.carePlan;
  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Your Care Plan</h1>
        <p className="text-muted-foreground mt-1">
          {plan?.updatedAt ? `Last updated ${fmtRelative(plan.updatedAt)} by your provider.` : "Your provider hasn't started your plan yet."}
        </p>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {SECTIONS.map((s) => {
          const v = plan?.[s.key] as string | undefined;
          return (
            <Card key={s.key} className="border-l-4" style={{ borderLeftColor: s.color }}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2" style={{ color: s.color }}>
                  {s.label}
                  <span className="text-xs font-normal text-muted-foreground">{s.desc}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {v ? <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">{v}</p> : <p className="text-sm text-muted-foreground italic">Not yet set.</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
