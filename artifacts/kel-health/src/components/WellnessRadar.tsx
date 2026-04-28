import { useRef, useCallback } from "react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend } from "recharts";
import { Download } from "lucide-react";

export type DomainScores = {
  mind: number; body: number; nutrition: number; spirit: number; community: number;
};

type DataPoint = { domain: string; current: number; previous: number };

function CustomTick({ payload, x, y, textAnchor, currentData }: any) {
  const point = currentData?.find((d: DataPoint) => d.domain === payload.value);
  const score = point?.current ?? 0;
  return (
    <g>
      <text x={x} y={y - 6} textAnchor={textAnchor} fill="hsl(215 60% 14%)" fontSize={13} fontWeight={600} fontFamily="Inter, sans-serif">
        {payload.value}
      </text>
      <text x={x} y={y + 10} textAnchor={textAnchor} fill="hsl(175 100% 35%)" fontSize={12} fontWeight={700} fontFamily="Inter, sans-serif">
        {score}
      </text>
    </g>
  );
}

export function WellnessRadar({
  current,
  previous,
  chartName = "wellness-radar",
}: {
  current: DomainScores;
  previous?: DomainScores | null;
  chartName?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const data: DataPoint[] = [
    { domain: "Mind",      current: current.mind,      previous: previous?.mind      ?? 0 },
    { domain: "Body",      current: current.body,      previous: previous?.body      ?? 0 },
    { domain: "Nutrition", current: current.nutrition, previous: previous?.nutrition ?? 0 },
    { domain: "Spirit",    current: current.spirit,    previous: previous?.spirit    ?? 0 },
    { domain: "Community", current: current.community, previous: previous?.community ?? 0 },
  ];

  const downloadPng = useCallback(() => {
    const svgEl = containerRef.current?.querySelector("svg");
    if (!svgEl) return;

    const svgData = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = 2;
      canvas.width = svgEl.clientWidth * scale;
      canvas.height = svgEl.clientHeight * scale;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const date = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.download = `${chartName}-${date}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    };
    img.src = url;
  }, [chartName]);

  return (
    <div ref={containerRef} className="relative group">
      <button
        onClick={downloadPng}
        className="absolute top-1 right-1 z-10 p-1.5 rounded-md bg-white/80 border border-border opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--green))]"
        title="Download chart as PNG"
        aria-label="Download wellness radar chart as PNG"
      >
        <Download className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
      </button>
      <ResponsiveContainer width="100%" height={340}>
        <RadarChart data={data} outerRadius="68%" margin={{ top: 24, right: 24, bottom: 24, left: 24 }}>
          <PolarGrid stroke="hsl(210 20% 90%)" />
          <PolarAngleAxis
            dataKey="domain"
            tick={(props) => <CustomTick {...props} currentData={data} />}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fill: "hsl(215 15% 40%)", fontSize: 9 }}
            tickCount={5}
          />
          {previous && (
            <Radar
              name="Previous"
              dataKey="previous"
              stroke="hsl(215 15% 60%)"
              fill="hsl(215 15% 60%)"
              fillOpacity={0.1}
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
          )}
          <Radar
            name="Current"
            dataKey="current"
            stroke="hsl(175 100% 35%)"
            fill="hsl(175 100% 35%)"
            fillOpacity={0.28}
            strokeWidth={2.5}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
