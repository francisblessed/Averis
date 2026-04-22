import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend } from "recharts";

export type DomainScores = {
  mind: number; body: number; nutrition: number; spirit: number; community: number;
};

export function WellnessRadar({ current, previous }: { current: DomainScores; previous?: DomainScores | null }) {
  const data = [
    { domain: "Mind", current: current.mind, previous: previous?.mind ?? 0 },
    { domain: "Body", current: current.body, previous: previous?.body ?? 0 },
    { domain: "Nutrition", current: current.nutrition, previous: previous?.nutrition ?? 0 },
    { domain: "Spirit", current: current.spirit, previous: previous?.spirit ?? 0 },
    { domain: "Community", current: current.community, previous: previous?.community ?? 0 },
  ];
  return (
    <ResponsiveContainer width="100%" height={320}>
      <RadarChart data={data} outerRadius="75%">
        <PolarGrid stroke="hsl(var(--border))" />
        <PolarAngleAxis dataKey="domain" tick={{ fill: "hsl(var(--navy))", fontSize: 13, fontWeight: 600 }} />
        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
        {previous && (
          <Radar name="Previous" dataKey="previous" stroke="hsl(var(--muted-foreground))" fill="hsl(var(--muted-foreground))" fillOpacity={0.12} strokeDasharray="4 4" />
        )}
        <Radar name="Current" dataKey="current" stroke="hsl(var(--teal))" fill="hsl(var(--teal))" fillOpacity={0.35} strokeWidth={2.5} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
