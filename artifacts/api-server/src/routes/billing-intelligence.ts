import { Router, type IRouter } from "express";
import {
  db, patients, sessions, providers, wellnessCheckins, wellnessRx,
  sessionBilling, careManagementLog, tmsTracker,
} from "@workspace/db";
import { eq, and, desc, gte, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getProviderForUser } from "../lib/scope";

const router: IRouter = Router();

// ─── CPT Code Suggester ────────────────────────────────────────────────────────

interface BillingContext {
  isInitialVisit: boolean;
  domainsUpdated: number;
  wellnessRxIssued: boolean;
  culturalStressorsDocumented: boolean;
  riskLevel: "low" | "moderate" | "high";
  sessionDurationMinutes: number;
  isTelehealth: boolean;
  cocmEnrolled: boolean;
  cocmMonthCount: number;
  tmsSessionsCompleted: number;
  hasTherapyContent: boolean;
  hasMedManagement: boolean;
  minScoreBelow60: number;
}

interface CptSuggestion {
  primaryCode: string;
  reason: string;
  addonCodes: { code: string; reason: string }[];
  modifiers: string[];
  placeOfService: string;
  estimatedReimbursement: number;
}

const REIMBURSEMENT: Record<string, number> = {
  "90792": 28000,
  "99213": 9000,
  "99214": 14000,
  "99215": 20000,
  "90833": 6000,
  "99492": 24000,
  "99493": 18000,
  "99484": 6000,
  "90867": 25000,
  "90868": 15000,
};

function suggestCpt(ctx: BillingContext): CptSuggestion {
  let primaryCode: string;
  let reason: string;
  const addonCodes: { code: string; reason: string }[] = [];
  const modifiers: string[] = [];
  const placeOfService = ctx.isTelehealth ? "10" : "11";

  if (ctx.isTelehealth) {
    modifiers.push("95");
  }

  // CoCM billing takes precedence
  if (ctx.cocmEnrolled) {
    if (ctx.cocmMonthCount === 1) {
      primaryCode = "99492";
      reason = "Initial month of Collaborative Care Management (CoCM) — patient newly enrolled.";
    } else {
      primaryCode = "99493";
      reason = "Subsequent month of Collaborative Care Management (CoCM).";
    }
  } else if (ctx.isInitialVisit) {
    primaryCode = "90792";
    reason = "Initial psychiatric evaluation — first visit with this patient.";
  } else {
    // Complexity-based follow-up selection
    const isComplex =
      ctx.minScoreBelow60 >= 3 ||
      ctx.riskLevel === "high" ||
      ctx.sessionDurationMinutes >= 40;

    const isModerate =
      ctx.domainsUpdated >= 2 ||
      ctx.wellnessRxIssued ||
      ctx.culturalStressorsDocumented;

    if (isComplex) {
      primaryCode = "99215";
      const reasons: string[] = [];
      if (ctx.minScoreBelow60 >= 3) reasons.push(`${ctx.minScoreBelow60} domains below 60`);
      if (ctx.riskLevel === "high") reasons.push("high risk level");
      if (ctx.sessionDurationMinutes >= 40) reasons.push(`${ctx.sessionDurationMinutes}-min session`);
      reason = `Complex follow-up (${reasons.join(", ")}).`;
    } else if (isModerate) {
      primaryCode = "99214";
      const reasons: string[] = [];
      if (ctx.domainsUpdated >= 2) reasons.push(`${ctx.domainsUpdated} domains updated`);
      if (ctx.wellnessRxIssued) reasons.push("Wellness Rx issued");
      if (ctx.culturalStressorsDocumented) reasons.push("cultural stressors documented");
      reason = `Moderate follow-up (${reasons.join(", ")}).`;
    } else {
      primaryCode = "99213";
      reason = "Routine follow-up — single domain, no new problems.";
    }
  }

  // Add-on codes
  if (ctx.hasTherapyContent && ctx.hasMedManagement) {
    addonCodes.push({ code: "+90833", reason: "Therapy add-on to E&M (psychotherapy performed alongside medication management)." });
  }

  if (primaryCode === "99215" || (ctx.sessionDurationMinutes >= 20 && !ctx.cocmEnrolled)) {
    addonCodes.push({ code: "99484", reason: "Care management time ≥20 min — add to monthly billing summary." });
  }

  // TMS
  if (ctx.tmsSessionsCompleted === 1) {
    addonCodes.push({ code: "90867", reason: "TMS: First treatment session (initial motor threshold determination)." });
  } else if (ctx.tmsSessionsCompleted > 1) {
    addonCodes.push({ code: "90868", reason: `TMS: Subsequent treatment session (session ${ctx.tmsSessionsCompleted}).` });
  }

  const reimbursementBase = REIMBURSEMENT[primaryCode] ?? 0;
  const addonReimbursement = addonCodes.reduce((s, a) => s + (REIMBURSEMENT[a.code.replace("+", "")] ?? 0), 0);

  return {
    primaryCode,
    reason,
    addonCodes,
    modifiers,
    placeOfService,
    estimatedReimbursement: reimbursementBase + addonReimbursement,
  };
}

// POST /billing/suggest — generate CPT suggestion for a session
router.post("/billing/suggest", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const {
    patientId,
    sessionId,
    scores,
    isTelehealth = true,
    wellnessRxIssued = false,
    culturalStressorsDocumented = false,
    hasTherapyContent = false,
    hasMedManagement = false,
    sessionDurationMinutes = 30,
  } = req.body ?? {};

  if (!patientId) return res.status(400).json({ error: "patientId required" });

  const [pat] = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
  if (!pat) return res.status(404).json({ error: "Patient not found" });

  // Determine if initial visit
  const sessionCount = await db
    .select({ cnt: sql<number>`COUNT(*)::int` })
    .from(sessions)
    .where(eq(sessions.patientId, patientId))
    .then((r) => Number(r[0]?.cnt ?? 0));

  const isInitialVisit = sessionCount <= 1;

  // Get latest scores if not provided
  let domainScores: Record<string, number> = scores ?? {};
  if (!scores) {
    const [latest] = await db.select().from(wellnessCheckins)
      .where(eq(wellnessCheckins.patientId, patientId))
      .orderBy(desc(wellnessCheckins.visitDate))
      .limit(1);
    if (latest) {
      domainScores = {
        Mind: latest.mindScore ?? 50,
        Body: latest.bodyScore ?? 50,
        Nutrition: latest.nutritionScore ?? 50,
        Spirit: latest.spiritScore ?? 50,
        Community: latest.communityScore ?? 50,
      };
    }
  }

  const domainsBelow60 = Object.values(domainScores).filter((s) => s < 60).length;
  const domainsUpdatedCount = Object.values(domainScores).filter((s) => s > 0).length;

  // Check CoCM enrollment
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const [cmlRow] = await db.select().from(careManagementLog)
    .where(and(eq(careManagementLog.patientId, patientId),
      sql`${careManagementLog.month} = ${month}`,
      sql`${careManagementLog.year} = ${year}`))
    .limit(1);

  const cocmEnrolled = cmlRow?.cocmEnrolled ?? false;

  // Count CoCM months
  const cocmMonths = cocmEnrolled
    ? await db.select({ cnt: sql<number>`COUNT(DISTINCT (month::text || '-' || year::text))::int` })
        .from(careManagementLog)
        .where(and(eq(careManagementLog.patientId, patientId), eq(careManagementLog.cocmEnrolled, true)))
        .then((r) => Number(r[0]?.cnt ?? 1))
    : 0;

  // TMS tracking
  const [tms] = await db.select().from(tmsTracker).where(eq(tmsTracker.patientId, patientId)).limit(1);
  const tmsSessionsCompleted = tms?.sessionsCompleted ?? 0;

  const ctx: BillingContext = {
    isInitialVisit,
    domainsUpdated: domainsUpdatedCount,
    wellnessRxIssued,
    culturalStressorsDocumented,
    riskLevel: (pat.riskLevel as "low" | "moderate" | "high") ?? "low",
    sessionDurationMinutes,
    isTelehealth,
    cocmEnrolled,
    cocmMonthCount: cocmMonths,
    tmsSessionsCompleted,
    hasTherapyContent,
    hasMedManagement,
    minScoreBelow60: domainsBelow60,
  };

  const suggestion = suggestCpt(ctx);
  res.json({ suggestion, context: ctx, sessionId });
});

// POST /billing/record — save provider's billing decision after session
router.post("/billing/record", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const {
    sessionId, patientId, primaryCptCode, addonCptCodes = [], icd10Codes = [],
    modifiers = [], placeOfService, suggestedCode, providerAcceptedSuggestion,
    estimatedReimbursement, isTelehealth, isInitialVisit, domainsUpdated,
    wellnessRxIssued, culturalStressorsDocumented, sessionDurationMinutes,
    riskLevel, cocmEnrolled,
  } = req.body ?? {};

  if (!patientId) return res.status(400).json({ error: "patientId required" });

  const prov = u.role === "provider" ? await getProviderForUser(u) : null;
  const providerId = prov?.id;
  if (!providerId && u.role === "provider") return res.status(403).json({ error: "Provider not found" });

  const [pat] = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
  if (!pat) return res.status(404).json({ error: "Patient not found" });

  const [row] = await db.insert(sessionBilling).values({
    sessionId: sessionId ?? null,
    patientId,
    providerId: providerId ?? pat.assignedProviderId ?? u.id,
    primaryCptCode,
    addonCptCodes,
    icd10Codes,
    modifiers,
    placeOfService: placeOfService ?? "02",
    suggestedCode,
    providerAcceptedSuggestion: providerAcceptedSuggestion ?? null,
    estimatedReimbursement: estimatedReimbursement ?? null,
    isTelehealth: isTelehealth ?? true,
    isInitialVisit: isInitialVisit ?? false,
    domainsUpdated: domainsUpdated ?? 0,
    wellnessRxIssued: wellnessRxIssued ?? false,
    culturalStressorsDocumented: culturalStressorsDocumented ?? false,
    riskLevel: riskLevel ?? null,
    cocmEnrolled: cocmEnrolled ?? false,
    sessionDurationMinutes: sessionDurationMinutes ?? null,
  }).returning();

  res.status(201).json(row);
});

// GET /billing/records — list billing records for a patient or provider
router.get("/billing/records", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const patientId = req.query.patientId as string | undefined;
  if (!patientId) return res.status(400).json({ error: "patientId required" });
  const records = await db.select().from(sessionBilling)
    .where(eq(sessionBilling.patientId, patientId))
    .orderBy(desc(sessionBilling.createdAt))
    .limit(50);
  res.json(records);
});

// GET /admin/billing/flags — monthly billing flags for admin dashboard
router.get("/admin/billing/flags", requireAuth, requireRole("admin"), async (req, res) => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  // Patients with 20+ care management minutes this month (99484)
  const cmgRows = await db
    .select({
      patientId: careManagementLog.patientId,
      totalMinutes: sql<number>`SUM(${careManagementLog.minutes})::int`,
      cocmEnrolled: careManagementLog.cocmEnrolled,
    })
    .from(careManagementLog)
    .where(and(
      sql`${careManagementLog.month} = ${month}`,
      sql`${careManagementLog.year} = ${year}`,
    ))
    .groupBy(careManagementLog.patientId, careManagementLog.cocmEnrolled);

  const flags99484 = cmgRows.filter((r) => r.totalMinutes >= 20 && !r.cocmEnrolled).map((r) => ({
    flag: "99484",
    patientId: r.patientId,
    totalMinutes: r.totalMinutes,
    message: `${r.totalMinutes} min of care management — add 99484 to billing`,
  }));

  const flags99493 = cmgRows.filter((r) => r.cocmEnrolled).map((r) => ({
    flag: "99493",
    patientId: r.patientId,
    message: "CoCM patient — verify 99493 billed for this month",
  }));

  // TMS patients needing code switch
  const tmsRows = await db.select().from(tmsTracker).where(
    sql`${tmsTracker.sessionsCompleted} > 1 AND ${tmsTracker.currentCptCode} = '90867'`
  );
  const flagsTms = tmsRows.map((r) => ({
    flag: "TMS_CODE_SWITCH",
    patientId: r.patientId,
    sessions: r.sessionsCompleted,
    message: `TMS: ${r.sessionsCompleted} sessions completed — switch to 90868`,
  }));

  res.json({
    month,
    year,
    flags: [...flags99484, ...flags99493, ...flagsTms],
    summary: {
      total99484Eligible: flags99484.length,
      total99493Eligible: flags99493.length,
      totalTmsSwitchNeeded: flagsTms.length,
    },
  });
});

// POST /care-management/log — log care management minutes
router.post("/care-management/log", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const { patientId, activityType, minutes, cocmEnrolled = false } = req.body ?? {};
  if (!patientId || !activityType || !minutes) return res.status(400).json({ error: "patientId, activityType, minutes required" });

  const prov = u.role === "provider" ? await getProviderForUser(u) : null;
  const [pat] = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
  if (!pat) return res.status(404).json({ error: "Patient not found" });

  const now = new Date();
  const [row] = await db.insert(careManagementLog).values({
    patientId,
    providerId: prov?.id ?? pat.assignedProviderId ?? u.id,
    activityType,
    minutes: Number(minutes),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    cocmEnrolled,
  }).returning();

  res.status(201).json(row);
});

export default router;
