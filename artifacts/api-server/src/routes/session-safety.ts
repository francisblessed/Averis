import { Router } from "express";
import { requireAuth } from "../lib/auth";
import { db } from "@workspace/db";
import { sessionSafetyEvents, patients } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

// POST /patients/:id/safety-event — log a Step-0 safety check failure
router.post("/patients/:id/safety-event", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const patientId = req.params.id;
  const { flaggedItems, clinicalDecision, sessionContinued, sessionId } = req.body;

  if (!Array.isArray(flaggedItems) || flaggedItems.length === 0)
    return res.status(400).json({ error: "flaggedItems required" });
  if (!clinicalDecision?.trim())
    return res.status(400).json({ error: "clinicalDecision required" });

  const [event] = await db
    .insert(sessionSafetyEvents)
    .values({
      sessionId: sessionId ?? null,
      patientId,
      providerId: u.id,
      practiceId: u.practiceId ?? null,
      flaggedItems: flaggedItems as any,
      clinicalDecision: clinicalDecision.trim(),
      sessionContinued: !!sessionContinued,
    })
    .returning();

  // Always set safetyEventFlag on the patient record
  await db.execute(
    sql`UPDATE patients SET safety_event_flag = true WHERE id = ${patientId}`
  );

  return res.json({ id: event.id, ok: true });
});

// GET /patients/:id/safety-events — provider view of all safety events for this patient
router.get("/patients/:id/safety-events", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const patientId = req.params.id;

  const events = await db.execute(
    sql`SELECT sse.*, u.name as provider_name
        FROM session_safety_events sse
        LEFT JOIN users u ON u.id = sse.provider_id
        WHERE sse.patient_id = ${patientId}
        ORDER BY sse.created_at DESC
        LIMIT 50`
  );

  return res.json({ events: events.rows });
});

// PATCH /patients/:id/safety-flag — admin/provider can clear a safety event flag
router.patch("/patients/:id/safety-flag", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const patientId = req.params.id;
  const { flagged } = req.body;

  await db
    .update(patients)
    .set({ safetyEventFlag: !!flagged })
    .where(eq(patients.id, patientId));

  return res.json({ ok: true });
});

export default router;
