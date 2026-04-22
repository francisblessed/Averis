import { Router } from "express";
import { db, patientJournal, patients } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router = Router();

router.get("/journal", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });

    const entries = await db
      .select()
      .from(patientJournal)
      .where(eq(patientJournal.patientId, pat.id))
      .orderBy(desc(patientJournal.createdAt));

    res.json(entries);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/journal", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });

    const { title, content, moodTag, domainTag } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "Content required" });

    const [entry] = await db
      .insert(patientJournal)
      .values({
        patientId: pat.id,
        title: title?.trim() ?? "",
        content: content.trim(),
        moodTag: Math.min(5, Math.max(1, Number(moodTag) || 3)),
        domainTag: domainTag ?? "Mind",
      })
      .returning();

    res.status(201).json(entry);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.put("/journal/:id", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });

    const { title, content, moodTag, domainTag, isShared, sharedWithProviderId } = req.body;

    const [updated] = await db
      .update(patientJournal)
      .set({
        ...(title !== undefined && { title: title.trim() }),
        ...(content !== undefined && { content: content.trim() }),
        ...(moodTag !== undefined && { moodTag: Math.min(5, Math.max(1, Number(moodTag))) }),
        ...(domainTag !== undefined && { domainTag }),
        ...(isShared !== undefined && { isShared }),
        ...(sharedWithProviderId !== undefined && { sharedWithProviderId }),
      })
      .where(
        and(
          eq(patientJournal.id, req.params.id),
          eq(patientJournal.patientId, pat.id)
        )
      )
      .returning();

    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.delete("/journal/:id", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });

    await db
      .delete(patientJournal)
      .where(
        and(
          eq(patientJournal.id, req.params.id),
          eq(patientJournal.patientId, pat.id)
        )
      );
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/journal/:id/reflect", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });

    const { content, domainTag } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "Reflection content required" });

    const [entry] = await db
      .insert(patientJournal)
      .values({
        patientId: pat.id,
        title: req.body.title ?? "Daily Reflection",
        content: content.trim(),
        moodTag: 3,
        domainTag: domainTag ?? "Spirit",
      })
      .returning();

    res.status(201).json(entry);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
