import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Trophy, Star, Flame, Lock } from "lucide-react";

const LEVEL_META = [
  { name: "Wellness Starter",   stars: 1, color: "#9CA3AF", bg: "#F9FAFB", minPts: 0    },
  { name: "Wellness Explorer",  stars: 2, color: "#CD7F32", bg: "#FEF9EE", minPts: 200  },
  { name: "Wellness Builder",   stars: 3, color: "#C0C0C0", bg: "#F8FAFC", minPts: 500  },
  { name: "Wellness Champion",  stars: 4, color: "#FFD700", bg: "#FFFBEB", minPts: 1000 },
  { name: "Wellness Legend",    stars: 5, color: "#E5E4E2", bg: "#0A1628", minPts: 2000, dark: true },
];

function StarRow({ count, color }: { count: number; color: string }) {
  return (
    <div className="flex gap-0.5 justify-center">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className="h-3.5 w-3.5"
          style={{ fill: i < count ? color : "transparent", stroke: i < count ? color : "#D1D5DB" }}
        />
      ))}
    </div>
  );
}

function fmtMonth(m: string) {
  const [y, mo] = m.split("-");
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default function PatientAchievements() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/achievements").then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading achievements…
      </div>
    );
  }

  const level = data?.level;
  const lifetimePts = data?.lifetimePoints ?? 0;
  const levelMeta = LEVEL_META.find((l) => l.name === level?.name) ?? LEVEL_META[0];
  const nextLevel = LEVEL_META[LEVEL_META.indexOf(levelMeta) + 1] ?? null;

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold text-navy">My Achievements</h1>
        <p className="text-muted-foreground mt-1">Milestones that celebrate your wellness journey.</p>
      </div>

      {/* Level Progress */}
      <Card style={{ background: levelMeta.bg, borderColor: `${levelMeta.color}40` }}>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div
              className="h-20 w-20 rounded-full flex items-center justify-center text-3xl shrink-0 shadow-lg"
              style={{ background: levelMeta.dark ? "#0A1628" : `${levelMeta.color}20`, border: `3px solid ${levelMeta.color}` }}
            >
              {level?.badge ?? "⬜"}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <div className="text-xl font-bold text-navy" style={{ color: levelMeta.dark ? "#E5E4E2" : undefined }}>{level?.name ?? "Wellness Starter"}</div>
              <StarRow count={level?.stars ?? 1} color={levelMeta.color} />
              <div className="text-sm text-muted-foreground mt-1">
                <span className="font-semibold text-navy" style={{ color: levelMeta.dark ? "#E5E4E2" : undefined }}>{lifetimePts.toLocaleString()} lifetime points</span>
              </div>
              {nextLevel && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>{lifetimePts} pts</span>
                    <span>{nextLevel.minPts} pts to {nextLevel.name}</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                    <div
                      className="h-2 rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(100, ((lifetimePts - (levelMeta.minPts)) / (nextLevel.minPts - levelMeta.minPts)) * 100)}%`,
                        background: levelMeta.color,
                      }}
                    />
                  </div>
                </div>
              )}
              {!nextLevel && (
                <Badge className="mt-2 text-xs bg-navy text-white border-0">Maximum level reached 🏆</Badge>
              )}
            </div>
          </div>

          {/* 5 levels visual */}
          <div className="mt-6 pt-4 border-t grid grid-cols-5 gap-2 text-center">
            {LEVEL_META.map((lv, i) => (
              <div key={lv.name} className={`flex flex-col items-center gap-1 ${lifetimePts >= lv.minPts ? "opacity-100" : "opacity-30"}`}>
                <div
                  className="h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold shadow"
                  style={{ background: lifetimePts >= lv.minPts ? `${lv.color}20` : "#F3F4F6", border: `2px solid ${lv.color}` }}
                >
                  {lv.stars}★
                </div>
                <div className="text-[9px] text-muted-foreground leading-tight hidden sm:block">{lv.minPts}+</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Streak Badges */}
      <section>
        <h2 className="text-lg font-bold text-navy mb-3 flex items-center gap-2">
          <Flame className="h-5 w-5 text-orange-500" /> Streak Badges
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(data?.streakBadges ?? []).map((b: any) => (
            <Card key={b.type} className={`transition-all ${b.earned ? "border-[hsl(var(--green))]/40 shadow-sm" : "opacity-50"}`}>
              <CardContent className="p-4 flex items-center gap-3">
                {b.earned ? (
                  <span className="text-3xl">{b.emoji}</span>
                ) : (
                  <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                    <Lock className="h-5 w-5 text-gray-300" />
                  </div>
                )}
                <div>
                  <div className="font-semibold text-sm text-navy">{b.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {b.earned ? `Earned — ${b.description}` : `${b.requiredDays} days needed (${b.currentStreak} now)`}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Domain Medals */}
      <section>
        <h2 className="text-lg font-bold text-navy mb-1 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-yellow-500" /> Domain Medals
        </h2>
        <p className="text-sm text-muted-foreground mb-3">Earn each medal by reaching 100 points in a domain within one calendar month.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(data?.domainMedals ?? []).map((m: any) => (
            <Card key={m.domain} className={`transition-all ${m.earned ? "shadow-sm" : "opacity-50"}`}
              style={{ borderColor: m.earned ? `${m.starColor}40` : undefined }}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-2">
                  {m.earned ? (
                    <div className="h-12 w-12 rounded-full bg-navy flex items-center justify-center text-xl shrink-0 shadow">
                      <span>{m.emoji}</span>
                    </div>
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                      <Lock className="h-6 w-6 text-gray-300" />
                    </div>
                  )}
                  <div>
                    <div className="font-semibold text-sm text-navy">{m.name}</div>
                    <div className="text-xs text-muted-foreground">{m.domain}</div>
                  </div>
                  {m.earned && (
                    <Star className="h-4 w-4 ml-auto shrink-0" style={{ fill: m.starColor, stroke: m.starColor }} />
                  )}
                </div>
                {m.earned ? (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {m.monthsEarned.map((month: string) => (
                      <Badge key={month} variant="secondary" className="text-[10px]" style={{ background: `${m.starColor}20`, color: m.starColor }}>
                        {fmtMonth(month)}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">100 pts in {m.domain} in one month to unlock.</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Achievements */}
      <section>
        <h2 className="text-lg font-bold text-navy mb-1 flex items-center gap-2">
          <span className="text-xl">🏅</span> Milestone Achievements
        </h2>
        <p className="text-sm text-muted-foreground mb-3">Special badges for meaningful milestones on your journey.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(data?.achievements ?? []).map((a: any) => (
            <Card key={a.type} className={`transition-all ${a.earned ? "shadow-sm border-[hsl(var(--green))]/30" : "opacity-50"}`}>
              <CardContent className="p-4 flex items-start gap-3">
                {a.earned ? (
                  <span className="text-3xl mt-0.5 shrink-0">{a.emoji}</span>
                ) : (
                  <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                    <Lock className="h-5 w-5 text-gray-300" />
                  </div>
                )}
                <div>
                  <div className="font-semibold text-sm text-navy">{a.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {a.earned ? a.description : a.hint}
                  </div>
                  {a.earned && (
                    <Badge className="mt-1.5 text-[10px] bg-teal/10 text-[hsl(var(--green))] border-0">Unlocked ✓</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Progress context */}
      {data?.stats && (
        <Card className="border-dashed">
          <CardContent className="p-4">
            <div className="text-sm font-semibold text-navy mb-3">Your Progress Toward Locked Achievements</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
              <div>
                <div className="text-lg font-bold text-navy">{data.stats.visitsLogged}/5</div>
                <div className="text-muted-foreground">External visits</div>
              </div>
              <div>
                <div className="text-lg font-bold text-navy">{data.stats.sharedJournals}/1</div>
                <div className="text-muted-foreground">Shared journal entries</div>
              </div>
              <div>
                <div className="text-lg font-bold text-navy">{data.stats.spiritThisMonth}/10</div>
                <div className="text-muted-foreground">Spirit acts this month</div>
              </div>
              <div>
                <div className="text-lg font-bold text-navy">{data.streakDays}/7</div>
                <div className="text-muted-foreground">Current streak</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
