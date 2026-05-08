import { Router, type IRouter } from "express";
import { db, wellnessVisits, patients, wellnessCheckins, patientJournal, patientSavedContent } from "@workspace/db";
import { eq, desc, gte, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const VISIT_DOMAIN_MAP: Record<string, string> = {
  "Therapy Session":               "Mind",
  "Medical / Clinical Visit":      "Body",
  "Gym / Fitness Session":         "Body",
  "Yoga / Pilates Class":          "Body",
  "Nutritionist Appointment":      "Nutrition",
  "Community Group Meeting":       "Community",
  "Spiritual Practice":            "Spirit",
  "Meditation / Mindfulness":      "Mind",
  "Acupuncture / Alternative Care": "Body",
  "Support Group":                 "Community",
};

const router: IRouter = Router();

router.get("/patients/:id/visits", requireAuth, async (req, res) => {
  const u = req.user!;
  const { id } = req.params;

  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me || me.id !== id) return res.status(403).json({ error: "Forbidden" });
  } else if (u.role === "admin" || u.role === "provider") {
    const [pat] = await db
      .select({ practiceId: patients.practiceId })
      .from(patients).where(eq(patients.id, id)).limit(1);
    if (!pat || pat.practiceId !== u.practiceId) return res.status(403).json({ error: "Forbidden" });
  } else {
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

  let congratsMessage: string | null = null;
  const domain = VISIT_DOMAIN_MAP[visitType] ?? null;
  if (domain) {
    const [lastCheckin] = await db
      .select()
      .from(wellnessCheckins)
      .where(eq(wellnessCheckins.patientId, patientRow.id))
      .orderBy(desc(wellnessCheckins.visitDate))
      .limit(1);
    if (lastCheckin) {
      const DOMAIN_SCORE: Record<string, number> = {
        Mind: lastCheckin.mindScore, Body: lastCheckin.bodyScore,
        Nutrition: lastCheckin.nutritionScore, Spirit: lastCheckin.spiritScore,
        Community: lastCheckin.communityScore,
      };
      const score = DOMAIN_SCORE[domain];
      if (score !== undefined && score < 60) {
        congratsMessage = `Great work — you're actively working on your ${domain} wellness. Your provider will see this at your next visit.`;
      }
    }
  }

  res.status(201).json({ ...visit, congratsMessage });
});

router.get("/patients/:id/engagement", requireAuth, async (req, res) => {
  const u = req.user!;
  const { id } = req.params;

  if (u.role === "patient") {
    const me = await getPatientForUser(u);
    if (!me || me.id !== id) return res.status(403).json({ error: "Forbidden" });
  } else if (u.role === "admin" || u.role === "provider") {
    const [pat] = await db
      .select({ practiceId: patients.practiceId })
      .from(patients).where(eq(patients.id, id)).limit(1);
    if (!pat || pat.practiceId !== u.practiceId) return res.status(403).json({ error: "Forbidden" });
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const [visits, journalEntries, savedItems] = await Promise.all([
    db.select({ id: wellnessVisits.id, visitType: wellnessVisits.visitType })
      .from(wellnessVisits)
      .where(and(eq(wellnessVisits.patientId, id), gte(wellnessVisits.visitedAt, startOfMonth))),
    db.select({ id: patientJournal.id })
      .from(patientJournal)
      .where(and(eq(patientJournal.patientId, id), gte(patientJournal.createdAt, startOfMonth))),
    db.select({ id: patientSavedContent.contentId })
      .from(patientSavedContent)
      .where(and(eq(patientSavedContent.patientId, id), gte(patientSavedContent.savedAt, startOfWeek))),
  ]);

  const visitsThisMonth = visits.length;
  const journalThisMonth = journalEntries.length;
  const savedThisWeek = savedItems.length;

  const raw = (visitsThisMonth * 10) + (journalThisMonth * 5) + (savedThisWeek * 3);
  const score = Math.min(100, raw);

  let label: string;
  let color: "green" | "yellow" | "red";
  if (score >= 70) { label = "Highly Engaged"; color = "green"; }
  else if (score >= 40) { label = "Moderately Engaged"; color = "yellow"; }
  else { label = "Low Engagement"; color = "red"; }

  const domainCounts: Record<string, number> = {};
  for (const v of visits) {
    const d = VISIT_DOMAIN_MAP[v.visitType] ?? "Other";
    domainCounts[d] = (domainCounts[d] ?? 0) + 1;
  }

  res.json({
    score,
    label,
    color,
    visitsThisMonth,
    journalThisMonth,
    savedThisWeek,
    domainBreakdown: domainCounts,
  });
});

router.get("/wellness/highlights", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Forbidden" });

  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const [weekVisits, weekJournal, weekSaved] = await Promise.all([
    db.select({ visitType: wellnessVisits.visitType })
      .from(wellnessVisits)
      .where(and(eq(wellnessVisits.patientId, me.id), gte(wellnessVisits.visitedAt, startOfWeek))),
    db.select({ id: patientJournal.id })
      .from(patientJournal)
      .where(and(eq(patientJournal.patientId, me.id), gte(patientJournal.createdAt, startOfWeek))),
    db.select({ id: patientSavedContent.contentId })
      .from(patientSavedContent)
      .where(and(eq(patientSavedContent.patientId, me.id), gte(patientSavedContent.savedAt, startOfWeek))),
  ]);

  const domainCounts: Record<string, number> = {};
  for (const v of weekVisits) {
    const d = VISIT_DOMAIN_MAP[v.visitType] ?? "Other";
    domainCounts[d] = (domainCounts[d] ?? 0) + 1;
  }
  const topDomain = Object.entries(domainCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  res.json({
    weekStart: startOfWeek.toISOString(),
    visits: weekVisits.length,
    journalEntries: weekJournal.length,
    savedContent: weekSaved.length,
    topDomain,
    domainBreakdown: domainCounts,
  });
});

export default router;
