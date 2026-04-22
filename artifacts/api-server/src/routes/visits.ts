import { Router, type IRouter } from "express";
import { db, wellnessVisits, patients } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

router.get("/patients/:id/visits", requireAuth, async (req, res) => {
  const u = req.user!;
  const { id } = req.params;

  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me || me.id !== id) return res.status(403).json({ error: "Forbidden" });
  } else if (u.role !== "admin" && u.role !== "provider") {
    return res.status(403).json({ error: "Forbidden" });
  }

  const visits = await db
    .select()
    .from(wellnessVisits)
    .where(eq(wellnessVisits.patientId, id))
    .orderBy(desc(wellnessVisits.visitedAt));

  res.json(visits);
});

router.post("/patients/:id/visits", requireAuth, async (req, res) => {
  const u = req.user!;
  const { id } = req.params;

  let patientRow: { id: string; practiceId: string } | null = null;

  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me || me.id !== id) return res.status(403).json({ error: "Forbidden" });
    patientRow = me;
  } else if (u.role === "admin" || u.role === "provider") {
    const [p] = await db
      .select({ id: patients.id, practiceId: patients.practiceId })
      .from(patients)
      .where(eq(patients.id, id))
      .limit(1);
    if (!p) return res.status(404).json({ error: "Patient not found" });
    patientRow = p;
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }

  const { placeName, placeAddress, placeType, lat, lng, visitType, notes, visitedAt } = req.body;

  if (!placeName || !visitType) {
    return res.status(400).json({ error: "placeName and visitType are required" });
  }

  const [visit] = await db
    .insert(wellnessVisits)
    .values({
      patientId: patientRow.id,
      practiceId: patientRow.practiceId,
      placeName,
      placeAddress: placeAddress ?? "",
      placeType: placeType ?? "",
      lat: lat ? String(lat) : null,
      lng: lng ? String(lng) : null,
      visitType,
      notes: notes ?? "",
      visitedAt: visitedAt ? new Date(visitedAt) : new Date(),
    })
    .returning();

  res.status(201).json(visit);
});

export default router;
