import { Router } from "express";
import { requireAuth } from "../lib/auth";
import { db } from "@workspace/db";
import {
  consentRecords,
  intakeScreenings,
  intakeAlerts,
  providerNotifications,
  patients,
  users,
} from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { getPatientForUser } from "../lib/scope";

const router = Router();

// ── Scoring helpers ───────────────────────────────────────────────────────────
function scoreColumbia(responses: boolean[]): { riskLevel: string; blocked: boolean } {
  const [q1, q2, q3, q4, q5, q6] = responses;
  if (q6 || q4 || q5) return { riskLevel: q6 ? "Recent Attempt" : "Active Ideation with Intent", blocked: true };
  if (q3) return { riskLevel: "Active Ideation without Plan", blocked: false };
  if (q1 || q2) return { riskLevel: "Passive Ideation", blocked: false };
  return { riskLevel: "No Ideation", blocked: false };
}

function scorePhq9(responses: number[]): { score: number; severity: string } {
  const score = responses.slice(0, 9).reduce((a, b) => a + b, 0);
  let severity = "Minimal";
  if (score >= 20) severity = "Severe";
  else if (score >= 15) severity = "Moderately Severe";
  else if (score >= 10) severity = "Moderate";
  else if (score >= 5) severity = "Mild";
  return { score, severity };
}

function scoreGad7(responses: number[]): { score: number; severity: string } {
  const score = responses.slice(0, 7).reduce((a, b) => a + b, 0);
  let severity = "Minimal";
  if (score >= 15) severity = "Severe";
  else if (score >= 10) severity = "Moderate";
  else if (score >= 5) severity = "Mild";
  return { score, severity };
}

// ── GET /intake/status ────────────────────────────────────────────────────────
router.get("/intake/status", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "patient") return res.json({ needsIntake: false });

  const patient = await getPatientForUser(u);
  if (!patient) return res.status(404).json({ error: "Patient record not found" });

  const pid = patient.id;

  const consents = await db.execute(
    sql`SELECT id FROM consent_records WHERE patient_id = ${pid} LIMIT 1`
  );
  const screenings = await db.execute(
    sql`SELECT * FROM intake_screenings WHERE patient_id = ${pid} ORDER BY completed_at DESC LIMIT 1`
  );

  const hasConsent = consents.rows.length > 0;
  const hasScreening = screenings.rows.length > 0;
  const screening = (screenings.rows[0] as any) ?? null;

  let canRetake = false;
  if (screening?.completed_at) {
    const daysSince = (Date.now() - new Date(screening.completed_at).getTime()) / (1000 * 60 * 60 * 24);
    canRetake = daysSince >= 7;
  }

  return res.json({
    hasConsent,
    hasScreening,
    needsIntake: !hasConsent || !hasScreening,
    canRetake,
    latestScreening: screening,
  });
});

// ── POST /intake/consent ──────────────────────────────────────────────────────
router.post("/intake/consent", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "patient") return res.status(403).json({ error: "Patients only" });

  const patient = await getPatientForUser(u);
  if (!patient) return res.status(404).json({ error: "Patient record not found" });

  const { signature, providerId } = req.body;
  if (!signature?.trim()) return res.status(400).json({ error: "Signature required" });

  const ip =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ??
    req.socket.remoteAddress ??
    null;

  const [record] = await db
    .insert(consentRecords)
    .values({
      patientId: patient.id,
      providerId: providerId ?? null,
      patientSignature: signature.trim(),
      ipAddress: ip,
      formVersion: "1.0",
    })
    .returning();

  return res.json({ id: record.id, signedAt: record.signedAt });
});

// ── POST /intake/screening ────────────────────────────────────────────────────
router.post("/intake/screening", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "patient") return res.status(403).json({ error: "Patients only" });

  const patient = await getPatientForUser(u);
  if (!patient) return res.status(404).json({ error: "Patient record not found" });

  const { columbiaResponses, phq9Responses, gad7Responses, providerId, telehealthExclusionResponses } = req.body;

  if (!Array.isArray(columbiaResponses) || columbiaResponses.length < 6)
    return res.status(400).json({ error: "Columbia responses required (6 questions)" });
  if (!Array.isArray(phq9Responses) || phq9Responses.length < 9)
    return res.status(400).json({ error: "PHQ-9 responses required (9 questions)" });
  if (!Array.isArray(gad7Responses) || gad7Responses.length < 7)
    return res.status(400).json({ error: "GAD-7 responses required (7 questions)" });

  const columbia = scoreColumbia(columbiaResponses as boolean[]);
  const phq9 = scorePhq9(phq9Responses as number[]);
  const gad7 = scoreGad7(gad7Responses as number[]);

  // Telehealth exclusion: block if any of first 5 items are checked
  const exclusionItems: boolean[] = Array.isArray(telehealthExclusionResponses)
    ? telehealthExclusionResponses
    : [];
  const telehealthBlocked = exclusionItems.slice(0, 5).some(Boolean);

  const [screening] = await db
    .insert(intakeScreenings)
    .values({
      patientId: patient.id,
      providerId: providerId ?? null,
      columbiaResponses: columbiaResponses as any,
      columbiaRiskLevel: columbia.riskLevel,
      phq9Responses: phq9Responses as any,
      phq9Score: phq9.score,
      phq9Severity: phq9.severity,
      gad7Responses: gad7Responses as any,
      gad7Score: gad7.score,
      gad7Severity: gad7.severity,
      telehealthExclusionResponses: exclusionItems as any,
      telehealthBlocked,
    })
    .returning();

  // Determine alert level
  let alertLevel: string | null = null;
  let alertType = "";
  let alertMessage = "";

  if (columbia.blocked) {
    alertLevel = "crisis";
    alertType = "columbia_crisis";
    alertMessage = `Patient intake flagged CRISIS (${columbia.riskLevel}). Do NOT proceed — reach out immediately.`;
  } else if (columbia.riskLevel === "Active Ideation without Plan") {
    alertLevel = "urgent";
    alertType = "columbia_active_ideation";
    alertMessage = `Patient intake: Active Ideation without Plan. Requires provider review before session.`;
  } else if (columbia.riskLevel === "Passive Ideation") {
    alertLevel = "moderate";
    alertType = "columbia_passive_ideation";
    alertMessage = `Patient intake: Passive Ideation flagged. Provider should review before session.`;
  }

  if (phq9.severity === "Severe" || phq9.severity === "Moderately Severe") {
    alertLevel = alertLevel ?? (phq9.severity === "Severe" ? "urgent" : "moderate");
    alertType = alertType || `phq9_${phq9.severity.toLowerCase().replace(" ", "_")}`;
    alertMessage =
      alertMessage || `PHQ-9 score ${phq9.score} (${phq9.severity}) — urgent provider review recommended.`;
  }
  if (gad7.severity === "Severe") {
    alertLevel = alertLevel ?? "urgent";
    alertType = alertType || "gad7_severe";
    alertMessage =
      alertMessage || `GAD-7 score ${gad7.score} (Severe) — urgent provider review recommended.`;
  }

  if (alertLevel) {
    await db.insert(intakeAlerts).values({
      patientId: patient.id,
      providerId: providerId ?? null,
      alertType,
      alertLevel,
      message: alertMessage,
    });

    if (providerId && !columbia.blocked) {
      const nameRows = await db
        .select({ name: users.name })
        .from(patients)
        .innerJoin(users, eq(users.id, patients.userId))
        .where(eq(patients.id, patient.id))
        .limit(1);

      const firstName = nameRows[0]?.name?.split(" ")?.[0] ?? "Patient";

      await db.insert(providerNotifications).values({
        providerId,
        patientId: patient.id,
        type: columbia.riskLevel !== "No Ideation" ? "crisis_alert" : "milestone",
        message: alertMessage,
        patientFirstName: firstName,
      });
    }
  }

  return res.json({
    screeningId: screening.id,
    columbia: { riskLevel: columbia.riskLevel, blocked: columbia.blocked },
    phq9: { score: phq9.score, severity: phq9.severity },
    gad7: { score: gad7.score, severity: gad7.severity },
    blocked: columbia.blocked,
    telehealthBlocked,
    alertLevel,
  });
});

// ── GET /patients/:id/intake — provider view ─────────────────────────────────
router.get("/patients/:id/intake", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const pid = req.params.id;

  const screenings = await db.execute(
    sql`SELECT * FROM intake_screenings WHERE patient_id = ${pid} ORDER BY completed_at DESC LIMIT 1`
  );
  const consents = await db.execute(
    sql`SELECT * FROM consent_records WHERE patient_id = ${pid} ORDER BY signed_at DESC LIMIT 1`
  );

  return res.json({
    screening: (screenings.rows[0] as any) ?? null,
    consent: (consents.rows[0] as any) ?? null,
  });
});

// ── PUT /patients/:id/intake/review ──────────────────────────────────────────
router.put("/patients/:id/intake/review", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const pid = req.params.id;

  const screenings = await db.execute(
    sql`SELECT id FROM intake_screenings WHERE patient_id = ${pid} ORDER BY completed_at DESC LIMIT 1`
  );

  if (!screenings.rows[0]) return res.status(404).json({ error: "No screening found" });

  const screeningId = (screenings.rows[0] as any).id;

  await db.execute(
    sql`UPDATE intake_screenings SET reviewed_by_provider_id = ${u.id}, reviewed_at = NOW() WHERE id = ${screeningId}`
  );

  return res.json({ ok: true });
});

export default router;
