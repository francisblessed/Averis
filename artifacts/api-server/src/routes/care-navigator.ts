import { Router } from "express";
import { requireAuth, requireRole } from "../lib/auth";
import { db } from "@workspace/db";
import {
  careNavigatorProfiles, careCoordinationNotes, careNavigatorAssignments,
  patients,
} from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();

// ── Helpers ───────────────────────────────────────────────────────────────────
async function getNavigatorProfile(userId: string) {
  const rows = await db.execute(
    sql`SELECT * FROM care_navigator_profiles WHERE user_id = ${userId} AND status = 'active' LIMIT 1`
  );
  return (rows.rows[0] as any) ?? null;
}

async function getAssignedPatientIds(navigatorUserId: string): Promise<string[]> {
  const rows = await db.execute(
    sql`SELECT patient_id FROM care_navigator_assignments WHERE navigator_id = ${navigatorUserId} AND status = 'active'`
  );
  return rows.rows.map((r: any) => r.patient_id as string);
}

// ── GET /care-navigator/dashboard ─────────────────────────────────────────────
router.get("/care-navigator/dashboard", requireAuth, requireRole("care_navigator"), async (req, res) => {
  const u = (req as any).user;
  const nav = await getNavigatorProfile(u.id);
  const patientIds = await getAssignedPatientIds(u.id);

  if (patientIds.length === 0) {
    return res.json({ patients: [], todaysTasks: [], alerts: [], nav });
  }

  // Load patient summaries
  const patientList: any[] = [];
  for (const pid of patientIds) {
    const rows = await db.execute(
      sql`SELECT p.id, u.name, p.pronouns, p.cultural_identity, p.languages, p.assigned_provider_id,
             (SELECT completed_at FROM patient_history_forms WHERE patient_id = p.id AND status = 'completed' LIMIT 1) as history_completed_at,
             (SELECT created_at FROM care_coordination_notes WHERE patient_id = p.id AND navigator_id = ${u.id} ORDER BY created_at DESC LIMIT 1) as last_contact
          FROM patients p JOIN users u ON u.id = p.user_id
          WHERE p.id = ${pid} LIMIT 1`
    );
    if (rows.rows[0]) patientList.push(rows.rows[0]);
  }

  // Alerts: patients not contacted in 7+ days
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const alerts = patientList.filter((p: any) =>
    !p.last_contact || new Date(p.last_contact) < new Date(sevenDaysAgo)
  ).map((p: any) => ({
    patientId: p.id,
    patientName: p.name,
    message: !p.last_contact
      ? "No contact logged yet"
      : `Last contact ${Math.floor((Date.now() - new Date(p.last_contact).getTime()) / 86400000)} days ago`,
  }));

  // Today's tasks: upcoming appointments within 48 hours
  const todaysTasks: any[] = [];
  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 3600000);
  for (const pid of patientIds) {
    const apptRows = await db.execute(
      sql`SELECT id, scheduled_for, reason FROM appointments
          WHERE patient_id = ${pid}
            AND scheduled_for >= NOW()
            AND scheduled_for <= NOW() + INTERVAL '48 hours'
          ORDER BY scheduled_for LIMIT 2`
    );
    for (const appt of apptRows.rows) {
      const p = patientList.find((x: any) => x.id === pid);
      if (p) todaysTasks.push({ type: "appointment", patientId: pid, patientName: p.name, data: appt });
    }
    // Wellness Rx follow-ups needed
    const rxRows = await db.execute(
      sql`SELECT id, service_type, domain, issued_date, valid_days FROM wellness_rx
          WHERE patient_id = ${pid} AND status = 'follow_up_needed' LIMIT 2`
    );
    for (const rx of rxRows.rows) {
      const p = patientList.find((x: any) => x.id === pid);
      if (p) todaysTasks.push({ type: "rx_followup", patientId: pid, patientName: p.name, data: rx });
    }
  }

  return res.json({ patients: patientList, todaysTasks, alerts, nav });
});

// ── GET /care-navigator/patients — my assigned patient list ───────────────────
router.get("/care-navigator/patients", requireAuth, requireRole("care_navigator"), async (req, res) => {
  const u = (req as any).user;
  const patientIds = await getAssignedPatientIds(u.id);
  if (!patientIds.length) return res.json([]);

  const patientList: any[] = [];
  for (const pid of patientIds) {
    const rows = await db.execute(
      sql`SELECT p.id, u.name, p.pronouns, p.cultural_identity, p.languages, p.assigned_provider_id,
             (SELECT completed_at FROM patient_history_forms WHERE patient_id = p.id AND status = 'completed' LIMIT 1) as history_completed_at,
             (SELECT created_at FROM care_coordination_notes WHERE patient_id = p.id AND navigator_id = ${u.id} ORDER BY created_at DESC LIMIT 1) as last_contact
          FROM patients p JOIN users u ON u.id = p.user_id
          WHERE p.id = ${pid} LIMIT 1`
    );
    if (rows.rows[0]) patientList.push(rows.rows[0]);
  }
  return res.json(patientList);
});

// ── GET /care-navigator/patients/:id — per-patient coordination view ──────────
router.get("/care-navigator/patients/:id", requireAuth, requireRole("care_navigator", "provider", "admin"), async (req, res) => {
  const u = (req as any).user;
  const pid = req.params.id;

  // Verify access for care navigators
  if (u.role === "care_navigator") {
    const assigned = await getAssignedPatientIds(u.id);
    if (!assigned.includes(pid)) return res.status(403).json({ error: "Not assigned to this patient" });
  }

  const patRows = await db.execute(
    sql`SELECT p.*, u.name, u.email FROM patients p JOIN users u ON u.id = p.user_id WHERE p.id = ${pid} LIMIT 1`
  );
  if (!patRows.rows[0]) return res.status(404).json({ error: "Patient not found" });

  // Care plan (read-only)
  const carePlanRows = await db.execute(
    sql`SELECT id, clinical_goals, movement_plan, nutrition_goals, spirit_grounding, support_network, updated_at
        FROM care_plans WHERE patient_id = ${pid} LIMIT 1`
  );

  // Active Wellness Rx
  const rxRows = await db.execute(
    sql`SELECT id, domain, service_type, rationale, instructions, valid_days, issued_date, status
        FROM wellness_rx WHERE patient_id = ${pid} AND status IN ('active','follow_up_needed')
        ORDER BY issued_date DESC LIMIT 5`
  );

  // Appointments
  const apptRows = await db.execute(
    sql`SELECT id, scheduled_for, reason FROM appointments
        WHERE patient_id = ${pid} ORDER BY scheduled_for DESC LIMIT 10`
  );

  // Patient history form summary
  const historyRows = await db.execute(
    sql`SELECT status, completed_at, reason_for_visit, treatment_goals FROM patient_history_forms
        WHERE patient_id = ${pid} LIMIT 1`
  );

  // Messages for this patient
  const msgRows = await db.execute(
    sql`SELECT m.id, m.body, m.created_at, u.name as sender_name, u.role as sender_role
        FROM messages m JOIN users u ON u.id = m.from_user_id
        WHERE m.patient_id = ${pid} ORDER BY m.created_at DESC LIMIT 20`
  );

  // Coordination notes for this patient
  const noteRows = await db.execute(
    sql`SELECT cn.*, u.name as navigator_name, u2.name as supervisor_name
        FROM care_coordination_notes cn
        JOIN users u ON u.id = cn.navigator_id
        LEFT JOIN users u2 ON u2.id = cn.supervising_provider_id
        WHERE cn.patient_id = ${pid} ORDER BY cn.created_at DESC LIMIT 30`
  );

  return res.json({
    patient: patRows.rows[0],
    carePlan: (carePlanRows.rows[0] as any) ?? null,
    activeRx: rxRows.rows,
    appointments: apptRows.rows,
    history: (historyRows.rows[0] as any) ?? null,
    messages: msgRows.rows,
    coordinationNotes: noteRows.rows,
  });
});

// ── GET /care-navigator/patients/:id/notes ────────────────────────────────────
router.get("/care-navigator/patients/:id/notes", requireAuth, requireRole("care_navigator", "provider", "admin"), async (req, res) => {
  const rows = await db.execute(
    sql`SELECT cn.*, u.name as navigator_name, u2.name as supervisor_name
        FROM care_coordination_notes cn
        JOIN users u ON u.id = cn.navigator_id
        LEFT JOIN users u2 ON u2.id = cn.supervising_provider_id
        WHERE cn.patient_id = ${req.params.id}
        ORDER BY cn.created_at DESC`
  );
  return res.json(rows.rows);
});

// ── POST /care-navigator/patients/:id/notes — create a coordination note ──────
router.post("/care-navigator/patients/:id/notes", requireAuth, requireRole("care_navigator"), async (req, res) => {
  const u = (req as any).user;
  const pid = req.params.id;

  // Verify assignment
  const assigned = await getAssignedPatientIds(u.id);
  if (!assigned.includes(pid)) return res.status(403).json({ error: "Not assigned to this patient" });

  const nav = await getNavigatorProfile(u.id);
  const { noteType, content, contactMethod, contactOutcome } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: "Content required" });

  const [note] = await db.insert(careCoordinationNotes).values({
    patientId: pid,
    navigatorId: u.id,
    supervisingProviderId: nav?.supervising_provider_id ?? null,
    noteType: noteType ?? "coordination_note",
    content: content.trim(),
    contactMethod: contactMethod ?? null,
    contactOutcome: contactOutcome ?? null,
  }).returning();

  return res.json(note);
});

// ── POST /care-navigator/patients/:id/contact-log ─────────────────────────────
router.post("/care-navigator/patients/:id/contact-log", requireAuth, requireRole("care_navigator"), async (req, res) => {
  const u = (req as any).user;
  const pid = req.params.id;

  const assigned = await getAssignedPatientIds(u.id);
  if (!assigned.includes(pid)) return res.status(403).json({ error: "Not assigned to this patient" });

  const nav = await getNavigatorProfile(u.id);
  const { contactMethod, contactOutcome, notes } = req.body;
  if (!contactMethod) return res.status(400).json({ error: "Contact method required" });

  const content = notes?.trim() || `Contact logged via ${contactMethod}. Outcome: ${contactOutcome ?? "not specified"}.`;

  const [note] = await db.insert(careCoordinationNotes).values({
    patientId: pid,
    navigatorId: u.id,
    supervisingProviderId: nav?.supervising_provider_id ?? null,
    noteType: "contact_log",
    content,
    contactMethod,
    contactOutcome: contactOutcome ?? null,
  }).returning();

  return res.json(note);
});

// ── Admin: GET /care-navigator/navigators ─────────────────────────────────────
router.get("/care-navigator/navigators", requireAuth, requireRole("admin"), async (req, res) => {
  const rows = await db.execute(
    sql`SELECT cn.*, u.name, u.email FROM care_navigator_profiles cn JOIN users u ON u.id = cn.user_id`
  );
  return res.json(rows.rows);
});

// ── Admin: POST /care-navigator/assign ───────────────────────────────────────
router.post("/care-navigator/assign", requireAuth, requireRole("admin", "provider"), async (req, res) => {
  const u = (req as any).user;
  const { patientId, navigatorId } = req.body;
  if (!patientId || !navigatorId) return res.status(400).json({ error: "patientId and navigatorId required" });

  // Deactivate existing assignment for this patient+navigator
  await db.execute(
    sql`UPDATE care_navigator_assignments SET status = 'inactive'
        WHERE patient_id = ${patientId} AND navigator_id = ${navigatorId}`
  );

  const [assignment] = await db.insert(careNavigatorAssignments).values({
    patientId,
    navigatorId,
    assignedByProviderId: u.id,
    status: "active",
  }).returning();

  return res.json(assignment);
});

// ── POST /care-navigator/register — admin creates a care navigator user ────────
router.post("/care-navigator/register", requireAuth, requireRole("admin"), async (req, res) => {
  const u = (req as any).user;
  const { name, email, password, supervisingProviderId, licenseType, organization } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "name, email, and password required" });

  const { hashPassword, signToken } = await import("../lib/auth");

  const existingRows = await db.execute(sql`SELECT id FROM users WHERE email = ${email.toLowerCase()} LIMIT 1`);
  if (existingRows.rows[0]) return res.status(409).json({ error: "Email already in use" });

  const passwordHash = await hashPassword(password);
  const newUserRows = await db.execute(
    sql`INSERT INTO users (email, password_hash, name, role, practice_id)
        VALUES (${email.toLowerCase()}, ${passwordHash}, ${name}, 'care_navigator', ${u.practiceId})
        RETURNING *`
  );
  const newUser = newUserRows.rows[0] as any;

  await db.insert(careNavigatorProfiles).values({
    userId: newUser.id,
    supervisingProviderId: supervisingProviderId ?? null,
    licenseType: licenseType ?? null,
    organization: organization ?? null,
    status: "active",
  });

  const token = signToken(newUser);
  return res.json({ user: { id: newUser.id, name: newUser.name, email: newUser.email, role: "care_navigator" }, token });
});

export default router;
