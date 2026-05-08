import { Router, type IRouter } from "express";
import {
  db,
  patients,
  users,
  providers,
  wellnessCheckins,
  wellnessRx,
  sessions,
  carePlans,
  appointments,
} from "@workspace/db";
import { eq, and, desc, gte, count, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { getProviderForUser, getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

const flagsForPatient = (
  latestCheckin: Date | null,
  activeRxIssuedDates: Date[],
) => {
  const now = Date.now();
  const flags: string[] = [];
  if (!latestCheckin || (now - latestCheckin.getTime()) / 86400000 > 28) {
    flags.push("30_day_review_due");
  }
  if (!latestCheckin || (now - latestCheckin.getTime()) / 86400000 > 85) {
    flags.push("90_day_kel_review_due");
  }
  for (const d of activeRxIssuedDates) {
    if ((now - d.getTime()) / 86400000 > 28) {
      flags.push("rx_followup_needed");
      break;
    }
  }
  return flags;
};

router.get("/dashboard/provider", requireAuth, async (req, res) => {
  const u = req.user!;
  const prov = await getProviderForUser(u);
  if (!prov) return res.status(403).json({ error: "Not a provider" });

  const myPatients = await db
    .select({
      id: patients.id,
      name: users.name,
      pronouns: patients.pronouns,
      culturalIdentity: patients.culturalIdentity,
    })
    .from(patients)
    .innerJoin(users, eq(users.id, patients.userId))
    .where(eq(patients.assignedProviderId, prov.id));

  const enriched = await Promise.all(
    myPatients.map(async (p) => {
      const [latest] = await db
        .select()
        .from(wellnessCheckins)
        .where(eq(wellnessCheckins.patientId, p.id))
        .orderBy(desc(wellnessCheckins.visitDate))
        .limit(1);
      const activeRx = await db
        .select()
        .from(wellnessRx)
        .where(and(eq(wellnessRx.patientId, p.id), eq(wellnessRx.status, "active")));
      const flags = flagsForPatient(
        latest?.visitDate ?? null,
        activeRx.map((r) => r.issuedDate),
      );
      return { ...p, latestCheckin: latest ?? null, activeRxCount: activeRx.length, flags };
    }),
  );

  const actionRequired = enriched.filter((p) => p.flags.length > 0);
  const upcoming = await db
    .select({
      id: appointments.id,
      scheduledFor: appointments.scheduledFor,
      reason: appointments.reason,
      patientName: users.name,
      patientId: patients.id,
    })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .where(and(eq(appointments.providerId, prov.id), gte(appointments.scheduledFor, new Date())))
    .orderBy(appointments.scheduledFor)
    .limit(5);

  res.json({
    totalPatients: enriched.length,
    actionRequiredCount: actionRequired.length,
    actionRequired: actionRequired.slice(0, 10),
    patients: enriched,
    upcoming,
  });
});

router.get("/dashboard/admin", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "admin") return res.status(403).json({ error: "Forbidden" });
  if (!u.practiceId) return res.json({});

  const [{ value: totalPatients }] = await db
    .select({ value: count() })
    .from(patients)
    .where(eq(patients.practiceId, u.practiceId));

  const provRows = await db
    .select({
      id: providers.id,
      name: users.name,
      credentials: providers.credentials,
    })
    .from(providers)
    .innerJoin(users, eq(users.id, providers.userId))
    .where(eq(providers.practiceId, u.practiceId));

  const provUtil = await Promise.all(
    provRows.map(async (p) => {
      const [{ value }] = await db
        .select({ value: count() })
        .from(patients)
        .where(eq(patients.assignedProviderId, p.id));
      return { ...p, patientCount: Number(value) };
    }),
  );

  const allCheckins = await db
    .select()
    .from(wellnessCheckins)
    .where(eq(wellnessCheckins.practiceId, u.practiceId));
  const avgDomain = (() => {
    if (allCheckins.length === 0)
      return { mind: 0, body: 0, nutrition: 0, spirit: 0, community: 0 };
    const sum = allCheckins.reduce(
      (a, c) => ({
        mind: a.mind + c.mindScore,
        body: a.body + c.bodyScore,
        nutrition: a.nutrition + c.nutritionScore,
        spirit: a.spirit + c.spiritScore,
        community: a.community + c.communityScore,
      }),
      { mind: 0, body: 0, nutrition: 0, spirit: 0, community: 0 },
    );
    const n = allCheckins.length;
    return {
      mind: Math.round(sum.mind / n),
      body: Math.round(sum.body / n),
      nutrition: Math.round(sum.nutrition / n),
      spirit: Math.round(sum.spirit / n),
      community: Math.round(sum.community / n),
    };
  })();

  const allSessions = await db
    .select()
    .from(sessions)
    .where(eq(sessions.practiceId, u.practiceId));
  const sessionsThisMonth = allSessions.filter(
    (s) => Date.now() - s.sessionDate.getTime() < 30 * 86400000,
  );
  const sessionWithRx = (
    await Promise.all(
      sessionsThisMonth.map(async (s) => {
        const rx = await db
          .select()
          .from(wellnessRx)
          .where(
            and(
              eq(wellnessRx.patientId, s.patientId),
              gte(wellnessRx.issuedDate, new Date(s.sessionDate.getTime() - 86400000)),
            ),
          );
        return rx.length > 0;
      }),
    )
  ).filter(Boolean).length;

  const rxIssuanceRate =
    sessionsThisMonth.length === 0
      ? 0
      : Math.round((sessionWithRx / sessionsThisMonth.length) * 100);

  const carePlanUpdateRate =
    sessionsThisMonth.length === 0
      ? 0
      : Math.round(
          (sessionsThisMonth.filter((s) => (s.stepsCompleted as any)?.step4).length /
            sessionsThisMonth.length) *
            100,
        );

  const allActiveRx = await db
    .select()
    .from(wellnessRx)
    .where(and(eq(wellnessRx.practiceId, u.practiceId), eq(wellnessRx.status, "active")));
  const rxOver28 = allActiveRx.filter(
    (r) => (Date.now() - r.issuedDate.getTime()) / 86400000 > 28,
  );
  const followUpRate =
    allActiveRx.length === 0
      ? 100
      : Math.round(((allActiveRx.length - rxOver28.length) / allActiveRx.length) * 100);

  const newPatientsThisMonth = (
    await db
      .select()
      .from(patients)
      .where(
        and(
          eq(patients.practiceId, u.practiceId),
          gte(patients.createdAt, new Date(Date.now() - 30 * 86400000)),
        ),
      )
  ).length;

  res.json({
    totalPatients: Number(totalPatients),
    providers: provUtil,
    avgDomain,
    rxIssuanceRate,
    carePlanUpdateRate,
    followUpRate,
    newPatientsThisMonth,
    sessionsThisMonth: sessionsThisMonth.length,
    revenueThisMonth: sessionsThisMonth.length * 175,
  });
});

router.get("/dashboard/patient", requireAuth, async (req, res) => {
  const u = req.user!;
  const me = await getPatientForUser(u);
  if (!me) return res.status(403).json({ error: "Not a patient" });
  const [plan] = await db.select().from(carePlans).where(eq(carePlans.patientId, me.id)).limit(1);
  const checkins = await db
    .select()
    .from(wellnessCheckins)
    .where(eq(wellnessCheckins.patientId, me.id))
    .orderBy(desc(wellnessCheckins.visitDate));
  const rx = await db
    .select()
    .from(wellnessRx)
    .where(and(eq(wellnessRx.patientId, me.id), eq(wellnessRx.status, "active")));
  const upcoming = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.patientId, me.id), gte(appointments.scheduledFor, new Date())))
    .orderBy(appointments.scheduledFor)
    .limit(1);
  const provider = me.assignedProviderId
    ? (
        await db
          .select({
            id: providers.id,
            name: users.name,
            credentials: providers.credentials,
          })
          .from(providers)
          .innerJoin(users, eq(users.id, providers.userId))
          .where(eq(providers.id, me.assignedProviderId))
          .limit(1)
      )[0]
    : null;
  res.json({
    patient: { ...me, name: u.name },
    carePlan: plan,
    latestCheckin: checkins[0] ?? null,
    checkins,
    activeRx: rx,
    upcomingAppointment: upcoming[0] ?? null,
    provider,
  });
});

router.get("/providers", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "admin") return res.status(403).json({ error: "Forbidden" });
  if (!u.practiceId) return res.json([]);
  const list = await db
    .select({
      id: providers.id,
      userId: providers.userId,
      name: users.name,
      email: users.email,
      credentials: providers.credentials,
      languages: providers.languages,
      culturalBackgrounds: providers.culturalBackgrounds,
      specializations: providers.specializations,
      bio: providers.bio,
    })
    .from(providers)
    .innerJoin(users, eq(users.id, providers.userId))
    .where(eq(providers.practiceId, u.practiceId));

  const withCounts = await Promise.all(
    list.map(async (p) => {
      const [{ value }] = await db
        .select({ value: count() })
        .from(patients)
        .where(eq(patients.assignedProviderId, p.id));
      return { ...p, patientCount: Number(value) };
    }),
  );
  res.json(withCounts);
});

router.get("/providers/match/:patientId", requireAuth, async (req, res) => {
  const u = req.user!;
  if (!u.practiceId) return res.json([]);
  const [pat] = await db
    .select()
    .from(patients)
    .where(eq(patients.id, req.params.patientId))
    .limit(1);
  if (!pat) return res.status(404).json({ error: "Not found" });

  const provRows = await db
    .select({
      id: providers.id,
      name: users.name,
      credentials: providers.credentials,
      languages: providers.languages,
      culturalBackgrounds: providers.culturalBackgrounds,
      specializations: providers.specializations,
    })
    .from(providers)
    .innerJoin(users, eq(users.id, providers.userId))
    .where(eq(providers.practiceId, u.practiceId));

  const ranked = provRows
    .map((p) => {
      let score = 0;
      const pLangs = pat.languages ?? [];
      const langOverlap = p.languages.filter((l) => pLangs.includes(l)).length;
      score += langOverlap * 30;
      if (
        pat.culturalIdentity &&
        p.culturalBackgrounds.some((b) =>
          b.toLowerCase().includes(pat.culturalIdentity!.toLowerCase()) ||
          pat.culturalIdentity!.toLowerCase().includes(b.toLowerCase()),
        )
      )
        score += 50;
      if (p.specializations.length > 0) score += 10;
      return { ...p, matchScore: Math.min(100, score) };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
  res.json(ranked);
});

export default router;
