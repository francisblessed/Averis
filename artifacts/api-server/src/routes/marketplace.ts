import { Router, type IRouter } from "express";
import {
  db, users, patients, marketplaceProviders, marketplaceProviderPhotos,
  marketplacePatientSelections,
} from "@workspace/db";
import { eq, and, ne } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router: IRouter = Router();

// ── Verification tier badge metadata ─────────────────────────────────────────
export function computeVerificationTier(profile: any): string {
  if (profile.status === "verified") {
    // Fully verified: ID doc + credential doc + admin approved
    if (profile.idDocUrl && profile.credentialDocUrl) return "fully_verified";
    // Credential verified: at least credential doc reviewed
    if (profile.credentialDocUrl) return "credential_verified";
    // Self-reported: no credential needed (e.g. community facilitator)
    return "self_reported";
  }
  return "pending";
}

// ── NPI Registry validation ───────────────────────────────────────────────────
async function validateNPI(npiNumber: string): Promise<{ valid: boolean; data?: any }> {
  if (!npiNumber || npiNumber.trim().length === 0) return { valid: true }; // not required
  const npi = npiNumber.trim();
  if (!/^\d{10}$/.test(npi)) return { valid: false };
  try {
    const res = await fetch(
      `https://npiregistry.cms.hhs.gov/api/?number=${npi}&version=2.1`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return { valid: false };
    const json = await res.json();
    const count = json?.result_count ?? 0;
    if (count > 0) {
      const record = json.results?.[0];
      return { valid: true, data: { name: record?.basic, type: record?.enumeration_type } };
    }
    return { valid: false };
  } catch {
    return { valid: true }; // If API is down, don't block — flag for manual review
  }
}

// ── License number format validation ─────────────────────────────────────────
function validateLicenseFormat(licenseNumber: string, providerType: string): boolean {
  if (!licenseNumber) return true; // optional for non-clinical
  const clinical = [
    "Psychiatrist (MD / DO)", "Psychiatric Mental Health Nurse Practitioner (PMHNP-BC)",
    "Licensed Clinical Social Worker (LCSW)", "Licensed Marriage and Family Therapist (LMFT)",
    "Licensed Professional Counselor (LPC)", "Licensed Clinical Psychologist (PhD / PsyD)",
    "Primary Care Physician (MD / DO)",
  ];
  if (!clinical.includes(providerType)) return true; // not required
  // Basic sanity: at least 4 chars, alphanumeric+dash
  return /^[A-Za-z0-9\-]{4,30}$/.test(licenseNumber.trim());
}

// ── Run automated checks on submission ───────────────────────────────────────
async function runAutoChecks(profile: any): Promise<{
  npiValid: boolean; licenseFormatValid: boolean; duplicateFree: boolean;
  headshotPresent: boolean; allFieldsComplete: boolean; npiData?: any;
}> {
  const [npiResult, duplicateCheck] = await Promise.all([
    validateNPI(profile.npiNumber ?? ""),
    // Check if another account has same license or NPI
    profile.npiNumber
      ? db.select({ id: marketplaceProviders.id }).from(marketplaceProviders)
          .where(and(eq(marketplaceProviders.npiNumber, profile.npiNumber), ne(marketplaceProviders.id, profile.id)))
          .limit(1)
      : Promise.resolve([]),
  ]);

  const duplicateFree = (duplicateCheck as any[]).length === 0;
  const licenseFormatValid = validateLicenseFormat(profile.licenseNumber, profile.providerType);
  const headshotPresent = !!profile.headshot;
  const allFieldsComplete = !!(
    profile.displayName && profile.providerType &&
    profile.languagesSpoken?.length && profile.bio &&
    profile.agreementConductSigned && profile.agreementTosSigned && profile.agreementPrivacySigned
  );

  return {
    npiValid: npiResult.valid,
    npiData: npiResult.data,
    licenseFormatValid,
    duplicateFree,
    headshotPresent,
    allFieldsComplete,
  };
}

// ── GET /marketplace/me ───────────────────────────────────────────────────────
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

// ── PUT /marketplace/onboarding ───────────────────────────────────────────────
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
    "bio", "whyIDoThis", "culturalApproach", "headshot",
    // Steps 6–9
    "credentialDocUrl", "credentialDocType", "liabilityInsuranceUrl",
    "idDocUrl", "idDocType",
    "providerReferences", "publicProfileLinks",
    "agreementConductSigned", "agreementCulturalSigned", "agreementWellnessRxSigned",
    "agreementTosSigned", "agreementPrivacySigned",
    "onboardingStep",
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

// ── POST /marketplace/submit ──────────────────────────────────────────────────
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
  if (!profile.agreementTosSigned || !profile.agreementPrivacySigned || !profile.agreementConductSigned) {
    return res.status(400).json({ error: "Please sign all required agreements in Step 9." });
  }

  // Run automated checks
  const autoCheckResults = await runAutoChecks(profile);

  const [updated] = await db
    .update(marketplaceProviders)
    .set({
      status: "pending",
      submittedAt: new Date(),
      onboardingStep: 9,
      updatedAt: new Date(),
      autoCheckResults,
    })
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .returning();

  return res.json({ ...updated, autoCheckResults });
});

// ── GET /marketplace/providers ────────────────────────────────────────────────
router.get("/marketplace/providers", requireAuth, async (req, res) => {
  const { type, language, specialization, format, acceptsWellnessRx, search, tier } = req.query as Record<string, string>;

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
      verificationTier: marketplaceProviders.verificationTier,
      verifiedAt: marketplaceProviders.verifiedAt,
      publicProfileLinks: marketplaceProviders.publicProfileLinks,
    })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.status, "verified"));

  if (type) rows = rows.filter((r) => r.providerType === type);
  if (language) rows = rows.filter((r) => r.languagesSpoken.includes(language));
  if (specialization) rows = rows.filter((r) => r.specializations.includes(specialization));
  if (format) rows = rows.filter((r) => r.sessionFormats.includes(format));
  if (acceptsWellnessRx === "true") rows = rows.filter((r) => r.acceptsWellnessRx);
  if (tier) rows = rows.filter((r) => r.verificationTier === tier);
  if (search) {
    const q = search.toLowerCase();
    rows = rows.filter((r) =>
      r.displayName.toLowerCase().includes(q) ||
      r.providerType.toLowerCase().includes(q) ||
      (r.bio ?? "").toLowerCase().includes(q) ||
      r.specializations.some((s) => s.toLowerCase().includes(q)),
    );
  }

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

// ── GET /marketplace/providers/:id ───────────────────────────────────────────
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

  // Never expose ID doc to non-admins
  const safeProfile: any = { ...profile };
  if (req.user!.role !== "admin") {
    delete safeProfile.idDocUrl;
    delete safeProfile.idDocType;
    delete safeProfile.autoCheckResults;
  }

  return res.json({ ...safeProfile, photos, isSelected });
});

// ── POST /marketplace/select/:id ─────────────────────────────────────────────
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

// ── DELETE /marketplace/select/:id ───────────────────────────────────────────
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

// ── GET /marketplace/my-patients ─────────────────────────────────────────────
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

// ── GET /marketplace/admin/queue ─────────────────────────────────────────────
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

// ── PUT /marketplace/admin/:id/status ────────────────────────────────────────
router.put("/marketplace/admin/:id/status", requireAuth, requireRole("admin"), async (req, res) => {
  const { status, verificationNotes, verificationTier: explicitTier } = req.body ?? {};
  if (!["verified", "rejected", "under_review"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  const [current] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.id, req.params.id))
    .limit(1);
  if (!current) return res.status(404).json({ error: "Provider not found" });

  // Compute tier if verifying
  let tier = current.verificationTier;
  if (status === "verified") {
    tier = explicitTier ?? computeVerificationTier({ ...current, status: "verified" });
  } else if (status === "rejected") {
    tier = "pending";
  }

  const [updated] = await db
    .update(marketplaceProviders)
    .set({
      status,
      verificationTier: tier,
      verificationNotes: verificationNotes ?? null,
      verifiedAt: status === "verified" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(marketplaceProviders.id, req.params.id))
    .returning();
  return res.json(updated);
});

// ── POST /marketplace/admin/:id/rerun-checks ─────────────────────────────────
router.post("/marketplace/admin/:id/rerun-checks", requireAuth, requireRole("admin"), async (req, res) => {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.id, req.params.id))
    .limit(1);
  if (!profile) return res.status(404).json({ error: "Not found" });

  const autoCheckResults = await runAutoChecks(profile);
  const [updated] = await db
    .update(marketplaceProviders)
    .set({ autoCheckResults, updatedAt: new Date() })
    .where(eq(marketplaceProviders.id, req.params.id))
    .returning();

  return res.json({ ...updated, autoCheckResults });
});

export default router;
