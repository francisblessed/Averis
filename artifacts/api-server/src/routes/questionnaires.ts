import { Router, type IRouter } from "express";
import { db, clinicalQuestionnaires, patients, users } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

// ── MDQ scoring ───────────────────────────────────────────────────────────────
function scoreMDQ(responses: Record<string, any>) {
  const part1Keys = ["q1","q2","q3","q4","q5","q6","q7","q8","q9","q10","q11","q12","q13"];
  const part1Yes = part1Keys.filter((k) => responses[k] === "yes").length;
  const part2Yes = responses.part2 === "yes";
  const part3 = responses.part3 as string;
  const totalScore = part1Yes;
  const positiveScreen =
    part1Yes >= 7 && part2Yes && (part3 === "moderate" || part3 === "serious");
  const severityLevel = positiveScreen
    ? "Positive Screen — Probable Bipolar Disorder"
    : `Negative Screen (${part1Yes}/13 items endorsed)`;
  return { totalScore, positiveScreen, severityLevel };
}

// ── PCL-5 scoring ─────────────────────────────────────────────────────────────
function scorePCL5(responses: Record<string, any>) {
  const keys = Array.from({ length: 20 }, (_, i) => `q${i + 1}`);
  const totalScore = keys.reduce((sum, k) => sum + (Number(responses[k]) || 0), 0);
  const positiveScreen = totalScore >= 33;
  let severityLevel: string;
  if (totalScore < 33) severityLevel = `Below cutoff — PTSD unlikely (${totalScore}/80)`;
  else if (totalScore < 50) severityLevel = `Moderate — Probable PTSD (${totalScore}/80)`;
  else severityLevel = `Severe — Probable PTSD (${totalScore}/80)`;
  return { totalScore, positiveScreen, severityLevel };
}

// ── POST /patients/:id/questionnaires — provider sends ────────────────────────
router.post(
  "/patients/:id/questionnaires",
  requireAuth,
  requireRole("provider", "admin"),
  async (req, res) => {
    const u = req.user!;
    const { id: patientId } = req.params;
    const { questionnaireType } = req.body ?? {};

    if (!["MDQ", "PCL5"].includes(questionnaireType)) {
      return res.status(400).json({ error: "questionnaireType must be MDQ or PCL5" });
    }

    const [pat] = await db
      .select({ id: patients.id })
      .from(patients)
      .where(eq(patients.id, patientId))
      .limit(1);
    if (!pat) return res.status(404).json({ error: "Patient not found" });

    const [row] = await db
      .insert(clinicalQuestionnaires)
      .values({
        patientId,
        providerId: u.id,
        questionnaireType,
        status: "pending",
        administeredBy: u.name,
      })
      .returning();

    return res.json(row);
  },
);

// ── GET /patients/:id/questionnaires — provider views ────────────────────────
router.get(
  "/patients/:id/questionnaires",
  requireAuth,
  requireRole("provider", "admin"),
  async (req, res) => {
    const { id: patientId } = req.params;

    const rows = await db
      .select()
      .from(clinicalQuestionnaires)
      .where(eq(clinicalQuestionnaires.patientId, patientId))
      .orderBy(desc(clinicalQuestionnaires.administeredAt));

    return res.json(rows);
  },
);

// ── GET /assessments/pending — patient sees pending ───────────────────────────
router.get(
  "/assessments/pending",
  requireAuth,
  requireRole("patient"),
  async (req, res) => {
    const patient = await getPatientForUser(req.user!);
    if (!patient) return res.status(404).json({ error: "Patient not found" });

    const rows = await db
      .select()
      .from(clinicalQuestionnaires)
      .where(
        and(
          eq(clinicalQuestionnaires.patientId, patient.id),
          eq(clinicalQuestionnaires.status, "pending"),
        ),
      )
      .orderBy(desc(clinicalQuestionnaires.administeredAt));

    return res.json(rows);
  },
);

// ── GET /assessments — patient sees all ──────────────────────────────────────
router.get(
  "/assessments",
  requireAuth,
  requireRole("patient"),
  async (req, res) => {
    const patient = await getPatientForUser(req.user!);
    if (!patient) return res.status(404).json({ error: "Patient not found" });

    const rows = await db
      .select()
      .from(clinicalQuestionnaires)
      .where(eq(clinicalQuestionnaires.patientId, patient.id))
      .orderBy(desc(clinicalQuestionnaires.administeredAt));

    return res.json(rows);
  },
);

// ── POST /assessments/:id/respond — patient completes ────────────────────────
router.post(
  "/assessments/:id/respond",
  requireAuth,
  requireRole("patient"),
  async (req, res) => {
    const patient = await getPatientForUser(req.user!);
    if (!patient) return res.status(404).json({ error: "Patient not found" });

    const [q] = await db
      .select()
      .from(clinicalQuestionnaires)
      .where(
        and(
          eq(clinicalQuestionnaires.id, req.params.id),
          eq(clinicalQuestionnaires.patientId, patient.id),
        ),
      )
      .limit(1);
    if (!q) return res.status(404).json({ error: "Questionnaire not found" });
    if (q.status === "completed") return res.status(400).json({ error: "Already completed" });

    const { responses } = req.body ?? {};
    if (!responses || typeof responses !== "object") {
      return res.status(400).json({ error: "responses required" });
    }

    const scored =
      q.questionnaireType === "MDQ" ? scoreMDQ(responses) : scorePCL5(responses);

    const [updated] = await db
      .update(clinicalQuestionnaires)
      .set({
        responses,
        totalScore: scored.totalScore,
        severityLevel: scored.severityLevel,
        positiveScreen: scored.positiveScreen,
        status: "completed",
        completedAt: new Date(),
      })
      .where(eq(clinicalQuestionnaires.id, q.id))
      .returning();

    return res.json(updated);
  },
);

export default router;
