import { Router, type IRouter } from "express";
import {
  db, patientActivities, patients, sessions, wellnessVisits, patientJournal,
  providerNotifications, users, wellnessCheckins,
  patientPoints, patientAchievements, patientMedals, patientStreaks, patientLevel,
} from "@workspace/db";
import { eq, desc, gte, and, sql, count } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

// ─── Level system ────────────────────────────────────────────────────────────
export const LEVELS = [
  { name: "Wellness Starter",   stars: 1, minPts: 0,    color: "#9CA3AF", badge: "⬜" },
  { name: "Wellness Explorer",  stars: 2, minPts: 200,  color: "#CD7F32", badge: "🥉" },
  { name: "Wellness Builder",   stars: 3, minPts: 500,  color: "#C0C0C0", badge: "🥈" },
  { name: "Wellness Champion",  stars: 4, minPts: 1000, color: "#FFD700", badge: "🥇" },
  { name: "Wellness Legend",    stars: 5, minPts: 2000, color: "#E5E4E2", badge: "💎" },
] as const;

export type LevelInfo = (typeof LEVELS)[number] & { index: number; nextLevelPts: number | null };

export function getLevel(lifetimePts: number): LevelInfo {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (lifetimePts >= LEVELS[i].minPts) {
      const next = LEVELS[i + 1] ?? null;
      return { ...LEVELS[i], index: i, nextLevelPts: next ? next.minPts : null };
    }
  }
  return { ...LEVELS[0], index: 0, nextLevelPts: LEVELS[1].minPts };
}

// ─── Points ──────────────────────────────────────────────────────────────────
const DOMAIN_BASE_PTS: Record<string, number> = {
  Body: 10, Nutrition: 8, Community: 8, Spirit: 12, Mind: 10,
};

function calcPoints(
  domain: string, activityType: string,
  intensity?: string | null, streakDays?: number,
  todaysSpiritTypes?: string[],
): number {
  let pts = DOMAIN_BASE_PTS[domain] ?? 8;
  if (domain === "Body" && intensity === "Intense") pts += 5;
  if (domain === "Body" && streakDays && streakDays >= 7) pts += 3;
  if (domain === "Spirit" && todaysSpiritTypes && todaysSpiritTypes.length > 0) {
    const lower = todaysSpiritTypes.map((a) => a.toLowerCase());
    const hasPrayer = lower.some((a) => a.includes("prayer") || a.includes("bible") || a.includes("quran") || a.includes("torah") || a.includes("worship"));
    const hasReflection = lower.some((a) => a.includes("meditation") || a.includes("journaling") || a.includes("gratitude") || a.includes("breathwork") || a.includes("affirmation"));
    if (hasPrayer && hasReflection) pts += 15;
  }
  if (domain === "Mind" && activityType.toLowerCase().includes("reached out for help")) pts += 20;
  return pts;
}

// ─── Streak ───────────────────────────────────────────────────────────────────
async function calcStreak(patientId: string): Promise<number> {
  const rows = await db
    .selectDistinct({ day: sql<string>`DATE(logged_at AT TIME ZONE 'UTC')` })
    .from(patientActivities)
    .where(eq(patientActivities.patientId, patientId))
    .orderBy(desc(sql`DATE(logged_at AT TIME ZONE 'UTC')`))
    .limit(400);

  if (rows.length === 0) return 0;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let streak = 0; let expected = new Date(today);
  for (const row of rows) {
    const rowDate = new Date(row.day + "T00:00:00Z"); rowDate.setHours(0, 0, 0, 0);
    const diff = Math.round((expected.getTime() - rowDate.getTime()) / 86_400_000);
    if (diff === 0) { streak++; expected.setDate(expected.getDate() - 1); }
    else if (diff === 1 && streak === 0) { expected = new Date(rowDate); streak++; expected.setDate(expected.getDate() - 1); }
    else break;
  }
  return streak;
}

// ─── Achievements ─────────────────────────────────────────────────────────────
export const ACHIEVEMENT_META: Record<string, { name: string; emoji: string; description: string; hint: string }> = {
  first_log:            { name: "Welcome to Your Journey",   emoji: "🌱", description: "Logged your very first wellness activity.",                   hint: "Log your first activity to unlock." },
  whole_life_day:       { name: "Whole Life Day",             emoji: "🌟", description: "Logged activities in all 5 wellness domains in one day.",     hint: "Log activities in all 5 domains on the same day." },
  spiritually_grounded: { name: "Spiritually Grounded",       emoji: "✨", description: "Completed 10 spiritual activities in a single month.",         hint: "Log 10 spiritual activities in one calendar month." },
  out_in_world:         { name: "Out in the World",           emoji: "🗺️",  description: "Attended 5 real-world external wellness visits.",             hint: "Log 5 external wellness visits (gym, park, clinic, etc.)." },
  opening_up:           { name: "Opening Up",                 emoji: "💌", description: "Shared a journal entry with your provider — true courage.",   hint: "Share a journal entry with your provider." },
  mind_matters:         { name: "Mind Matters",               emoji: "🧠", description: "Logged a Mind activity every single day for 2 weeks.",         hint: "Log a Mind activity every day for 14 days straight." },
  all_in:               { name: "All In",                     emoji: "⚡", description: "Completed a Kel session AND 3 self-activities in one week.", hint: "Have a Kel session + log 3 activities in the same week." },
};

export const STREAK_BADGE_META: Record<string, { name: string; emoji: string; description: string; requiredDays: number }> = {
  week_warrior: { name: "Week Warrior",  emoji: "🎗️",  description: "7-day activity streak.",  requiredDays: 7  },
  month_strong: { name: "Month Strong",  emoji: "🔥",  description: "30-day activity streak.", requiredDays: 30 },
  unstoppable:  { name: "Unstoppable",   emoji: "🏆",  description: "90-day activity streak.", requiredDays: 90 },
};

export const DOMAIN_MEDAL_META: Record<string, { name: string; emoji: string; starColor: string }> = {
  Mind:      { name: "Mental Wellness Medal", emoji: "🧠", starColor: "#7F77DD" },
  Body:      { name: "Body Strong Medal",     emoji: "💪", starColor: "#00B4A0" },
  Nutrition: { name: "Nourished Medal",       emoji: "🥗", starColor: "#639922" },
  Spirit:    { name: "Spirit Alive Medal",    emoji: "✨", starColor: "#BA7517" },
  Community: { name: "Connected Medal",       emoji: "🤝", starColor: "#378ADD" },
};

async function computeEarnedAchievements(patientId: string): Promise<string[]> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [allActs, visitCount, sharedJournals, sessionRows] = await Promise.all([
    db.select({
      id: patientActivities.id,
      domain: patientActivities.domain,
      loggedAt: patientActivities.loggedAt,
    }).from(patientActivities).where(eq(patientActivities.patientId, patientId)),
    db.select({ id: wellnessVisits.id }).from(wellnessVisits).where(eq(wellnessVisits.patientId, patientId)),
    db.select({ id: patientJournal.id }).from(patientJournal)
      .where(and(eq(patientJournal.patientId, patientId), eq(patientJournal.isShared, true))),
    db.select({ createdAt: sessions.createdAt }).from(sessions).where(eq(sessions.patientId, patientId)),
  ]);

  const earned: string[] = [];

  // first_log
  if (allActs.length >= 1) earned.push("first_log");

  // whole_life_day
  const dayDomainMap: Record<string, Set<string>> = {};
  for (const a of allActs) {
    const day = a.loggedAt.toISOString().slice(0, 10);
    if (!dayDomainMap[day]) dayDomainMap[day] = new Set();
    dayDomainMap[day].add(a.domain);
  }
  if (Object.values(dayDomainMap).some((s) => s.size === 5)) earned.push("whole_life_day");

  // spiritually_grounded
  const spiritThisMonth = allActs.filter(
    (a) => a.domain === "Spirit" && a.loggedAt >= monthStart,
  );
  if (spiritThisMonth.length >= 10) earned.push("spiritually_grounded");

  // mind_matters: 14 consecutive Mind days
  const mindDays = [...new Set(
    allActs.filter((a) => a.domain === "Mind").map((a) => a.loggedAt.toISOString().slice(0, 10)),
  )].sort();
  if (mindDays.length >= 14) {
    outer: for (let i = 0; i <= mindDays.length - 14; i++) {
      for (let j = 1; j < 14; j++) {
        const d1 = new Date(mindDays[i + j - 1]);
        const d2 = new Date(mindDays[i + j]);
        if ((d2.getTime() - d1.getTime()) / 86_400_000 !== 1) continue outer;
      }
      earned.push("mind_matters");
      break;
    }
  }

  // all_in: same ISO week with a session + 3+ activities
  const getWeekKey = (d: Date) => {
    const day = new Date(d); day.setHours(0, 0, 0, 0);
    const dow = day.getDay() === 0 ? 6 : day.getDay() - 1;
    day.setDate(day.getDate() - dow);
    return day.toISOString().slice(0, 10);
  };
  const actWeeks: Record<string, number> = {};
  for (const a of allActs) { const wk = getWeekKey(a.loggedAt); actWeeks[wk] = (actWeeks[wk] ?? 0) + 1; }
  const sessionWeeks = new Set(sessionRows.map((s) => getWeekKey(s.createdAt)));
  if (Object.entries(actWeeks).some(([wk, cnt]) => cnt >= 3 && sessionWeeks.has(wk))) {
    earned.push("all_in");
  }

  // out_in_world
  if (visitCount.length >= 5) earned.push("out_in_world");

  // opening_up
  if (sharedJournals.length >= 1) earned.push("opening_up");

  return earned;
}

// ─── Persistence helpers ──────────────────────────────────────────────────────
async function persistGamificationState(opts: {
  patientId: string;
  domain: string;
  pointsEarned: number;
  lifetimePtsAfter: number;
  streakDays: number;
  newAchievements: string[];
  justEarnedMedal: boolean;
  levelAfter: ReturnType<typeof getLevel>;
}): Promise<void> {
  const { patientId, domain, pointsEarned, lifetimePtsAfter, streakDays, newAchievements, justEarnedMedal, levelAfter } = opts;
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const todayStr = now.toISOString().slice(0, 10);

  await Promise.allSettled([
    // Upsert patient_level
    db.insert(patientLevel).values({
      patientId,
      levelName: levelAfter.name,
      starCount: levelAfter.stars,
      totalPoints: lifetimePtsAfter,
    }).onConflictDoUpdate({
      target: patientLevel.patientId,
      set: { levelName: levelAfter.name, starCount: levelAfter.stars, totalPoints: lifetimePtsAfter, updatedAt: new Date() },
    }),

    // Upsert patient_streaks
    db.insert(patientStreaks).values({
      patientId,
      currentStreak: streakDays,
      longestStreak: streakDays,
      lastLogDate: todayStr,
    }).onConflictDoUpdate({
      target: patientStreaks.patientId,
      set: {
        currentStreak: streakDays,
        longestStreak: sql`GREATEST(${patientStreaks.longestStreak}, ${streakDays})`,
        lastLogDate: todayStr,
        updatedAt: new Date(),
      },
    }),

    // Upsert patient_points (per domain per month)
    db.insert(patientPoints).values({
      patientId, domain, points: pointsEarned, month, year, totalLifetime: lifetimePtsAfter,
    }).onConflictDoUpdate({
      target: [patientPoints.patientId, patientPoints.domain, patientPoints.month, patientPoints.year],
      set: {
        points: sql`${patientPoints.points} + ${pointsEarned}`,
        totalLifetime: lifetimePtsAfter,
      },
    }).catch(async () => {
      // If unique constraint doesn't exist, do a manual upsert
      const [existing] = await db.select().from(patientPoints)
        .where(and(eq(patientPoints.patientId, patientId), eq(patientPoints.domain, domain),
          sql`${patientPoints.month} = ${month}`, sql`${patientPoints.year} = ${year}`))
        .limit(1);
      if (existing) {
        await db.update(patientPoints)
          .set({ points: existing.points + pointsEarned, totalLifetime: lifetimePtsAfter })
          .where(eq(patientPoints.id, existing.id));
      } else {
        await db.insert(patientPoints).values({
          patientId, domain, points: pointsEarned, month, year, totalLifetime: lifetimePtsAfter,
        });
      }
    }),

    // Insert new achievements
    ...(newAchievements.length > 0
      ? [db.insert(patientAchievements).values(
          newAchievements.map((type) => ({
            patientId,
            achievementType: type,
            achievementName: ACHIEVEMENT_META[type]?.name ?? type,
          }))
        ).catch(() => {})]
      : []),

    // Insert medal if earned
    ...(justEarnedMedal
      ? [db.insert(patientMedals).values({ patientId, domain, month, year }).catch(() => {})]
      : []),
  ]);
}

// ─── Routes ───────────────────────────────────────────────────────────────────
router.post("/activities", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Forbidden" });

  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });

  const {
    domain, activityType, duration, intensity, mood,
    presenceFeeling, oneWord, notes, privateNote, extraData,
  } = req.body;
  if (!domain || !activityType) return res.status(400).json({ error: "domain and activityType required" });

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

  const [streakResult, todaySpirit, lifetimePtsBefore, achievementsBefore] = await Promise.all([
    calcStreak(me.id),
    domain === "Spirit"
      ? db.select({ activityType: patientActivities.activityType })
          .from(patientActivities)
          .where(and(eq(patientActivities.patientId, me.id), eq(patientActivities.domain, "Spirit"), gte(patientActivities.loggedAt, todayStart)))
      : Promise.resolve([] as { activityType: string }[]),
    db.select({ pts: sql<number>`COALESCE(SUM(points_earned),0)::int` })
      .from(patientActivities).where(eq(patientActivities.patientId, me.id))
      .then((r) => r[0]?.pts ?? 0),
    computeEarnedAchievements(me.id),
  ]);

  const todaySpiritTypes = todaySpirit.map((r) => r.activityType);
  const pointsEarned = calcPoints(domain, activityType, intensity, streakResult, todaySpiritTypes);
  const levelBefore = getLevel(lifetimePtsBefore);

  const [activity] = await db.insert(patientActivities).values({
    patientId: me.id, practiceId: me.practiceId, domain, activityType,
    duration: duration ?? null, intensity: intensity ?? null,
    mood: mood ? Number(mood) : null,
    presenceFeeling: presenceFeeling ? Number(presenceFeeling) : null,
    oneWord: oneWord ?? null, notes: notes ?? null,
    privateNote: privateNote ?? null, extraData: extraData ?? null,
    pointsEarned,
  }).returning();

  const lifetimePtsAfter = lifetimePtsBefore + pointsEarned;
  const levelAfter = getLevel(lifetimePtsAfter);
  const achievementsAfter = await computeEarnedAchievements(me.id);

  const newAchievements = achievementsAfter
    .filter((a) => !achievementsBefore.includes(a))
    .map((a) => ({ type: a, ...ACHIEVEMENT_META[a] }));

  const levelUp = levelAfter.index > levelBefore.index
    ? { from: levelBefore, to: levelAfter }
    : null;

  // ── Domain medal check: did this activity push the domain past 100 pts this month? ──
  const monthStart2 = new Date(); monthStart2.setDate(1); monthStart2.setHours(0, 0, 0, 0);
  const [monthDomainRow] = await db
    .select({ pts: sql<number>`COALESCE(SUM(points_earned),0)::int` })
    .from(patientActivities)
    .where(and(eq(patientActivities.patientId, me.id), eq(patientActivities.domain, domain), gte(patientActivities.loggedAt, monthStart2)));
  const monthPtsAfter = Number(monthDomainRow?.pts ?? 0);
  const justEarnedMedal = (monthPtsAfter - pointsEarned) < 100 && monthPtsAfter >= 100;

  // ── Notify assigned provider of milestones ─────────────────────────────────
  if (me.assignedProviderId && (newAchievements.length > 0 || levelUp || justEarnedMedal)) {
    const [ptUser] = await db.select({ name: users.name }).from(users).where(eq(users.id, me.userId)).limit(1);
    const firstName = ptUser?.name?.split(" ")[0] ?? "Your patient";
    const notifs: { providerId: string; patientId: string; type: string; message: string; patientFirstName: string }[] = [];

    for (const ach of newAchievements) {
      notifs.push({
        providerId: me.assignedProviderId, patientId: me.id, type: "achievement",
        message: `${firstName} just unlocked "${ach.name}" ${ach.emoji} — a great conversation opener for your next session.`,
        patientFirstName: firstName,
      });
    }
    if (justEarnedMedal) {
      const medalMeta = DOMAIN_MEDAL_META[domain];
      notifs.push({
        providerId: me.assignedProviderId, patientId: me.id, type: "medal",
        message: `${firstName} just earned the ${medalMeta?.name ?? domain + " Medal"} ${medalMeta?.emoji ?? "🏅"} this month!`,
        patientFirstName: firstName,
      });
    }
    if (levelUp) {
      notifs.push({
        providerId: me.assignedProviderId, patientId: me.id, type: "level_up",
        message: `${firstName} just reached ${levelUp.to.badge} ${levelUp.to.name}! They've earned ${lifetimePtsAfter} lifetime wellness points.`,
        patientFirstName: firstName,
      });
    }
    if (notifs.length > 0) {
      await db.insert(providerNotifications).values(notifs).catch(() => {});
    }
  }

  // Persist gamification state to DB tables (fire-and-forget, non-blocking)
  void persistGamificationState({
    patientId: me.id,
    domain,
    pointsEarned,
    lifetimePtsAfter,
    streakDays: streakResult + 1,
    newAchievements: newAchievements.map((a) => a.type),
    justEarnedMedal,
    levelAfter,
  });

  res.status(201).json({
    ...activity,
    streakDays: streakResult + 1,
    newAchievements,
    levelUp,
  });
});

router.get("/activities", requireAuth, async (req, res) => {
  const u = req.user!;
  let patientId: string;

  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me) return res.status(404).json({ error: "Patient not found" });
    patientId = me.id;
  } else if (u.role === "admin" || u.role === "provider") {
    patientId = req.query.patientId as string;
    if (!patientId) return res.status(400).json({ error: "patientId required" });
    const [pat] = await db
      .select({ practiceId: patients.practiceId, shareActivityLog: patients.shareActivityLog })
      .from(patients).where(eq(patients.id, patientId)).limit(1);
    if (!pat || pat.practiceId !== u.practiceId) return res.status(403).json({ error: "Forbidden" });
    if (u.role === "provider" && !pat.shareActivityLog)
      return res.status(403).json({ error: "Patient has restricted activity sharing" });
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }

  const { domain, limit } = req.query;
  const conditions = [eq(patientActivities.patientId, patientId)];
  if (domain) conditions.push(eq(patientActivities.domain, domain as string));

  const rows = await db.select().from(patientActivities)
    .where(and(...conditions))
    .orderBy(desc(patientActivities.loggedAt))
    .limit(limit ? Number(limit) : 50);

  const safeRows = u.role === "patient" ? rows : rows.map((r) => ({ ...r, privateNote: null }));
  res.json(safeRows);
});

router.get("/activities/summary", requireAuth, async (req, res) => {
  const u = req.user!;
  let patientId: string;

  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me) return res.status(404).json({ error: "Patient not found" });
    patientId = me.id;
  } else if (u.role === "admin" || u.role === "provider") {
    patientId = req.query.patientId as string;
    if (!patientId) return res.status(400).json({ error: "patientId required" });
    const [pat] = await db
      .select({ practiceId: patients.practiceId, shareActivityLog: patients.shareActivityLog })
      .from(patients).where(eq(patients.id, patientId)).limit(1);
    if (!pat || pat.practiceId !== u.practiceId) return res.status(403).json({ error: "Forbidden" });
    if (u.role === "provider" && !pat.shareActivityLog)
      return res.status(403).json({ error: "Patient has restricted activity sharing" });
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const sevenDaysAgo = new Date(now); sevenDaysAgo.setDate(now.getDate() - 7);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const [allActs, weekActs, streak, latestCheckin] = await Promise.all([
    db.select({
      domain: patientActivities.domain,
      pointsEarned: patientActivities.pointsEarned,
      loggedAt: patientActivities.loggedAt,
    }).from(patientActivities).where(eq(patientActivities.patientId, patientId)),
    db.select({ domain: patientActivities.domain, id: patientActivities.id })
      .from(patientActivities)
      .where(and(eq(patientActivities.patientId, patientId), gte(patientActivities.loggedAt, startOfWeek))),
    calcStreak(patientId),
    db.select({ mindScore: wellnessCheckins.mindScore, visitDate: wellnessCheckins.visitDate })
      .from(wellnessCheckins)
      .where(and(eq(wellnessCheckins.patientId, patientId), eq(wellnessCheckins.isDraft, false)))
      .orderBy(desc(wellnessCheckins.visitDate))
      .limit(1),
  ]);

  const DOMAINS = ["Mind", "Body", "Nutrition", "Spirit", "Community"];

  // Lifetime points
  const lifetimePoints = allActs.reduce((s, a) => s + a.pointsEarned, 0);

  // Monthly points (current month)
  const monthActs = allActs.filter((a) => a.loggedAt >= monthStart && a.loggedAt < nextMonthStart);
  const monthlyPoints: Record<string, number> = {};
  for (const d of DOMAINS) {
    monthlyPoints[d] = monthActs.filter((a) => a.domain === d).reduce((s, a) => s + a.pointsEarned, 0);
  }
  monthlyPoints.total = Object.values(monthlyPoints).reduce((s, v) => s + v, 0);

  // 7-day domain scores (for ring display — progress toward 100pt medal)
  const recentActs = allActs.filter((a) => a.loggedAt >= sevenDaysAgo);
  const domainScores: Record<string, number> = {};
  for (const d of DOMAINS) {
    const pts = recentActs.filter((a) => a.domain === d).reduce((s, a) => s + a.pointsEarned, 0);
    domainScores[d] = Math.min(100, pts);
  }

  // Domain medals: all months where a domain reached 100+ pts
  const medalMonths: { domain: string; month: string }[] = [];
  const byDomainMonth: Record<string, Record<string, number>> = {};
  for (const a of allActs) {
    const mKey = a.loggedAt.toISOString().slice(0, 7); // "YYYY-MM"
    if (!byDomainMonth[a.domain]) byDomainMonth[a.domain] = {};
    byDomainMonth[a.domain][mKey] = (byDomainMonth[a.domain][mKey] ?? 0) + a.pointsEarned;
  }
  for (const [domain, months] of Object.entries(byDomainMonth)) {
    for (const [month, pts] of Object.entries(months)) {
      if (pts >= 100) medalMonths.push({ domain, month });
    }
  }

  // Current month medals
  const currentMonth = now.toISOString().slice(0, 7);
  const currentMonthMedals = DOMAINS.filter((d) => (byDomainMonth[d]?.[currentMonth] ?? 0) >= 100);

  // Streak badges
  const streakBadges: string[] = [];
  if (streak >= 7) streakBadges.push("week_warrior");
  if (streak >= 30) streakBadges.push("month_strong");
  if (streak >= 90) streakBadges.push("unstoppable");

  // Level
  const level = getLevel(lifetimePoints);

  // Weekly stats
  const weekDomains = new Set(weekActs.map((a) => a.domain));
  const wellnessScore = Math.round(Object.values(domainScores).reduce((s, v) => s + v, 0) / 5);

  const mindClinicalScore = latestCheckin[0]?.mindScore ?? null;

  res.json({
    domainScores,
    monthlyPoints,
    lifetimePoints,
    level,
    wellnessScore,
    stars: level.stars,
    tier: level.name,
    streakDays: streak,
    streakBadges,
    weeklyActivities: weekActs.length,
    weeklyDomains: weekDomains.size,
    currentMonthMedals,
    allMedals: medalMonths,
    mindClinicalScore,
  });
});

router.get("/achievements", requireAuth, async (req, res) => {
  const u = req.user!;
  let patientId: string;

  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me) return res.status(404).json({ error: "Patient not found" });
    patientId = me.id;
  } else if (u.role === "admin" || u.role === "provider") {
    patientId = req.query.patientId as string;
    if (!patientId) return res.status(400).json({ error: "patientId required" });
    const [pat] = await db
      .select({ practiceId: patients.practiceId, shareActivityLog: patients.shareActivityLog })
      .from(patients).where(eq(patients.id, patientId)).limit(1);
    if (!pat || pat.practiceId !== u.practiceId) return res.status(403).json({ error: "Forbidden" });
    if (u.role === "provider" && !pat.shareActivityLog)
      return res.status(403).json({ error: "Patient has restricted activity sharing" });
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }

  const [earned, streakDays, allActsData, visitCount, sharedJournals] = await Promise.all([
    computeEarnedAchievements(patientId),
    calcStreak(patientId),
    db.select({
      domain: patientActivities.domain,
      pointsEarned: patientActivities.pointsEarned,
      loggedAt: patientActivities.loggedAt,
    }).from(patientActivities).where(eq(patientActivities.patientId, patientId)),
    db.select({ id: wellnessVisits.id }).from(wellnessVisits).where(eq(wellnessVisits.patientId, patientId)),
    db.select({ id: patientJournal.id }).from(patientJournal)
      .where(and(eq(patientJournal.patientId, patientId), eq(patientJournal.isShared, true))),
  ]);

  // Build achievements list
  const achievements = Object.entries(ACHIEVEMENT_META).map(([type, meta]) => ({
    type, ...meta, earned: earned.includes(type),
  }));

  // Streak badges
  const streakBadges = Object.entries(STREAK_BADGE_META).map(([type, meta]) => ({
    type, ...meta, earned: streakDays >= meta.requiredDays, currentStreak: streakDays,
  }));

  // All-time domain medals (group by domain + month)
  const byDomainMonth: Record<string, Record<string, number>> = {};
  for (const a of allActsData) {
    const mKey = a.loggedAt.toISOString().slice(0, 7);
    if (!byDomainMonth[a.domain]) byDomainMonth[a.domain] = {};
    byDomainMonth[a.domain][mKey] = (byDomainMonth[a.domain][mKey] ?? 0) + a.pointsEarned;
  }
  const domainMedalHistory: { domain: string; month: string; pts: number }[] = [];
  for (const [domain, months] of Object.entries(byDomainMonth)) {
    for (const [month, pts] of Object.entries(months)) {
      if (pts >= 100) domainMedalHistory.push({ domain, month, pts });
    }
  }
  domainMedalHistory.sort((a, b) => b.month.localeCompare(a.month));

  const domainMedals = Object.keys(DOMAIN_MEDAL_META).map((domain) => ({
    domain,
    ...DOMAIN_MEDAL_META[domain],
    monthsEarned: domainMedalHistory.filter((m) => m.domain === domain).map((m) => m.month),
    earned: domainMedalHistory.some((m) => m.domain === domain),
  }));

  // Stats for context
  const lifetimePoints = allActsData.reduce((s, a) => s + a.pointsEarned, 0);
  const level = getLevel(lifetimePoints);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const spiritThisMonth = allActsData.filter((a) => a.domain === "Spirit" && a.loggedAt >= monthStart).length;
  const mindDaysCount = new Set(
    allActsData.filter((a) => a.domain === "Mind").map((a) => a.loggedAt.toISOString().slice(0, 10)),
  ).size;

  res.json({
    achievements,
    streakBadges,
    domainMedals,
    lifetimePoints,
    level,
    streakDays,
    stats: {
      visitsLogged: visitCount.length,
      sharedJournals: sharedJournals.length,
      spiritThisMonth,
      mindDaysCount,
    },
  });
});

// ─── Mood Check-ins ──────────────────────────────────────────────────────────
router.post("/mood-checkins", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Patient only" });
  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });
  const { mood, note } = req.body;
  if (!mood || Number(mood) < 1 || Number(mood) > 5) return res.status(400).json({ error: "mood 1-5 required" });
  const [row] = await db.insert(patientActivities).values({
    patientId: me.id, practiceId: me.practiceId, domain: "Mind", activityType: "mood_checkin",
    mood: Number(mood), notes: note || null, pointsEarned: 2,
  }).returning();
  res.status(201).json(row);
});

router.get("/mood-checkins", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Patient only" });
  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const rows = await db.select({
    id: patientActivities.id, mood: patientActivities.mood,
    notes: patientActivities.notes, loggedAt: patientActivities.loggedAt,
  }).from(patientActivities)
    .where(and(eq(patientActivities.patientId, me.id), eq(patientActivities.activityType, "mood_checkin"), gte(patientActivities.loggedAt, sevenDaysAgo)))
    .orderBy(desc(patientActivities.loggedAt));
  res.json(rows);
});

// ─── Step Logs ───────────────────────────────────────────────────────────────
router.post("/steps/today", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Patient only" });
  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });
  const { steps, goal = 10000, activeMinutes = 0 } = req.body;
  if (!steps) return res.status(400).json({ error: "steps required" });
  const s = Number(steps); const g = Number(goal);
  const pts = s >= g ? 10 : Math.max(1, Math.floor((s / g) * 10));
  const [row] = await db.insert(patientActivities).values({
    patientId: me.id, practiceId: me.practiceId, domain: "Body", activityType: "step_log",
    notes: JSON.stringify({ steps: s, goal: g, activeMinutes: Number(activeMinutes) }),
    pointsEarned: pts,
  }).returning();
  res.status(201).json(row);
});

router.get("/steps", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Patient only" });
  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const rows = await db.select({
    id: patientActivities.id, notes: patientActivities.notes, loggedAt: patientActivities.loggedAt,
  }).from(patientActivities)
    .where(and(eq(patientActivities.patientId, me.id), eq(patientActivities.activityType, "step_log"), gte(patientActivities.loggedAt, sevenDaysAgo)))
    .orderBy(desc(patientActivities.loggedAt));
  const parsed = rows.map((r) => {
    try { return { ...r, ...(JSON.parse(r.notes ?? "{}") as Record<string, unknown>) }; } catch { return r; }
  });
  res.json(parsed);
});

// ─── Meal Logs ───────────────────────────────────────────────────────────────
router.post("/meals", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Patient only" });
  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });
  const { mealType, name, calories, protein, userNote } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });
  const [row] = await db.insert(patientActivities).values({
    patientId: me.id, practiceId: me.practiceId, domain: "Nutrition", activityType: "meal_log",
    notes: JSON.stringify({ mealType: mealType || "snack", name, calories: Number(calories) || 0, protein: Number(protein) || 0, userNote: userNote || "" }),
    pointsEarned: 8,
  }).returning();
  res.status(201).json(row);
});

router.get("/meals", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Patient only" });
  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const rows = await db.select({
    id: patientActivities.id, notes: patientActivities.notes, loggedAt: patientActivities.loggedAt,
  }).from(patientActivities)
    .where(and(eq(patientActivities.patientId, me.id), eq(patientActivities.activityType, "meal_log"), gte(patientActivities.loggedAt, todayStart)))
    .orderBy(desc(patientActivities.loggedAt));
  const parsed = rows.map((r) => {
    try { return { ...r, ...(JSON.parse(r.notes ?? "{}") as Record<string, unknown>) }; } catch { return r; }
  });
  res.json(parsed);
});

// ─── Community Posts ──────────────────────────────────────────────────────────
const COMMUNITY_GROUPS_DATA = [
  { id: "1", name: "Black Mental Health Circle",    members: 142, emoji: "🧠", category: "Cultural"    },
  { id: "2", name: "Latina Wellness Colectiva",     members: 89,  emoji: "🌺", category: "Cultural"    },
  { id: "3", name: "South Asian Healing Network",   members: 67,  emoji: "🪷", category: "Cultural"    },
  { id: "4", name: "Indigenous Wellness Collective", members: 53, emoji: "🌿", category: "Cultural"    },
  { id: "5", name: "LGBTQ+ Affirming Wellness",     members: 201, emoji: "🌈", category: "Connections" },
  { id: "6", name: "Faith & Healing Community",     members: 178, emoji: "✨", category: "Connections" },
  { id: "7", name: "Immigrant Family Support",      members: 94,  emoji: "🤝", category: "Connections" },
  { id: "8", name: "Men of Color Health Circle",    members: 61,  emoji: "💪", category: "Connections" },
];

const SEED_POSTS = [
  { id: "seed-1", author: "Amara K.",  time: "2h ago",    content: "Hit my step goal 5 days in a row! Morning walks are becoming my favourite ritual. 🌅",                                    likes: 12, group: "Black Mental Health Circle",   emoji: "🧠" },
  { id: "seed-2", author: "Sofia R.",  time: "4h ago",    content: "Sharing a recipe from my abuela — arroz con leche with less sugar. Healing tastes sweet. 🍚",                            likes: 9,  group: "Latina Wellness Colectiva",     emoji: "🌺" },
  { id: "seed-3", author: "Priya M.",  time: "6h ago",    content: "Started Ayurvedic morning rituals this week. Oil pulling changed my mornings. Anyone else? 🪷",                          likes: 24, group: "South Asian Healing Network",   emoji: "🪷" },
  { id: "seed-4", author: "David T.", time: "Yesterday", content: "Reminder: vulnerability is not weakness. It took 3 years of therapy to believe that. Sharing for anyone who needs it. 💪", likes: 47, group: "Men of Color Health Circle",    emoji: "💪" },
];

const communityLikes = new Map<string, Set<string>>();
const communityJoins = new Map<string, Set<string>>();
const communityExtraPosts: any[] = [];

router.get("/community/posts", requireAuth, (_req, res) => {
  const all = [
    ...communityExtraPosts.slice().reverse(),
    ...SEED_POSTS,
  ];
  res.json(all);
});

router.post("/community/posts", requireAuth, async (req, res) => {
  const u = req.user!;
  const { content, group } = req.body;
  if (!content) return res.status(400).json({ error: "content required" });
  const post = {
    id: `post-${Date.now()}`,
    author: u.name ?? "Member",
    time: "Just now",
    content,
    group: group ?? "General",
    emoji: "💬",
    likes: 0,
  };
  communityExtraPosts.push(post);
  res.status(201).json(post);
});

router.post("/community/posts/:id/like", requireAuth, async (req, res) => {
  const u = req.user!;
  const { id } = req.params;
  if (!communityLikes.has(id)) communityLikes.set(id, new Set());
  const set = communityLikes.get(id)!;
  const liked = set.has(u.id.toString());
  if (liked) { set.delete(u.id.toString()); } else { set.add(u.id.toString()); }
  res.json({ liked: !liked, likeCount: set.size });
});

router.get("/community/groups", requireAuth, (_req, res) => {
  res.json(COMMUNITY_GROUPS_DATA);
});

router.post("/community/groups/:id/join", requireAuth, async (req, res) => {
  const u = req.user!;
  const { id } = req.params;
  if (!communityJoins.has(id)) communityJoins.set(id, new Set());
  const set = communityJoins.get(id)!;
  const joined = set.has(u.id.toString());
  if (joined) { set.delete(u.id.toString()); } else { set.add(u.id.toString()); }
  const group = COMMUNITY_GROUPS_DATA.find((g) => g.id === id);
  res.json({ joined: !joined, group });
});

export default router;
