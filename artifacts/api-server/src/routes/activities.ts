import { Router, type IRouter } from "express";
import { db, patientActivities, patients } from "@workspace/db";
import { eq, desc, gte, lte, and, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

const DOMAIN_BASE_PTS: Record<string, number> = {
  Body: 10, Nutrition: 8, Community: 8, Spirit: 12, Mind: 10,
};

function calcPoints(
  domain: string,
  activityType: string,
  intensity?: string | null,
  streakDays?: number,
  todaysSpiritTypes?: string[],
): number {
  let pts = DOMAIN_BASE_PTS[domain] ?? 8;

  if (domain === "Body" && intensity === "Intense") pts += 5;
  if (domain === "Body" && streakDays && streakDays >= 7) pts += 3;

  if (domain === "Spirit" && todaysSpiritTypes && todaysSpiritTypes.length > 0) {
    const lower = todaysSpiritTypes.map((a) => a.toLowerCase());
    const hasPrayer = lower.some((a) => a.includes("prayer") || a.includes("bible reading") || a.includes("quran") || a.includes("torah") || a.includes("worship"));
    const hasReflection = lower.some((a) => a.includes("meditation") || a.includes("journaling") || a.includes("gratitude") || a.includes("breathwork") || a.includes("affirmation"));
    if (hasPrayer && hasReflection) pts += 15;
  }

  if (domain === "Mind" && activityType.toLowerCase().includes("reached out for help")) pts += 20;
  return pts;
}

async function calcStreak(patientId: string): Promise<number> {
  const rows = await db
    .selectDistinct({ day: sql<string>`DATE(logged_at AT TIME ZONE 'UTC')` })
    .from(patientActivities)
    .where(eq(patientActivities.patientId, patientId))
    .orderBy(desc(sql`DATE(logged_at AT TIME ZONE 'UTC')`))
    .limit(400);

  if (rows.length === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let expected = new Date(today);

  for (const row of rows) {
    const rowDate = new Date(row.day + "T00:00:00Z");
    rowDate.setHours(0, 0, 0, 0);
    const diff = Math.round((expected.getTime() - rowDate.getTime()) / 86_400_000);

    if (diff === 0) {
      streak++;
      expected.setDate(expected.getDate() - 1);
    } else if (diff === 1 && streak === 0) {
      expected = new Date(rowDate);
      streak++;
      expected.setDate(expected.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

router.post("/activities", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Forbidden" });

  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });

  const { domain, activityType, duration, intensity, mood, presenceFeeling, oneWord, notes, privateNote, extraData } = req.body;
  if (!domain || !activityType) return res.status(400).json({ error: "domain and activityType required" });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [streakResult, todaySpirit] = await Promise.all([
    calcStreak(me.id),
    domain === "Spirit"
      ? db.select({ activityType: patientActivities.activityType })
          .from(patientActivities)
          .where(and(
            eq(patientActivities.patientId, me.id),
            eq(patientActivities.domain, "Spirit"),
            gte(patientActivities.loggedAt, todayStart),
          ))
      : Promise.resolve([] as { activityType: string }[]),
  ]);

  const todaySpiritTypes = todaySpirit.map((r) => r.activityType);
  const pointsEarned = calcPoints(domain, activityType, intensity, streakResult, todaySpiritTypes);

  const [activity] = await db
    .insert(patientActivities)
    .values({
      patientId: me.id,
      practiceId: me.practiceId,
      domain,
      activityType,
      duration: duration ?? null,
      intensity: intensity ?? null,
      mood: mood ? Number(mood) : null,
      presenceFeeling: presenceFeeling ? Number(presenceFeeling) : null,
      oneWord: oneWord ?? null,
      notes: notes ?? null,
      privateNote: privateNote ?? null,
      extraData: extraData ?? null,
      pointsEarned,
    })
    .returning();

  res.status(201).json({ ...activity, streakDays: streakResult + 1 });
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
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }

  const { domain, limit } = req.query;
  const conditions = [eq(patientActivities.patientId, patientId)];
  if (domain) conditions.push(eq(patientActivities.domain, domain as string));

  const rows = await db
    .select()
    .from(patientActivities)
    .where(and(...conditions))
    .orderBy(desc(patientActivities.loggedAt))
    .limit(limit ? Number(limit) : 50);

  const safeRows = u.role === "patient"
    ? rows
    : rows.map((r) => ({ ...r, privateNote: null }));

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
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }

  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);

  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const [recentActs, weekActs, streak] = await Promise.all([
    db.select({ domain: patientActivities.domain, pointsEarned: patientActivities.pointsEarned })
      .from(patientActivities)
      .where(and(eq(patientActivities.patientId, patientId), gte(patientActivities.loggedAt, sevenDaysAgo))),
    db.select({ domain: patientActivities.domain, id: patientActivities.id })
      .from(patientActivities)
      .where(and(eq(patientActivities.patientId, patientId), gte(patientActivities.loggedAt, startOfWeek))),
    calcStreak(patientId),
  ]);

  const DOMAINS = ["Mind", "Body", "Nutrition", "Spirit", "Community"];
  const domainScores: Record<string, number> = {};
  for (const d of DOMAINS) {
    const pts = recentActs.filter((a) => a.domain === d).reduce((s, a) => s + a.pointsEarned, 0);
    domainScores[d] = Math.min(100, pts);
  }

  const wellnessScore = Math.round(Object.values(domainScores).reduce((s, v) => s + v, 0) / 5);
  const stars = Math.round(wellnessScore / 20);
  const tier = stars <= 2 ? "bronze" : stars === 3 ? "silver" : stars === 4 ? "gold" : "platinum";

  const weekDomains = new Set(weekActs.map((a) => a.domain));

  res.json({
    domainScores,
    wellnessScore,
    stars,
    tier,
    streakDays: streak,
    weeklyActivities: weekActs.length,
    weeklyDomains: weekDomains.size,
  });
});

export default router;
