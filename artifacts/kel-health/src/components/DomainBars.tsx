import { DOMAINS, type DomainKey } from "@/lib/domain";

export function DomainBars({ scores }: { scores: Record<DomainKey, number> }) {
  return (
    <div className="space-y-3">
      {DOMAINS.map((d) => {
        const v = scores[d.key] ?? 0;
        return (
          <div key={d.key} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium" style={{ color: d.color }}>{d.label}</span>
              <span className="tabular-nums font-semibold text-foreground">{v}</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${v}%`, backgroundColor: d.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
