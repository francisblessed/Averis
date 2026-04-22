import { Router, type IRouter } from "express";
import {
  db, users, patients, marketplaceProviders, marketplaceProviderPhotos,
  marketplacePatientSelections,
} from "@workspace/db";
import { eq, and, ilike, or, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

// ── GET /marketplace/me — marketplace provider fetches own profile ─────────────
router.get("/marketplace/me", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  const photos = await db
    .select()
    .from(marketplaceProviderPhotos)
    .where(eq(marketplaceProviderPhotos.marketplaceProviderId, profile.id));

  return res.json({ ...profile, photos });
});

// ── PUT /marketplace/onboarding — save draft (any step) ──────────────────────
router.put("/marketplace/onboarding", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [existing] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!existing) return res.status(404).json({ error: "Profile not found" });

  const allowedFields = [
    "accountType", "legalName", "displayName", "providerType", "licenseNumber",
    "issuingOrganization", "statesOfPractice", "npiNumber", "yearsInPractice",
    "practiceLocation", "showAddress", "practiceAddress",
    "culturalIdentities", "languagesSpoken", "faithTraditions", "communitiesServed",
    "culturalCompetencyTraining", "hasLivedExperience", "livedExperienceDescription",
    "servicesOffered", "specializations", "ageGroupsServed", "sessionFormats",
    "avgSessionLength", "feeRange", "insuranceAccepted", "acceptsWellnessRx",
    "bio", "whyIDoThis", "culturalApproach", "headshot", "onboardingStep",
  ];
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  for (const f of allowedFields) {
    if (req.body[f] !== undefined) patch[f] = req.body[f];
  }

  const [updated] = await db
    .update(marketplaceProviders)
    .set(patch as any)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .returning();

  return res.json(updated);
});

// ── POST /marketplace/submit — submit for verification ───────────────────────
router.post("/marketplace/submit", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!profile) return res.status(404).json({ error: "Profile not found" });
  if (!profile.displayName || !profile.providerType || !profile.languagesSpoken?.length) {
    return res.status(400).json({ error: "Please complete all required fields before submitting." });
  }
  const [updated] = await db
    .update(marketplaceProviders)
    .set({ status: "pending", submittedAt: new Date(), onboardingStep: 5, updatedAt: new Date() })
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .returning();
  return res.json(updated);
});

// ── GET /marketplace/providers — browse (patients + all authed users) ─────────
router.get("/marketplace/providers", requireAuth, async (req, res) => {
  const { type, language, specialization, format, acceptsWellnessRx, search } = req.query as Record<string, string>;

  let rows = await db
    .select({
      id: marketplaceProviders.id,
      displayName: marketplaceProviders.displayName,
      providerType: marketplaceProviders.providerType,
      languagesSpoken: marketplaceProviders.languagesSpoken,
      communitiesServed: marketplaceProviders.communitiesServed,
      culturalIdentities: marketplaceProviders.culturalIdentities,
      faithTraditions: marketplaceProviders.faithTraditions,
      specializations: marketplaceProviders.specializations,
      servicesOffered: marketplaceProviders.servicesOffered,
      ageGroupsServed: marketplaceProviders.ageGroupsServed,
      sessionFormats: marketplaceProviders.sessionFormats,
      feeRange: marketplaceProviders.feeRange,
      insuranceAccepted: marketplaceProviders.insuranceAccepted,
      acceptsWellnessRx: marketplaceProviders.acceptsWellnessRx,
      practiceLocation: marketplaceProviders.practiceLocation,
      headshot: marketplaceProviders.headshot,
      bio: marketplaceProviders.bio,
      yearsInPractice: marketplaceProviders.yearsInPractice,
      status: marketplaceProviders.status,
      verifiedAt: marketplaceProviders.verifiedAt,
    })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.status, "verified"));

  // Client-side filters (simple for now, SQL-side for scale)
  if (type) rows = rows.filter((r) => r.providerType === type);
  if (language) rows = rows.filter((r) => r.languagesSpoken.includes(language));
  if (specialization) rows = rows.filter((r) => r.specializations.includes(specialization));
  if (format) rows = rows.filter((r) => r.sessionFormats.includes(format));
  if (acceptsWellnessRx === "true") rows = rows.filter((r) => r.acceptsWellnessRx);
  if (search) {
    const q = search.toLowerCase();
    rows = rows.filter((r) =>
      r.displayName.toLowerCase().includes(q) ||
      r.providerType.toLowerCase().includes(q) ||
      (r.bio ?? "").toLowerCase().includes(q) ||
      r.specializations.some((s) => s.toLowerCase().includes(q)),
    );
  }

  // If patient, mark which ones they've selected
  let selectedIds: string[] = [];
  if (req.user!.role === "patient") {
    const patient = await getPatientForUser(req.user!);
    if (patient) {
      const sels = await db
        .select({ marketplaceProviderId: marketplacePatientSelections.marketplaceProviderId })
        .from(marketplacePatientSelections)
        .where(eq(marketplacePatientSelections.patientId, patient.id));
      selectedIds = sels.map((s) => s.marketplaceProviderId);
    }
  }

  return res.json(rows.map((r) => ({ ...r, isSelected: selectedIds.includes(r.id) })));
});

// ── GET /marketplace/providers/:id — single provider detail ───────────────────
router.get("/marketplace/providers/:id", requireAuth, async (req, res) => {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.id, req.params.id))
    .limit(1);

  if (!profile) return res.status(404).json({ error: "Provider not found" });
  if (profile.status !== "verified" && req.user!.role !== "admin") {
    return res.status(404).json({ error: "Provider not found" });
  }

  const photos = await db
    .select()
    .from(marketplaceProviderPhotos)
    .where(eq(marketplaceProviderPhotos.marketplaceProviderId, profile.id));

  let isSelected = false;
  if (req.user!.role === "patient") {
    const patient = await getPatientForUser(req.user!);
    if (patient) {
      const [sel] = await db
        .select()
        .from(marketplacePatientSelections)
        .where(and(
          eq(marketplacePatientSelections.patientId, patient.id),
          eq(marketplacePatientSelections.marketplaceProviderId, profile.id),
        ))
        .limit(1);
      isSelected = !!sel;
    }
  }

  return res.json({ ...profile, photos, isSelected });
});

// ── POST /marketplace/select/:id — patient connects with provider ─────────────
router.post("/marketplace/select/:id", requireAuth, requireRole("patient"), async (req, res) => {
  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const [provider] = await db
    .select()
    .from(marketplaceProviders)
    .where(and(eq(marketplaceProviders.id, req.params.id), eq(marketplaceProviders.status, "verified")))
    .limit(1);
  if (!provider) return res.status(404).json({ error: "Provider not found" });

  const [existing] = await db
    .select()
    .from(marketplacePatientSelections)
    .where(and(
      eq(marketplacePatientSelections.patientId, patient.id),
      eq(marketplacePatientSelections.marketplaceProviderId, provider.id),
    ))
    .limit(1);
  if (existing) return res.status(409).json({ error: "Already connected" });

  await db.insert(marketplacePatientSelections).values({
    patientId: patient.id,
    marketplaceProviderId: provider.id,
  });
  return res.json({ ok: true });
});

// ── DELETE /marketplace/select/:id — patient disconnects ─────────────────────
router.delete("/marketplace/select/:id", requireAuth, requireRole("patient"), async (req, res) => {
  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  await db
    .delete(marketplacePatientSelections)
    .where(and(
      eq(marketplacePatientSelections.patientId, patient.id),
      eq(marketplacePatientSelections.marketplaceProviderId, req.params.id),
    ));
  return res.json({ ok: true });
});

// ── GET /marketplace/my-patients — marketplace provider's connected patients ──
router.get("/marketplace/my-patients", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  const sels = await db
    .select({
      id: marketplacePatientSelections.id,
      patientId: marketplacePatientSelections.patientId,
      createdAt: marketplacePatientSelections.createdAt,
      name: users.name,
      email: users.email,
    })
    .from(marketplacePatientSelections)
    .innerJoin(patients, eq(patients.id, marketplacePatientSelections.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .where(eq(marketplacePatientSelections.marketplaceProviderId, profile.id));

  return res.json(sels);
});

// ── GET /marketplace/admin/queue — admin verification queue ───────────────────
router.get("/marketplace/admin/queue", requireAuth, requireRole("admin"), async (req, res) => {
  const rows = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.status, "pending"))
    .orderBy(marketplaceProviders.submittedAt);

  const withEmails = await Promise.all(rows.map(async (r) => {
    const [u] = await db.select({ email: users.email }).from(users).where(eq(users.id, r.userId)).limit(1);
    return { ...r, email: u?.email };
  }));

  return res.json(withEmails);
});

// ── PUT /marketplace/admin/:id/status — admin verifies/rejects ────────────────
router.put("/marketplace/admin/:id/status", requireAuth, requireRole("admin"), async (req, res) => {
  const { status, verificationNotes } = req.body ?? {};
  if (!["verified", "rejected", "under_review"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  const [updated] = await db
    .update(marketplaceProviders)
    .set({
      status,
      verificationNotes: verificationNotes ?? null,
      verifiedAt: status === "verified" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(marketplaceProviders.id, req.params.id))
    .returning();
  return res.json(updated);
});

export default router;
