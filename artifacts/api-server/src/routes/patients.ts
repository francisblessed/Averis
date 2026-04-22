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
} from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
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
      return { ...p, latestCheckin: latest ?? null, activeRxCount: activeRx.length };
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
  const [a] = await db
    .insert(appointments)
    .values({
      patientId: p.id,
      providerId: p.assignedProviderId!,
      practiceId: p.practiceId,
      scheduledFor: new Date(scheduledFor),
      reason: reason ?? null,
    })
    .returning();
  res.json(a);
});

export default router;
