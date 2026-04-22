import { Router, type IRouter } from "express";
import {
  db,
  wellnessCheckins,
  wellnessRx,
  sessions,
  patients,
  users,
  providers,
} from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import PDFDocument from "pdfkit";
import { requireAuth, requireRole } from "../lib/auth";
import { getProviderForUser } from "../lib/scope";

const router: IRouter = Router();

// === Wellness Check-In ===
router.post("/wellness-checkins", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const prov = u.role === "provider" ? await getProviderForUser(u) : null;
  if (u.role === "provider" && !prov) return res.status(403).json({ error: "Not a provider" });
  const {
    patientId,
    mindScore,
    bodyScore,
    nutritionScore,
    spiritScore,
    communityScore,
    mindNotes,
    bodyNotes,
    nutritionNotes,
    spiritNotes,
    communityNotes,
    isDraft,
    providerId: explicitProviderId,
  } = req.body ?? {};
  const [pat] = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
  if (!pat) return res.status(404).json({ error: "Patient not found" });
  const providerId = prov?.id ?? explicitProviderId ?? pat.assignedProviderId;
  if (!providerId) return res.status(400).json({ error: "No provider context" });
  const [row] = await db
    .insert(wellnessCheckins)
    .values({
      patientId,
      providerId,
      practiceId: pat.practiceId,
      mindScore,
      bodyScore,
      nutritionScore,
      spiritScore,
      communityScore,
      mindNotes,
      bodyNotes,
      nutritionNotes,
      spiritNotes,
      communityNotes,
      isDraft: !!isDraft,
    })
    .returning();
  res.json(row);
});

router.get("/wellness-checkins", requireAuth, async (req, res) => {
  const u = req.user!;
  const patientId = req.query.patientId as string | undefined;
  if (!patientId) return res.status(400).json({ error: "patientId required" });
  const list = await db
    .select()
    .from(wellnessCheckins)
    .where(eq(wellnessCheckins.patientId, patientId))
    .orderBy(desc(wellnessCheckins.visitDate));
  res.json(list);
  void u;
});

// === Wellness Rx ===
router.post("/wellness-rx", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const prov = u.role === "provider" ? await getProviderForUser(u) : null;
  const { patientId, domain, serviceType, rationale, instructions, validDays, providerId: explicitProviderId } = req.body ?? {};
  const [pat] = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
  if (!pat) return res.status(404).json({ error: "Patient not found" });
  const providerId = prov?.id ?? explicitProviderId ?? pat.assignedProviderId;
  if (!providerId) return res.status(400).json({ error: "No provider context" });
  const [row] = await db
    .insert(wellnessRx)
    .values({
      patientId,
      providerId,
      practiceId: pat.practiceId,
      domain,
      serviceType,
      rationale,
      instructions: instructions ?? "",
      validDays: validDays ?? 30,
      status: "active",
    })
    .returning();
  res.json(row);
});

router.put("/wellness-rx/:id", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const { status } = req.body ?? {};
  const [row] = await db
    .update(wellnessRx)
    .set({ status })
    .where(eq(wellnessRx.id, req.params.id))
    .returning();
  res.json(row);
});

router.get("/wellness-rx/:id/pdf", requireAuth, async (req, res) => {
  const [rx] = await db.select().from(wellnessRx).where(eq(wellnessRx.id, req.params.id)).limit(1);
  if (!rx) return res.status(404).json({ error: "Not found" });
  const [pat] = await db.select().from(patients).where(eq(patients.id, rx.patientId)).limit(1);
  const [patUser] = pat ? await db.select().from(users).where(eq(users.id, pat.userId)).limit(1) : [null];
  const provRow = await db
    .select({ name: users.name, credentials: providers.credentials })
    .from(providers)
    .innerJoin(users, eq(users.id, providers.userId))
    .where(eq(providers.id, rx.providerId))
    .limit(1);
  const prov = provRow[0];
  const issued = new Date(rx.issuedDate);
  const expires = new Date(issued.getTime() + rx.validDays * 86400000);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="wellness-rx-${rx.id.slice(0, 8)}.pdf"`);

  const doc = new PDFDocument({ size: "LETTER", margin: 0 });
  doc.pipe(res);

  // Navy header bar
  doc.rect(0, 0, 612, 90).fill("#0A1628");
  doc.fillColor("#FFFFFF").fontSize(22).font("Helvetica-Bold").text("Kel Health & Wellness", 48, 22);
  doc.fillColor("#00B4A0").fontSize(11).font("Helvetica").text("WELLNESS PRESCRIPTION", 48, 52);
  // Teal accent bar
  doc.rect(0, 90, 612, 4).fill("#00B4A0");
  doc.moveDown(0.5);

  doc.fillColor("#0A1628").fontSize(10).font("Helvetica").y;
  const bodyTop = 114;
  doc.y = bodyTop;
  doc.x = 48;
  doc.text(`Issue date: ${issued.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, 48);
  doc.text(`Valid for: ${rx.validDays} days  ·  Expires: ${expires.toLocaleDateString("en-US")}`, 48);
  doc.text(`Rx ID: ${rx.id}`, 48);
  doc.moveDown();

  const L = 48;
  const W = 516;

  const section = (label: string, value: string) => {
    doc.fontSize(9).font("Helvetica-Bold").fillColor("#8DA0B0").text(label, L, doc.y, { width: W });
    doc.fontSize(11).font("Helvetica").fillColor("#0A1628").text(value, L, doc.y, { width: W });
    doc.moveDown(0.8);
  };

  section("PATIENT", patUser?.name ?? "Unknown");
  section("PROVIDER", `${prov?.name ?? "Unknown"}${prov?.credentials ? `, ${prov.credentials}` : ""}`);
  section("DOMAIN", rx.domain);
  section("RECOMMENDED SERVICE", rx.serviceType);
  section("CLINICAL RATIONALE", rx.rationale);
  if (rx.instructions) section("INSTRUCTIONS FOR PATIENT", rx.instructions);

  doc.moveDown(2);
  doc.strokeColor("#8DA0B0").lineWidth(0.5).moveTo(L, doc.y).lineTo(280, doc.y).stroke();
  doc.fontSize(9).font("Helvetica").fillColor("#8DA0B0").text("Provider signature", L, doc.y + 5);

  doc.fontSize(8).fillColor("#8DA0B0").text(
    "This Wellness Prescription is part of the patient's clinical Care Plan. Please present this document to the receiving wellness partner.",
    L, 710, { width: W, align: "center" },
  );
  doc.end();
});

// === Sessions ===
router.post("/sessions", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const prov = u.role === "provider" ? await getProviderForUser(u) : null;
  const { patientId, stepsCompleted, clinicalNotes, durationMinutes, checkinId, providerId: explicitProviderId } = req.body ?? {};
  const [pat] = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
  if (!pat) return res.status(404).json({ error: "Patient not found" });
  const providerId = prov?.id ?? explicitProviderId ?? pat.assignedProviderId;
  if (!providerId) return res.status(400).json({ error: "No provider context" });
  const required = ["step1", "step3", "step4"];
  if (!required.every((k) => stepsCompleted?.[k])) {
    return res.status(400).json({ error: "Steps 1, 3, and 4 are required" });
  }
  const [row] = await db
    .insert(sessions)
    .values({
      patientId,
      providerId,
      practiceId: pat.practiceId,
      stepsCompleted,
      clinicalNotes: clinicalNotes ?? "",
      durationMinutes,
      checkinId: checkinId ?? null,
    })
    .returning();
  res.json(row);
});

router.get("/sessions", requireAuth, async (req, res) => {
  const patientId = req.query.patientId as string | undefined;
  if (!patientId) return res.status(400).json({ error: "patientId required" });
  const list = await db
    .select()
    .from(sessions)
    .where(eq(sessions.patientId, patientId))
    .orderBy(desc(sessions.sessionDate));
  res.json(list);
});

export default router;
