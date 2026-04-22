import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import type { WellnessScores } from '@/lib/store';

export const WellnessRadar = ({ scores, height = 320 }: { scores: WellnessScores; height?: number }) => {
  const data = [
    { domain: 'Mind', value: scores.mind },
    { domain: 'Body', value: scores.body },
    { domain: 'Nutrition', value: scores.nutrition },
    { domain: 'Spirit', value: scores.spirit },
    { domain: 'Community', value: scores.community },
  ];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="78%">
        <PolarGrid stroke="hsl(var(--border))" />
        <PolarAngleAxis dataKey="domain" tick={{ fill: 'hsl(var(--foreground))', fontSize: 12, fontWeight: 500 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar
          dataKey="value"
          stroke="hsl(var(--primary))"
          fill="hsl(var(--primary))"
          fillOpacity={0.35}
          strokeWidth={2}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
};
