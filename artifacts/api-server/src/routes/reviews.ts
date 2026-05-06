import { Router, type IRouter } from "express";
import {
  db, providerReviews, patients, users, marketplaceProviders,
  wellnessVisits, marketplacePatientSelections,
} from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

// ── GET /reviews/pending-visits — patient: visits 24h+ old needing review ────
router.get("/reviews/pending-visits", requireAuth, requireRole("patient"), async (req, res) => {
  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const cutoffDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const visits = await db
    .select()
    .from(wellnessVisits)
    .where(eq(wellnessVisits.patientId, patient.id))
    .orderBy(desc(wellnessVisits.visitedAt))
    .limit(20);

  const eligible = visits.filter((v) => {
    const t = new Date(v.visitedAt).getTime();
    return t < cutoffDate.getTime() && t > thirtyDaysAgo.getTime();
  });

  const reviewedRows = await db
    .select({ visitId: providerReviews.visitId })
    .from(providerReviews)
    .where(eq(providerReviews.patientId, patient.id));
  const reviewedVisitIds = new Set(reviewedRows.map((r) => r.visitId).filter(Boolean));

  const pending = eligible.filter((v) => !reviewedVisitIds.has(v.id));

  const selections = await db
    .select({
      id: marketplaceProviders.id,
      displayName: marketplaceProviders.displayName,
      providerType: marketplaceProviders.providerType,
      headshot: marketplaceProviders.headshot,
    })
    .from(marketplacePatientSelections)
    .innerJoin(
      marketplaceProviders,
      eq(marketplaceProviders.id, marketplacePatientSelections.marketplaceProviderId),
    )
    .where(
      and(
        eq(marketplacePatientSelections.patientId, patient.id),
        eq(marketplacePatientSelections.status, "accepted"),
      ),
    );

  return res.json({ pendingVisits: pending.slice(0, 3), marketplaceProviders: selections });
});

// ── POST /provider-reviews — patient submits review ──────────────────────────
router.post("/provider-reviews", requireAuth, requireRole("patient"), async (req, res) => {
  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const {
    marketplaceProviderId, visitId, overallRating, culturalRating,
    wouldRecommend, whatWentWell, suggestions, isPublic, isAnonymous,
  } = req.body ?? {};

  if (!marketplaceProviderId || overallRating == null || culturalRating == null || wouldRecommend == null) {
    return res.status(400).json({ error: "marketplaceProviderId, overallRating, culturalRating, wouldRecommend required" });
  }
  if (overallRating < 1 || overallRating > 5 || culturalRating < 1 || culturalRating > 5) {
    return res.status(400).json({ error: "Ratings must be 1–5" });
  }

  const [mp] = await db
    .select({ id: marketplaceProviders.id })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.id, marketplaceProviderId))
    .limit(1);
  if (!mp) return res.status(404).json({ error: "Provider not found" });

  const [review] = await db
    .insert(providerReviews)
    .values({
      patientId: patient.id,
      marketplaceProviderId,
      visitId: visitId ?? null,
      overallRating,
      culturalRating,
      wouldRecommend: !!wouldRecommend,
      whatWentWell: whatWentWell ?? null,
      suggestions: suggestions ?? null,
      isPublic: !!isPublic,
      isAnonymous: isAnonymous !== false,
      adminStatus: "approved",
    })
    .returning();

  return res.json(review);
});

// NOTE: GET /marketplace/providers/:id/reviews is handled by marketplace.ts router
// which is registered first. That handler has been updated to merge both review tables.

// ── GET /provider-reviews/mine — marketplace provider sees theirs ─────────────
router.get("/provider-reviews/mine", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [mp] = await db
    .select({ id: marketplaceProviders.id })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!mp) return res.status(404).json({ error: "Provider not found" });

  const rows = await db
    .select({
      id: providerReviews.id,
      overallRating: providerReviews.overallRating,
      culturalRating: providerReviews.culturalRating,
      wouldRecommend: providerReviews.wouldRecommend,
      whatWentWell: providerReviews.whatWentWell,
      suggestions: providerReviews.suggestions,
      isPublic: providerReviews.isPublic,
      isAnonymous: providerReviews.isAnonymous,
      isFlagged: providerReviews.isFlagged,
      flagReason: providerReviews.flagReason,
      adminStatus: providerReviews.adminStatus,
      providerResponse: providerReviews.providerResponse,
      createdAt: providerReviews.createdAt,
      reviewerName: users.name,
    })
    .from(providerReviews)
    .innerJoin(patients, eq(patients.id, providerReviews.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .where(eq(providerReviews.marketplaceProviderId, mp.id))
    .orderBy(desc(providerReviews.createdAt));

  return res.json(rows.map((r) => ({ ...r, reviewerName: r.isAnonymous ? null : r.reviewerName })));
});

// ── PATCH /provider-reviews/:id/respond — provider responds ──────────────────
router.patch("/provider-reviews/:id/respond", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [mp] = await db
    .select({ id: marketplaceProviders.id })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!mp) return res.status(404).json({ error: "Provider not found" });

  const { response } = req.body ?? {};
  if (!response?.trim()) return res.status(400).json({ error: "response required" });

  const [existing] = await db
    .select({ id: providerReviews.id })
    .from(providerReviews)
    .where(and(eq(providerReviews.id, req.params.id), eq(providerReviews.marketplaceProviderId, mp.id)))
    .limit(1);
  if (!existing) return res.status(404).json({ error: "Review not found" });

  const [updated] = await db
    .update(providerReviews)
    .set({ providerResponse: response.trim() })
    .where(eq(providerReviews.id, req.params.id))
    .returning();

  return res.json(updated);
});

// ── PATCH /provider-reviews/:id/flag — patient flags a review ────────────────
router.patch("/provider-reviews/:id/flag", requireAuth, requireRole("patient"), async (req, res) => {
  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const { flagReason } = req.body ?? {};
  if (!flagReason?.trim()) return res.status(400).json({ error: "flagReason required" });

  const [existing] = await db
    .select({ id: providerReviews.id })
    .from(providerReviews)
    .where(and(eq(providerReviews.id, req.params.id), eq(providerReviews.patientId, patient.id)))
    .limit(1);
  if (!existing) return res.status(404).json({ error: "Review not found" });

  const [updated] = await db
    .update(providerReviews)
    .set({ isFlagged: true, flagReason: flagReason.trim(), adminStatus: "under_review" })
    .where(eq(providerReviews.id, req.params.id))
    .returning();

  return res.json(updated);
});

// ── GET /provider-reviews/admin/flagged — admin sees flagged reviews ──────────
router.get("/provider-reviews/admin/flagged", requireAuth, requireRole("admin"), async (req, res) => {
  const rows = await db
    .select({
      id: providerReviews.id,
      overallRating: providerReviews.overallRating,
      culturalRating: providerReviews.culturalRating,
      wouldRecommend: providerReviews.wouldRecommend,
      whatWentWell: providerReviews.whatWentWell,
      isFlagged: providerReviews.isFlagged,
      flagReason: providerReviews.flagReason,
      adminStatus: providerReviews.adminStatus,
      createdAt: providerReviews.createdAt,
      reviewerName: users.name,
      providerName: marketplaceProviders.displayName,
    })
    .from(providerReviews)
    .innerJoin(patients, eq(patients.id, providerReviews.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .innerJoin(marketplaceProviders, eq(marketplaceProviders.id, providerReviews.marketplaceProviderId))
    .where(eq(providerReviews.isFlagged, true))
    .orderBy(desc(providerReviews.createdAt));

  return res.json(rows);
});

// ── PATCH /provider-reviews/:id/admin-status — admin moderates ───────────────
router.patch("/provider-reviews/:id/admin-status", requireAuth, requireRole("admin"), async (req, res) => {
  const { status } = req.body ?? {};
  if (!["approved", "removed", "under_review"].includes(status)) {
    return res.status(400).json({ error: "status must be approved, removed, or under_review" });
  }

  const [updated] = await db
    .update(providerReviews)
    .set({ adminStatus: status })
    .where(eq(providerReviews.id, req.params.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Review not found" });
  return res.json(updated);
});

export default router;
