import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { requireAuth } from "../lib/auth";
import { db } from "@workspace/db";
import { externalClinicalNotes } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

const UPLOADS_DIR = path.join(process.cwd(), "uploads", "clinical-notes");
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, _file, cb) => {
    // Sanitize: rename to uuid.pdf — never store original filename
    const safeId = crypto.randomUUID();
    cb(null, `${safeId}.pdf`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Only PDF files are accepted"));
    }
    cb(null, true);
  },
});

const router = Router();

const MAX_UPLOADS_PER_PATIENT = 50;

// POST /patients/:id/external-notes — upload a PDF clinical note
router.post(
  "/patients/:id/external-notes",
  requireAuth,
  upload.single("file"),
  async (req, res) => {
    const u = (req as any).user;
    if (u.role !== "provider" && u.role !== "admin")
      return res.status(403).json({ error: "Providers only" });

    const patientId = req.params.id;
    const file = (req as any).file;

    if (!file) return res.status(400).json({ error: "PDF file required" });

    const { noteDate, noteType, briefSummary, ehrSource } = req.body;
    if (!noteDate) return res.status(400).json({ error: "noteDate required" });
    if (!noteType) return res.status(400).json({ error: "noteType required" });

    // Enforce 50-upload limit per patient
    const countResult = await db.execute(
      sql`SELECT COUNT(*) as cnt FROM external_clinical_notes WHERE patient_id = ${patientId} AND is_deleted = false`
    );
    const count = parseInt(String((countResult.rows[0] as any)?.cnt ?? 0), 10);
    if (count >= MAX_UPLOADS_PER_PATIENT) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ error: `Maximum ${MAX_UPLOADS_PER_PATIENT} uploads per patient reached` });
    }

    const [note] = await db
      .insert(externalClinicalNotes)
      .values({
        patientId,
        uploadedByProviderId: u.id,
        filePath: file.path,
        fileSize: file.size,
        noteDate,
        noteType,
        briefSummary: briefSummary?.slice(0, 250) ?? null,
        ehrSource: ehrSource ?? null,
      })
      .returning();

    return res.status(201).json({
      id: note.id,
      noteDate: note.noteDate,
      noteType: note.noteType,
      briefSummary: note.briefSummary,
      ehrSource: note.ehrSource,
      fileSize: note.fileSize,
      createdAt: note.createdAt,
    });
  }
);

// GET /patients/:id/external-notes — list uploaded notes for a patient
router.get("/patients/:id/external-notes", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const patientId = req.params.id;

  const notes = await db.execute(
    sql`SELECT ecn.id, ecn.note_date, ecn.note_type, ecn.brief_summary, ecn.ehr_source,
               ecn.file_size, ecn.created_at, u.name as uploaded_by_name
        FROM external_clinical_notes ecn
        LEFT JOIN users u ON u.id = ecn.uploaded_by_provider_id
        WHERE ecn.patient_id = ${patientId} AND ecn.is_deleted = false
        ORDER BY ecn.note_date DESC, ecn.created_at DESC`
  );

  return res.json({ notes: notes.rows });
});

// GET /external-notes/:id/download — serve the PDF
router.get("/external-notes/:id/download", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const notes = await db.execute(
    sql`SELECT * FROM external_clinical_notes WHERE id = ${req.params.id} AND is_deleted = false`
  );
  const note = notes.rows[0] as any;
  if (!note) return res.status(404).json({ error: "Note not found" });

  if (!fs.existsSync(note.file_path)) {
    return res.status(404).json({ error: "File not found on server" });
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="clinical-note-${note.id}.pdf"`);
  fs.createReadStream(note.file_path).pipe(res);
});

// DELETE /external-notes/:id — soft delete with required reason
router.delete("/external-notes/:id", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const { reason } = req.body;
  if (!reason?.trim()) return res.status(400).json({ error: "Deletion reason required" });

  const notes = await db.execute(
    sql`SELECT * FROM external_clinical_notes WHERE id = ${req.params.id} AND is_deleted = false`
  );
  const note = notes.rows[0] as any;
  if (!note) return res.status(404).json({ error: "Note not found" });

  await db.execute(
    sql`UPDATE external_clinical_notes
        SET is_deleted = true, deleted_by = ${u.id}, deleted_at = NOW(), deleted_reason = ${reason.trim()}
        WHERE id = ${req.params.id}`
  );

  return res.json({ ok: true });
});

export default router;
