import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Polygon, Text as SvgText } from "react-native-svg";

import { useColors } from "@/hooks/useColors";
import type { WellnessScore } from "@/lib/types";

interface Props {
  scores: WellnessScore[];
  size?: number;
}

const DOMAINS = ["mind", "body", "nutrition", "spirit", "community"] as const;
const LABELS = ["Mind", "Body", "Nutrition", "Spirit", "Community"];
const COLORS = {
  mind: "#5B4FCC",
  body: "#00B4A0",
  nutrition: "#5A9E32",
  spirit: "#8A4FCC",
  community: "#F46757",
};

function toCartesian(angle: number, r: number, cx: number, cy: number) {
  const rad = (angle - 90) * (Math.PI / 180);
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function WellnessRadar({ scores = [], size = 220 }: Props) {
  const colors = useColors();
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.36;
  const count = 5;
  const angleStep = 360 / count;

  const scoreMap: Record<string, number> = {};
  for (const s of scores) {
    scoreMap[s.domain] = s.score;
  }

  const gridLevels = [0.25, 0.5, 0.75, 1];

  const dataPoints = DOMAINS.map((d, i) => {
    const val = (scoreMap[d] ?? 0) / 100;
    const angle = i * angleStep;
    return toCartesian(angle, val * maxR, cx, cy);
  });

  const polygonPoints = dataPoints.map((p) => `${p.x},${p.y}`).join(" ");

  const axisLines = DOMAINS.map((_, i) => {
    const angle = i * angleStep;
    const end = toCartesian(angle, maxR, cx, cy);
    return { x1: cx, y1: cy, x2: end.x, y2: end.y };
  });

  const labelPositions = DOMAINS.map((_, i) => {
    const angle = i * angleStep;
    return toCartesian(angle, maxR + 22, cx, cy);
  });

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        {gridLevels.map((level) => {
          const pts = DOMAINS.map((_, i) => {
            const angle = i * angleStep;
            const p = toCartesian(angle, level * maxR, cx, cy);
            return `${p.x},${p.y}`;
          }).join(" ");
          return (
            <Polygon
              key={level}
              points={pts}
              fill="none"
              stroke={colors.border}
              strokeWidth={1}
              opacity={0.6}
            />
          );
        })}

        {axisLines.map((l, i) => (
          <Line
            key={i}
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke={colors.border}
            strokeWidth={1}
            opacity={0.5}
          />
        ))}

        <Circle cx={cx} cy={cy} r={3} fill={colors.teal} />

        <Polygon
          points={polygonPoints}
          fill={colors.teal}
          fillOpacity={0.18}
          stroke={colors.teal}
          strokeWidth={2}
        />

        {dataPoints.map((p, i) => (
          <Circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={5}
            fill={COLORS[DOMAINS[i]]}
            stroke={colors.card}
            strokeWidth={1.5}
          />
        ))}

        {labelPositions.map((p, i) => (
          <SvgText
            key={i}
            x={p.x}
            y={p.y + 4}
            textAnchor="middle"
            fontSize={9}
            fontWeight="600"
            fill={colors.mutedForeground}
          >
            {LABELS[i].toUpperCase()}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
