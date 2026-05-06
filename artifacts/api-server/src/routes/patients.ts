import { Router, type IRouter } from "express";
import {
  db,
  patients,
  users,
  providers,
  carePlans,
  carePlanHistory,
  wellnessCheckins,
  wellnessRx,
  appointments,
  messages,
  patientActivities,
  patientJournal,
  domainPlans,
} from "@workspace/db";
import { eq, and, desc, gte, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getProviderForUser, getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

const patientSummary = async (practiceId: string) => {
  const rows = await db
    .select({
      id: patients.id,
      userId: patients.userId,
      name: users.name,
      email: users.email,
      pronouns: patients.pronouns,
      dateOfBirth: patients.dateOfBirth,
      assignedProviderId: patients.assignedProviderId,
      culturalIdentity: patients.culturalIdentity,
      languages: patients.languages,
      reasonForVisit: patients.reasonForVisit,
      createdAt: patients.createdAt,
    })
    .from(patients)
    .innerJoin(users, eq(users.id, patients.userId))
    .where(eq(patients.practiceId, practiceId));

  const enriched = await Promise.all(
    rows.map(async (p) => {
      const [latest] = await db
        .select()
        .from(wellnessCheckins)
        .where(eq(wellnessCheckins.patientId, p.id))
        .orderBy(desc(wellnessCheckins.visitDate))
        .limit(1);
      const activeRx = await db
        .select()
        .from(wellnessRx)
        .where(
          and(eq(wellnessRx.patientId, p.id), eq(wellnessRx.status, "active")),
        );
      // Patient history form status
      const historyRows = await db.execute(
        sql`SELECT status FROM patient_history_forms WHERE patient_id = ${p.id} ORDER BY created_at DESC LIMIT 1`
      );
      const historyFormStatus = (historyRows.rows[0] as any)?.status ?? null;
      return { ...p, latestCheckin: latest ?? null, activeRxCount: activeRx.length, historyFormStatus };
    }),
  );
  return enriched;
};

router.get("/patients", requireAuth, async (req, res) => {
  const u = req.user!;
  if (!u.practiceId) return res.json([]);
  const all = await patientSummary(u.practiceId);
  if (u.role === "provider") {
    const prov = await getProviderForUser(u);
    if (!prov) return res.json([]);
    return res.json(all.filter((p) => p.assignedProviderId === prov.id));
  }
  res.json(all);
});

router.get("/patients/:id", requireAuth, async (req, res) => {
  const u = req.user!;
  const [p] = await db
    .select()
    .from(patients)
    .where(eq(patients.id, req.params.id))
    .limit(1);
  if (!p || p.practiceId !== u.practiceId)
    return res.status(404).json({ error: "Not found" });
  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me || me.id !== p.id) return res.status(403).json({ error: "Forbidden" });
  }
  const [user] = await db.select().from(users).where(eq(users.id, p.userId));
  const [plan] = await db
    .select()
    .from(carePlans)
    .where(eq(carePlans.patientId, p.id))
    .limit(1);
  const checkins = await db
    .select()
    .from(wellnessCheckins)
    .where(eq(wellnessCheckins.patientId, p.id))
    .orderBy(desc(wellnessCheckins.visitDate));
  const rx = await db
    .select()
    .from(wellnessRx)
    .where(eq(wellnessRx.patientId, p.id))
    .orderBy(desc(wellnessRx.issuedDate));
  const appts = await db
    .select()
    .from(appointments)
    .where(eq(appointments.patientId, p.id))
    .orderBy(desc(appointments.scheduledFor));
  const provider = p.assignedProviderId
    ? (
        await db
          .select({
            id: providers.id,
            credentials: providers.credentials,
            languages: providers.languages,
            culturalBackgrounds: providers.culturalBackgrounds,
            specializations: providers.specializations,
            name: users.name,
          })
          .from(providers)
          .innerJoin(users, eq(users.id, providers.userId))
          .where(eq(providers.id, p.assignedProviderId))
          .limit(1)
      )[0]
    : null;
  res.json({
    patient: { ...p, name: user.name, email: user.email },
    carePlan: plan,
    checkins,
    wellnessRx: rx,
    appointments: appts,
    provider,
  });
});

router.put("/patients/:id/cultural-lens", requireAuth, async (req, res) => {
  const u = req.user!;
  const [p] = await db
    .select()
    .from(patients)
    .where(eq(patients.id, req.params.id))
    .limit(1);
  if (!p || p.practiceId !== u.practiceId)
    return res.status(404).json({ error: "Not found" });
  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me || me.id !== p.id) return res.status(403).json({ error: "Forbidden" });
  }
  const {
    culturalIdentity,
    languages,
    faithTradition,
    familyStructure,
    immigrationHistory,
    priorNegativeExperiences,
    culturalStrengths,
    matchPreference,
  } = req.body ?? {};
  const [updated] = await db
    .update(patients)
    .set({
      culturalIdentity,
      languages,
      faithTradition,
      familyStructure,
      immigrationHistory,
      priorNegativeExperiences,
      culturalStrengths,
      matchPreference,
    })
    .where(eq(patients.id, p.id))
    .returning();
  res.json(updated);
});

router.put("/patients/:id/care-plan", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const [p] = await db
    .select()
    .from(patients)
    .where(eq(patients.id, req.params.id))
    .limit(1);
  if (!p || p.practiceId !== u.practiceId)
    return res.status(404).json({ error: "Not found" });
  // Only assigned provider can edit (admin override allowed)
  if (u.role === "provider") {
    const prov = await getProviderForUser(u);
    if (!prov || p.assignedProviderId !== prov.id)
      return res.status(403).json({ error: "Not assigned provider" });
  }
  const fields = ["clinicalGoals", "movementPlan", "nutritionGoals", "spiritGrounding", "supportNetwork"] as const;
  const patch: Record<string, string> = {};
  for (const f of fields) if (typeof req.body?.[f] === "string") patch[f] = req.body[f];

  const [existing] = await db.select().from(carePlans).where(eq(carePlans.patientId, p.id)).limit(1);
  let plan = existing;
  if (!plan) {
    [plan] = await db
      .insert(carePlans)
      .values({ patientId: p.id, practiceId: p.practiceId, ...patch, updatedById: u.id })
      .returning();
  } else {
    [plan] = await db
      .update(carePlans)
      .set({ ...patch, updatedById: u.id, updatedAt: new Date() })
      .where(eq(carePlans.id, plan.id))
      .returning();
  }
  await db.insert(carePlanHistory).values({
    carePlanId: plan.id,
    snapshot: plan,
    changedById: u.id,
    changedByName: u.name,
  });
  res.json(plan);
});

router.get("/patients/:id/care-plan/history", requireAuth, async (req, res) => {
  const u = req.user!;
  const [p] = await db.select().from(patients).where(eq(patients.id, req.params.id)).limit(1);
  if (!p || p.practiceId !== u.practiceId) return res.status(404).json({ error: "Not found" });
  const [plan] = await db.select().from(carePlans).where(eq(carePlans.patientId, p.id)).limit(1);
  if (!plan) return res.json([]);
  const hist = await db
    .select()
    .from(carePlanHistory)
    .where(eq(carePlanHistory.carePlanId, plan.id))
    .orderBy(desc(carePlanHistory.changedAt));
  res.json(hist);
});

// ── 8-Field Domain Plans (Section 03) ─────────────────────────────────────────

const DOMAINS_LIST = ["Mind", "Body", "Nutrition", "Spirit", "Community"] as const;

function detectPriorityDomains(scores: Record<string, number>): string[] {
  const sorted = Object.entries(scores)
    .filter(([d]) => DOMAINS_LIST.includes(d as typeof DOMAINS_LIST[number]))
    .sort(([, a], [, b]) => a - b);
  return sorted.slice(0, 2).map(([d]) => d);
}

router.get("/patients/:id/domain-plans", requireAuth, async (req, res) => {
  const u = req.user!;
  const [p] = await db.select().from(patients).where(eq(patients.id, req.params.id)).limit(1);
  if (!p || p.practiceId !== u.practiceId) return res.status(404).json({ error: "Not found" });

  // Ensure a care plan exists
  let [plan] = await db.select().from(carePlans).where(eq(carePlans.patientId, p.id)).limit(1);
  if (!plan) {
    [plan] = await db.insert(carePlans).values({ patientId: p.id, practiceId: p.practiceId }).returning();
  }

  // Get existing domain plans
  const plans = await db.select().from(domainPlans).where(eq(domainPlans.carePlanId, plan.id));

  // Auto-seed missing domains
  const existing = new Set(plans.map((pl) => pl.domain));
  const missing = DOMAINS_LIST.filter((d) => !existing.has(d));
  if (missing.length > 0) {
    const seeded = await db.insert(domainPlans).values(
      missing.map((d) => ({ carePlanId: plan.id, domain: d }))
    ).returning();
    plans.push(...seeded);
  }

  // Get latest scores for priority detection
  const [latestCheckin] = await db.select().from(wellnessCheckins)
    .where(eq(wellnessCheckins.patientId, p.id))
    .orderBy(desc(wellnessCheckins.visitDate))
    .limit(1);

  const scores: Record<string, number> = {};
  if (latestCheckin) {
    scores["Mind"] = latestCheckin.mindScore ?? 50;
    scores["Body"] = latestCheckin.bodyScore ?? 50;
    scores["Nutrition"] = latestCheckin.nutritionScore ?? 50;
    scores["Spirit"] = latestCheckin.spiritScore ?? 50;
    scores["Community"] = latestCheckin.communityScore ?? 50;
  }

  const priorityDomains = latestCheckin ? detectPriorityDomains(scores) : [];
  const riskLevel = p.riskLevel ?? "low";
  // Mind is always priority if high risk
  if (riskLevel === "high" && !priorityDomains.includes("Mind")) {
    priorityDomains.unshift("Mind");
    if (priorityDomains.length > 2) priorityDomains.pop();
  }

  const sortOrder = ["Mind", "Body", "Nutrition", "Spirit", "Community"];
  plans.sort((a, b) => sortOrder.indexOf(a.domain) - sortOrder.indexOf(b.domain));

  res.json({ carePlanId: plan.id, plans, priorityDomains, latestScores: scores });
});

router.put("/patients/:id/domain-plans/:domain", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const [p] = await db.select().from(patients).where(eq(patients.id, req.params.id)).limit(1);
  if (!p || p.practiceId !== u.practiceId) return res.status(404).json({ error: "Not found" });
  if (u.role === "provider") {
    const prov = await getProviderForUser(u);
    if (!prov || p.assignedProviderId !== prov.id) return res.status(403).json({ error: "Not assigned provider" });
  }

  const [plan] = await db.select().from(carePlans).where(eq(carePlans.patientId, p.id)).limit(1);
  if (!plan) return res.status(404).json({ error: "Care plan not found" });

  const {
    goal, recommendedAction, frequency, assignedProviderId, patientTask,
    measurement, milestone30Day, notes, isPriority, priorityOverrideReason,
  } = req.body ?? {};

  const [existing] = await db.select().from(domainPlans)
    .where(and(eq(domainPlans.carePlanId, plan.id), eq(domainPlans.domain, req.params.domain)))
    .limit(1);

  const patch: Partial<typeof domainPlans.$inferInsert> = {
    goal: goal ?? "", recommendedAction: recommendedAction ?? "",
    frequency: frequency ?? "weekly",
    assignedProviderId: assignedProviderId ?? null,
    patientTask: patientTask ?? "", measurement: measurement ?? "",
    milestone30Day: milestone30Day ?? "", notes: notes ?? "",
    isPriority: isPriority ?? false,
    priorityOverrideReason: priorityOverrideReason ?? null,
    updatedAt: new Date(),
  };

  let result;
  if (existing) {
    [result] = await db.update(domainPlans).set(patch).where(eq(domainPlans.id, existing.id)).returning();
  } else {
    [result] = await db.insert(domainPlans).values({ carePlanId: plan.id, domain: req.params.domain, ...patch }).returning();
  }

  // Log history
  await db.insert(carePlanHistory).values({
    carePlanId: plan.id,
    snapshot: { type: "domain_plan_update", domain: req.params.domain, ...patch },
    changedById: u.id,
    changedByName: u.name,
  });

  res.json(result);
});

router.put("/patients/:id/assign", requireAuth, requireRole("admin"), async (req, res) => {
  const { providerId } = req.body ?? {};
  const [updated] = await db
    .update(patients)
    .set({ assignedProviderId: providerId })
    .where(eq(patients.id, req.params.id))
    .returning();
  res.json(updated);
});

router.get("/patients/:id/messages", requireAuth, async (req, res) => {
  const list = await db
    .select({
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
      fromName: users.name,
      fromUserId: messages.fromUserId,
    })
    .from(messages)
    .innerJoin(users, eq(users.id, messages.fromUserId))
    .where(eq(messages.patientId, req.params.id))
    .orderBy(messages.createdAt);
  res.json(list);
});

router.post("/patients/:id/messages", requireAuth, async (req, res) => {
  const { body } = req.body ?? {};
  if (!body) return res.status(400).json({ error: "Body required" });
  const [m] = await db
    .insert(messages)
    .values({ patientId: req.params.id, fromUserId: req.user!.id, body })
    .returning();
  res.json(m);
});

router.post("/patients/:id/appointments", requireAuth, async (req, res) => {
  const { scheduledFor, reason } = req.body ?? {};
  const [p] = await db.select().from(patients).where(eq(patients.id, req.params.id)).limit(1);
  if (!p) return res.status(404).json({ error: "Not found" });

  let providerId = p.assignedProviderId;
  if (!providerId) {
    const [anyProvider] = await db
      .select({ id: providers.id })
      .from(providers)
      .where(eq(providers.practiceId, p.practiceId))
      .limit(1);
    providerId = anyProvider?.id ?? null;
  }
  if (!providerId) return res.status(400).json({ error: "No provider available to schedule with" });

  const [a] = await db
    .insert(appointments)
    .values({
      patientId: p.id,
      providerId,
      practiceId: p.practiceId,
      scheduledFor: new Date(scheduledFor),
      reason: reason ?? null,
    })
    .returning();
  res.json(a);
});

// ── Level helper (self-contained to avoid circular imports) ──────────────────
const LEVELS = [
  { name: "Wellness Starter",  stars: 1, minPts: 0,    badge: "⬜" },
  { name: "Wellness Explorer", stars: 2, minPts: 200,  badge: "🥉" },
  { name: "Wellness Builder",  stars: 3, minPts: 500,  badge: "🥈" },
  { name: "Wellness Champion", stars: 4, minPts: 1000, badge: "🥇" },
  { name: "Wellness Legend",   stars: 5, minPts: 2000, badge: "💎" },
] as const;
function getLevelInfo(pts: number) {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (pts >= LEVELS[i].minPts) {
      const next = LEVELS[i + 1] ?? null;
      return { ...LEVELS[i], index: i, nextLevelPts: next?.minPts ?? null, lifetimePts: pts };
    }
  }
  return { ...LEVELS[0], index: 0, nextLevelPts: LEVELS[1].minPts, lifetimePts: pts };
}

// ── GET /patients/:id/snapshot ───────────────────────────────────────────────
router.get("/patients/:id/snapshot", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const [p] = await db.select().from(patients).where(eq(patients.id, req.params.id)).limit(1);
  if (!p || p.practiceId !== u.practiceId) return res.status(404).json({ error: "Not found" });

  const [user] = await db.select().from(users).where(eq(users.id, p.userId));

  // Checkins ordered by date
  const checkins = await db
    .select().from(wellnessCheckins)
    .where(eq(wellnessCheckins.patientId, p.id))
    .orderBy(desc(wellnessCheckins.visitDate));

  const firstClinicalVisitDate = checkins.length > 0
    ? checkins[checkins.length - 1].visitDate : null;
  const lastCheckin = checkins[0] ?? null;

  // Last session provider name
  let lastProviderName: string | null = null;
  if (lastCheckin?.providerId) {
    const [prov] = await db
      .select({ name: users.name, credentials: providers.credentials })
      .from(providers).innerJoin(users, eq(users.id, providers.userId))
      .where(eq(providers.id, lastCheckin.providerId)).limit(1);
    if (prov) lastProviderName = `${prov.name}${prov.credentials ? `, ${prov.credentials}` : ""}`;
  }

  // Active Rx
  const activeRx = await db
    .select().from(wellnessRx)
    .where(and(eq(wellnessRx.patientId, p.id), eq(wellnessRx.status, "active")));

  // Lifetime points + level
  const allActs = await db.select({ pts: patientActivities.pointsEarned, domain: patientActivities.domain, activityType: patientActivities.activityType, loggedAt: patientActivities.loggedAt })
    .from(patientActivities).where(eq(patientActivities.patientId, p.id));
  const lifetimePts = allActs.reduce((s, a) => s + a.pointsEarned, 0);
  const levelInfo = getLevelInfo(lifetimePts);

  // Top 3 activity types this month
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthActs = allActs.filter(a => a.loggedAt >= monthStart);
  const byType: Record<string, { count: number; domain: string }> = {};
  for (const a of monthActs) {
    if (!byType[a.activityType]) byType[a.activityType] = { count: 0, domain: a.domain };
    byType[a.activityType].count++;
  }
  const top3ThisMonth = Object.entries(byType)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 3)
    .map(([activityType, d]) => ({ activityType, domain: d.domain, count: d.count }));

  // Activities since last clinical visit
  let activitiesSinceLastVisit: typeof allActs = [];
  if (lastCheckin?.visitDate) {
    activitiesSinceLastVisit = await db
      .select({ pts: patientActivities.pointsEarned, domain: patientActivities.domain, activityType: patientActivities.activityType, loggedAt: patientActivities.loggedAt })
      .from(patientActivities)
      .where(and(
        eq(patientActivities.patientId, p.id),
        gte(patientActivities.loggedAt, lastCheckin.visitDate),
      ))
      .orderBy(desc(patientActivities.loggedAt));
  }

  // Summarize activities since last visit for "before this visit" strip
  const sinceByType: Record<string, number> = {};
  for (const a of activitiesSinceLastVisit) {
    sinceByType[a.activityType] = (sinceByType[a.activityType] ?? 0) + 1;
  }
  const sinceStrip = Object.entries(sinceByType)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([type, count]) => `${count} ${type.toLowerCase()}${count !== 1 ? "s" : ""}`);

  // Open flags
  const flags: { type: string; message: string }[] = [];
  if (lastCheckin) {
    const daysSince = Math.floor((Date.now() - new Date(lastCheckin.visitDate).getTime()) / 86_400_000);
    if (daysSince >= 30) flags.push({ type: "review", message: `No clinical visit in ${daysSince} days — 30-day review may be due.` });
  }
  if (activeRx.length > 0) {
    const old = activeRx.filter(r => {
      const issued = new Date(r.issuedDate);
      const expiry = new Date(issued.getTime() + r.validDays * 86_400_000);
      return expiry <= new Date();
    });
    if (old.length > 0) flags.push({ type: "rx", message: `${old.length} Wellness Rx past validity date — follow-up recommended.` });
  }

  // DOB → age
  let age: number | null = null;
  if (p.dateOfBirth) {
    const dob = new Date(p.dateOfBirth);
    age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 86_400_000));
  }

  res.json({
    patient: { ...p, name: user?.name, email: user?.email, age },
    firstClinicalVisitDate,
    lastCheckin,
    lastProviderName,
    activeRx,
    levelInfo,
    lifetimePts,
    top3ThisMonth,
    sinceStrip,
    daysSinceLastVisit: lastCheckin
      ? Math.floor((Date.now() - new Date(lastCheckin.visitDate).getTime()) / 86_400_000)
      : null,
    flags,
  });
});

// ── GET /patients/:id/app-context ────────────────────────────────────────────
router.get("/patients/:id/app-context", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const [p] = await db.select().from(patients).where(eq(patients.id, req.params.id)).limit(1);
  if (!p || p.practiceId !== u.practiceId) return res.status(404).json({ error: "Not found" });

  // First clinical visit date
  const [firstCheckin] = await db
    .select().from(wellnessCheckins)
    .where(eq(wellnessCheckins.patientId, p.id))
    .orderBy(wellnessCheckins.visitDate).limit(1);
  const firstClinicalVisitDate = firstCheckin?.visitDate ?? null;

  // All activities
  const allActs = await db
    .select({
      domain: patientActivities.domain,
      activityType: patientActivities.activityType,
      loggedAt: patientActivities.loggedAt,
    })
    .from(patientActivities).where(eq(patientActivities.patientId, p.id));

  // Days active in last 30 days
  const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentActs = allActs.filter(a => a.loggedAt >= thirtyDaysAgo);
  const uniqueDays = new Set(recentActs.map(a => a.loggedAt.toISOString().slice(0, 10)));
  const daysActiveInPast30 = uniqueDays.size;

  // Domain frequency
  const DOMAINS_LIST = ["Mind", "Body", "Nutrition", "Spirit", "Community"];
  const domainCounts: Record<string, number> = {};
  for (const d of DOMAINS_LIST) domainCounts[d] = 0;
  for (const a of allActs) domainCounts[a.domain] = (domainCounts[a.domain] ?? 0) + 1;

  const sorted = Object.entries(domainCounts).sort((a, b) => b[1] - a[1]);
  const favoriteDomain = sorted[0]?.[0] ?? null;
  const leastEngagedDomain = sorted[sorted.length - 1]?.[0] ?? null;

  // Days since last activity in least engaged domain
  let daysWithoutLeastEngaged = 0;
  if (leastEngagedDomain) {
    const leastActs = allActs.filter(a => a.domain === leastEngagedDomain);
    if (leastActs.length === 0) {
      daysWithoutLeastEngaged = Math.floor((Date.now() - new Date(p.createdAt).getTime()) / 86_400_000);
    } else {
      const lastLeast = leastActs.sort((a, b) => b.loggedAt.getTime() - a.loggedAt.getTime())[0];
      daysWithoutLeastEngaged = Math.floor((Date.now() - new Date(lastLeast.loggedAt).getTime()) / 86_400_000);
    }
  }

  // Journal counts
  const [jTotal] = await db
    .select({ total: sql<number>`COUNT(*)::int` })
    .from(patientJournal).where(eq(patientJournal.patientId, p.id));
  const [jShared] = await db
    .select({ total: sql<number>`COUNT(*)::int` })
    .from(patientJournal).where(and(eq(patientJournal.patientId, p.id), eq(patientJournal.isShared, true)));

  const journalTotal = Number(jTotal?.total ?? 0);
  const journalShared = Number(jShared?.total ?? 0);

  // Was independent user?
  const appJoinDate = new Date(p.createdAt);
  const wasIndependentUser = firstClinicalVisitDate
    ? appJoinDate < new Date(firstClinicalVisitDate)
    : true;
  const daysBeforeFirstVisit = (wasIndependentUser && firstClinicalVisitDate)
    ? Math.floor((new Date(firstClinicalVisitDate).getTime() - appJoinDate.getTime()) / 86_400_000)
    : 0;

  // Auto-generated clinical context note
  let contextNote = "Clinical Context Note: ";
  if (wasIndependentUser && daysBeforeFirstVisit > 0) {
    contextNote += `This patient downloaded the app ${daysBeforeFirstVisit} day${daysBeforeFirstVisit !== 1 ? "s" : ""} before their first clinical visit and has logged ${allActs.length} activities independently.`;
  } else {
    contextNote += `This patient began using the Kel app after their first clinical visit and has logged ${allActs.length} total activities.`;
  }
  if (favoriteDomain) contextNote += ` Their most engaged domain is ${favoriteDomain}`;
  if (leastEngagedDomain && leastEngagedDomain !== favoriteDomain) {
    contextNote += ` and their least engaged domain is ${leastEngagedDomain}.`;
    if (daysWithoutLeastEngaged > 14) {
      contextNote += ` They have not logged any ${leastEngagedDomain} activities in ${daysWithoutLeastEngaged} days, which may warrant exploration.`;
    }
  } else {
    contextNote += ".";
  }

  res.json({
    appJoinDate: p.createdAt,
    firstClinicalVisitDate,
    wasIndependentUser,
    daysBeforeFirstVisit,
    daysActiveInPast30,
    totalActivities: allActs.length,
    favoriteDomain,
    leastEngagedDomain,
    daysWithoutLeastEngaged,
    journalTotal,
    journalShared,
    domainCounts,
    contextNote,
    shareActivityLog: p.shareActivityLog,
    allowPartnerClinicAccess: p.allowPartnerClinicAccess,
  });
});

// ── GET /privacy-settings (patient reads own) ─────────────────────────────────
router.get("/privacy-settings", requireAuth, async (req, res) => {
  const me = await getPatientForUser(req.user!);
  if (!me) return res.status(404).json({ error: "Patient not found" });
  res.json({
    shareActivityLog: me.shareActivityLog,
    allowPartnerClinicAccess: me.allowPartnerClinicAccess,
  });
});

// ── PUT /privacy-settings (patient updates own) ───────────────────────────────
router.put("/privacy-settings", requireAuth, async (req, res) => {
  const me = await getPatientForUser(req.user!);
  if (!me) return res.status(404).json({ error: "Patient not found" });
  const { shareActivityLog, allowPartnerClinicAccess } = req.body ?? {};
  const patch: Partial<{ shareActivityLog: boolean; allowPartnerClinicAccess: boolean }> = {};
  if (typeof shareActivityLog === "boolean") patch.shareActivityLog = shareActivityLog;
  if (typeof allowPartnerClinicAccess === "boolean") patch.allowPartnerClinicAccess = allowPartnerClinicAccess;
  const [updated] = await db.update(patients).set(patch).where(eq(patients.id, me.id)).returning();
  res.json({ shareActivityLog: updated.shareActivityLog, allowPartnerClinicAccess: updated.allowPartnerClinicAccess });
});

// ── GET /patients/:id/suggested-scores — activity-based domain suggestions ───
router.get("/patients/:id/suggested-scores", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const prov = await getProviderForUser(u);
  if (!prov) return res.status(403).json({ error: "Forbidden" });

  const [lastCheckin] = await db
    .select()
    .from(wellnessCheckins)
    .where(eq(wellnessCheckins.patientId, req.params.id))
    .orderBy(desc(wellnessCheckins.visitDate))
    .limit(1);

  const baseScores: Record<string, number> = {
    mind: lastCheckin?.mindScore ?? 50,
    body: lastCheckin?.bodyScore ?? 50,
    nutrition: lastCheckin?.nutritionScore ?? 50,
    spirit: lastCheckin?.spiritScore ?? 50,
    community: lastCheckin?.communityScore ?? 50,
  };

  const sinceDate = lastCheckin ? new Date(lastCheckin.visitDate) : new Date(0);

  const activities = await db
    .select({ domain: patientActivities.domain, pointsEarned: patientActivities.pointsEarned })
    .from(patientActivities)
    .where(and(eq(patientActivities.patientId, req.params.id), gte(patientActivities.loggedAt, sinceDate)));

  const domainKeyMap: Record<string, string> = {
    Mind: "mind", Body: "body", Nutrition: "nutrition", Spirit: "spirit", Community: "community",
  };

  const activityCount: Record<string, number> = { mind: 0, body: 0, nutrition: 0, spirit: 0, community: 0 };
  const activityPts: Record<string, number> = { mind: 0, body: 0, nutrition: 0, spirit: 0, community: 0 };

  for (const act of activities) {
    const key = domainKeyMap[act.domain];
    if (key) {
      activityCount[key] = (activityCount[key] ?? 0) + 1;
      activityPts[key] = (activityPts[key] ?? 0) + act.pointsEarned;
    }
  }

  const suggested: Record<string, number | null> = {};
  for (const key of Object.keys(baseScores)) {
    const cnt = activityCount[key] ?? 0;
    if (cnt === 0) { suggested[key] = null; continue; }
    const adjustment = Math.min(20, Math.round(cnt * 2.5));
    suggested[key] = Math.min(100, (baseScores[key] ?? 50) + adjustment);
  }

  res.json({
    suggested,
    activityCount,
    lastVisitDate: lastCheckin?.visitDate ?? null,
    totalActivities: activities.length,
  });
});

export default router;
