import { Router, type IRouter } from "express";
import {
  db, users, patients, marketplaceProviders, marketplaceProviderPhotos,
  marketplacePatientSelections, marketplaceProviderReviews, bookingRequests,
  providerReviews,
} from "@workspace/db";
import { eq, and, ne, avg, count, sql, desc } from "drizzle-orm";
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

// ── Cultural match score ──────────────────────────────────────────────────────
function computeCulturalMatchScore(patient: any, provider: any): number {
  if (!patient) return 0;
  let score = 0;
  const pLangs = (patient.languages ?? []).map((l: string) => l.toLowerCase());
  const pvLangs = (provider.languagesSpoken ?? []).map((l: string) => l.toLowerCase());
  const pComm  = (patient.communities ?? []).map((c: string) => c.toLowerCase());
  const pvComm = (provider.communitiesServed ?? []).map((c: string) => c.toLowerCase());

  const langOverlap = pLangs.filter((l: string) => pvLangs.includes(l)).length;
  const commOverlap = pComm.filter((c: string) => pvComm.some((pc: string) => pc.includes(c) || c.includes(pc))).length;

  if (pvLangs.includes("english")) score += 10;
  score += Math.min(langOverlap * 30, 40);
  score += Math.min(commOverlap * 25, 50);
  return Math.min(score, 100);
}

// ── Review aggregation helper ─────────────────────────────────────────────────
async function getReviewStats(providerId: string) {
  const [oldReviews, newReviews] = await Promise.all([
    db
      .select({
        overallRating: marketplaceProviderReviews.overallRating,
        culturalRating: marketplaceProviderReviews.culturalRating,
        wouldRecommend: marketplaceProviderReviews.wouldRecommend,
      })
      .from(marketplaceProviderReviews)
      .where(eq(marketplaceProviderReviews.marketplaceProviderId, providerId)),
    db
      .select({
        overallRating: providerReviews.overallRating,
        culturalRating: providerReviews.culturalRating,
        wouldRecommend: providerReviews.wouldRecommend,
      })
      .from(providerReviews)
      .where(
        and(
          eq(providerReviews.marketplaceProviderId, providerId),
          eq(providerReviews.adminStatus, "approved"),
        ),
      ),
  ]);

  const all = [...oldReviews, ...newReviews];
  if (all.length === 0) return { avgRating: null, avgCulturalRating: null, reviewCount: 0, pctRecommend: null };
  const avgRating = Math.round((all.reduce((s, r) => s + r.overallRating, 0) / all.length) * 10) / 10;
  const avgCulturalRating = Math.round((all.reduce((s, r) => s + r.culturalRating, 0) / all.length) * 10) / 10;
  const pctRecommend = Math.round((all.filter((r) => r.wouldRecommend).length / all.length) * 100);
  return { avgRating, avgCulturalRating, reviewCount: all.length, pctRecommend };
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

  // Fields whose values were reviewed by an admin during verification.
  // Changing any of these after approval invalidates the existing verification
  // and requires a fresh admin review before the verified badge is restored.
  const verificationSensitiveFields = new Set([
    "legalName", "displayName", "providerType", "licenseNumber",
    "issuingOrganization", "statesOfPractice", "npiNumber",
    "credentialDocUrl", "credentialDocType", "liabilityInsuranceUrl",
    "idDocUrl", "idDocType", "providerReferences",
  ]);

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  let touchesVerificationFields = false;

  for (const f of allowedFields) {
    if (req.body[f] !== undefined) {
      patch[f] = req.body[f];
      if (verificationSensitiveFields.has(f)) {
        // Only flag as changed if the new value actually differs from what is stored
        const existingValue = existing[f as keyof typeof existing];
        const newValue = req.body[f];
        if (JSON.stringify(existingValue) !== JSON.stringify(newValue)) {
          touchesVerificationFields = true;
        }
      }
    }
  }

  // If the provider is currently verified and is changing identity/credential
  // fields, revoke the verified status so the admin must re-review.
  if (existing.status === "verified" && touchesVerificationFields) {
    patch.status = "pending";
    patch.verificationTier = "pending";
    patch.verifiedAt = null;
    patch.submittedAt = new Date();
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
      availabilityStatus: marketplaceProviders.availabilityStatus,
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
  let patientData: any = null;
  if (req.user!.role === "patient") {
    const patient = await getPatientForUser(req.user!);
    if (patient) {
      const sels = await db
        .select({ marketplaceProviderId: marketplacePatientSelections.marketplaceProviderId })
        .from(marketplacePatientSelections)
        .where(eq(marketplacePatientSelections.patientId, patient.id));
      selectedIds = sels.map((s) => s.marketplaceProviderId);
      patientData = patient;
    }
  }

  // Attach review stats and cultural match score
  const enriched = await Promise.all(rows.map(async (r) => {
    const stats = await getReviewStats(r.id);
    const culturalMatchScore = computeCulturalMatchScore(patientData, r);
    return { ...r, ...stats, culturalMatchScore, isSelected: selectedIds.includes(r.id) };
  }));

  // Sort: fully_verified first → culturalMatch → rating
  const tierOrder: Record<string, number> = { fully_verified: 0, credential_verified: 1, self_reported: 2, pending: 3 };
  enriched.sort((a, b) => {
    const ta = tierOrder[a.verificationTier] ?? 3;
    const tb = tierOrder[b.verificationTier] ?? 3;
    if (ta !== tb) return ta - tb;
    if (b.culturalMatchScore !== a.culturalMatchScore) return b.culturalMatchScore - a.culturalMatchScore;
    return (b.avgRating ?? 0) - (a.avgRating ?? 0);
  });

  return res.json(enriched);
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

  let safeProfile: any;
  if (req.user!.role === "admin") {
    safeProfile = { ...profile };
  } else {
    // Non-admins only receive public-facing fields — sensitive verification
    // data (documents, references, legal name, practice address, internal
    // notes, etc.) must never be returned to patients or other low-privilege
    // callers regardless of what the database row contains.
    safeProfile = {
      id: profile.id,
      displayName: profile.displayName,
      providerType: profile.providerType,
      languagesSpoken: profile.languagesSpoken,
      communitiesServed: profile.communitiesServed,
      culturalIdentities: profile.culturalIdentities,
      faithTraditions: profile.faithTraditions,
      specializations: profile.specializations,
      servicesOffered: profile.servicesOffered,
      ageGroupsServed: profile.ageGroupsServed,
      sessionFormats: profile.sessionFormats,
      feeRange: profile.feeRange,
      insuranceAccepted: profile.insuranceAccepted,
      acceptsWellnessRx: profile.acceptsWellnessRx,
      practiceLocation: profile.practiceLocation,
      // Only include street address when provider opted in
      ...(profile.showAddress ? { practiceAddress: profile.practiceAddress } : {}),
      headshot: profile.headshot,
      bio: profile.bio,
      whyIDoThis: profile.whyIDoThis,
      culturalApproach: profile.culturalApproach,
      yearsInPractice: profile.yearsInPractice,
      status: profile.status,
      verificationTier: profile.verificationTier,
      verifiedAt: profile.verifiedAt,
      availabilityStatus: profile.availabilityStatus,
      publicProfileLinks: profile.publicProfileLinks,
      culturalCompetencyTraining: profile.culturalCompetencyTraining,
      hasLivedExperience: profile.hasLivedExperience,
      livedExperienceDescription: profile.livedExperienceDescription,
      avgSessionLength: profile.avgSessionLength,
      showAddress: profile.showAddress,
      accountType: profile.accountType,
      onboardingStep: profile.onboardingStep,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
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

  const { requestMessage } = req.body ?? {};
  await db.insert(marketplacePatientSelections).values({
    patientId: patient.id,
    marketplaceProviderId: provider.id,
    status: "pending",
    connectionType: "care_team",
    requestMessage: requestMessage ?? null,
  });
  return res.json({ ok: true, status: "pending" });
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

// ── GET /marketplace/providers/:id/reviews ────────────────────────────────────
// Public endpoint — merges legacy marketplaceProviderReviews and new providerReviews tables.
router.get("/marketplace/providers/:id/reviews", async (req, res) => {
  const providerId = req.params.id;

  // Old-style reviews (reviewText field, no whatWentWell/suggestions)
  const oldRows = await db
    .select({
      id: marketplaceProviderReviews.id,
      overallRating: marketplaceProviderReviews.overallRating,
      culturalRating: marketplaceProviderReviews.culturalRating,
      wouldRecommend: marketplaceProviderReviews.wouldRecommend,
      reviewText: marketplaceProviderReviews.reviewText,
      isPublic: marketplaceProviderReviews.isPublic,
      createdAt: marketplaceProviderReviews.createdAt,
      patientId: marketplaceProviderReviews.patientId,
    })
    .from(marketplaceProviderReviews)
    .where(eq(marketplaceProviderReviews.marketplaceProviderId, providerId))
    .orderBy(sql`${marketplaceProviderReviews.createdAt} DESC`);

  const enrichedOld = await Promise.all(oldRows.map(async (r) => {
    let reviewerName: string | null = null;
    if (r.isPublic) {
      const [p] = await db
        .select({ name: users.name })
        .from(patients)
        .innerJoin(users, eq(users.id, patients.userId))
        .where(eq(patients.id, r.patientId))
        .limit(1);
      if (p?.name) {
        const parts = p.name.split(" ");
        reviewerName = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
      }
    }
    return {
      id: r.id, overallRating: r.overallRating, culturalRating: r.culturalRating,
      wouldRecommend: r.wouldRecommend, reviewText: r.reviewText,
      whatWentWell: null, suggestions: null, isPublic: r.isPublic,
      isAnonymous: !r.isPublic, providerResponse: null,
      createdAt: r.createdAt, reviewerName, source: "legacy" as const,
    };
  }));

  // New-style reviews (whatWentWell/suggestions, adminStatus gating)
  const newRows = await db
    .select({
      id: providerReviews.id,
      overallRating: providerReviews.overallRating,
      culturalRating: providerReviews.culturalRating,
      wouldRecommend: providerReviews.wouldRecommend,
      whatWentWell: providerReviews.whatWentWell,
      suggestions: providerReviews.suggestions,
      isPublic: providerReviews.isPublic,
      isAnonymous: providerReviews.isAnonymous,
      providerResponse: providerReviews.providerResponse,
      createdAt: providerReviews.createdAt,
      reviewerName: users.name,
      patientId: providerReviews.patientId,
    })
    .from(providerReviews)
    .innerJoin(patients, eq(patients.id, providerReviews.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .where(
      and(
        eq(providerReviews.marketplaceProviderId, providerId),
        eq(providerReviews.adminStatus, "approved"),
      ),
    )
    .orderBy(desc(providerReviews.createdAt))
    .limit(50);

  const enrichedNew = newRows.map((r) => ({
    id: r.id, overallRating: r.overallRating, culturalRating: r.culturalRating,
    wouldRecommend: r.wouldRecommend, reviewText: null,
    whatWentWell: r.whatWentWell, suggestions: r.suggestions,
    isPublic: r.isPublic, isAnonymous: r.isAnonymous,
    providerResponse: r.providerResponse, createdAt: r.createdAt,
    reviewerName: r.isAnonymous ? null : r.reviewerName,
    source: "new" as const,
  }));

  const all = [...enrichedOld, ...enrichedNew].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const stats = await getReviewStats(providerId);
  return res.json({ reviews: all.slice(0, 10), stats });
});

// ── POST /marketplace/providers/:id/reviews ───────────────────────────────────
router.post("/marketplace/providers/:id/reviews", requireAuth, requireRole("patient"), async (req, res) => {
  const { overallRating, culturalRating, wouldRecommend, reviewText, isPublic } = req.body ?? {};
  if (!overallRating || !culturalRating || typeof wouldRecommend !== "boolean") {
    return res.status(400).json({ error: "overallRating, culturalRating, and wouldRecommend are required" });
  }
  if (overallRating < 1 || overallRating > 5 || culturalRating < 1 || culturalRating > 5) {
    return res.status(400).json({ error: "Ratings must be between 1 and 5" });
  }

  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  // Require an accepted connection — patients may only review providers they
  // are actually connected with, preventing fabricated or malicious reviews.
  const [connection] = await db
    .select({ id: marketplacePatientSelections.id })
    .from(marketplacePatientSelections)
    .where(and(
      eq(marketplacePatientSelections.patientId, patient.id),
      eq(marketplacePatientSelections.marketplaceProviderId, req.params.id),
      eq(marketplacePatientSelections.status, "accepted"),
    ))
    .limit(1);
  if (!connection) {
    return res.status(403).json({ error: "You can only review providers you are connected with" });
  }

  const [existing] = await db
    .select()
    .from(marketplaceProviderReviews)
    .where(and(
      eq(marketplaceProviderReviews.patientId, patient.id),
      eq(marketplaceProviderReviews.marketplaceProviderId, req.params.id),
    ))
    .limit(1);
  if (existing) return res.status(409).json({ error: "You have already reviewed this provider" });

  const [review] = await db.insert(marketplaceProviderReviews).values({
    patientId: patient.id,
    marketplaceProviderId: req.params.id,
    overallRating: Number(overallRating),
    culturalRating: Number(culturalRating),
    wouldRecommend,
    reviewText: reviewText ?? null,
    isPublic: isPublic ?? false,
  }).returning();

  return res.status(201).json(review);
});

// ── GET /marketplace/my-care-team ─────────────────────────────────────────────
router.get("/marketplace/my-care-team", requireAuth, requireRole("patient"), async (req, res) => {
  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const sels = await db
    .select({
      selectionId: marketplacePatientSelections.id,
      connectionType: marketplacePatientSelections.connectionType,
      status: marketplacePatientSelections.status,
      createdAt: marketplacePatientSelections.createdAt,
      respondedAt: marketplacePatientSelections.respondedAt,
      id: marketplaceProviders.id,
      displayName: marketplaceProviders.displayName,
      providerType: marketplaceProviders.providerType,
      headshot: marketplaceProviders.headshot,
      verificationTier: marketplaceProviders.verificationTier,
      availabilityStatus: marketplaceProviders.availabilityStatus,
      practiceLocation: marketplaceProviders.practiceLocation,
      sessionFormats: marketplaceProviders.sessionFormats,
      specializations: marketplaceProviders.specializations,
      acceptsWellnessRx: marketplaceProviders.acceptsWellnessRx,
    })
    .from(marketplacePatientSelections)
    .innerJoin(marketplaceProviders, eq(marketplaceProviders.id, marketplacePatientSelections.marketplaceProviderId))
    .where(eq(marketplacePatientSelections.patientId, patient.id))
    .orderBy(marketplacePatientSelections.createdAt);

  const enriched = await Promise.all(sels.map(async (s) => {
    const stats = await getReviewStats(s.id);
    return { ...s, ...stats };
  }));

  return res.json(enriched);
});

// ── PUT /marketplace/my-profile/availability ──────────────────────────────────
router.put("/marketplace/my-profile/availability", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const { availabilityStatus } = req.body ?? {};
  if (!["accepting", "waitlist", "not_accepting"].includes(availabilityStatus)) {
    return res.status(400).json({ error: "Invalid availability status" });
  }
  const [updated] = await db
    .update(marketplaceProviders)
    .set({ availabilityStatus, updatedAt: new Date() })
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .returning({ availabilityStatus: marketplaceProviders.availabilityStatus });
  if (!updated) return res.status(404).json({ error: "Profile not found" });
  return res.json(updated);
});

// ── GET /marketplace/my-profile ───────────────────────────────────────────────
router.get("/marketplace/my-profile", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!profile) return res.status(404).json({ error: "No marketplace profile found" });
  return res.json(profile);
});

// ── GET /marketplace/my-reviews ───────────────────────────────────────────────
router.get("/marketplace/my-reviews", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [profile] = await db
    .select({ id: marketplaceProviders.id })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  const { reviews, stats } = await (async () => {
    const reviews = await db
      .select({
        id: marketplaceProviderReviews.id,
        overallRating: marketplaceProviderReviews.overallRating,
        culturalRating: marketplaceProviderReviews.culturalRating,
        wouldRecommend: marketplaceProviderReviews.wouldRecommend,
        reviewText: marketplaceProviderReviews.reviewText,
        isPublic: marketplaceProviderReviews.isPublic,
        createdAt: marketplaceProviderReviews.createdAt,
      })
      .from(marketplaceProviderReviews)
      .where(eq(marketplaceProviderReviews.marketplaceProviderId, profile.id))
      .orderBy(sql`${marketplaceProviderReviews.createdAt} DESC`);
    const stats = await getReviewStats(profile.id);
    return { reviews, stats };
  })();

  return res.json({ reviews, stats });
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
      respondedAt: marketplacePatientSelections.respondedAt,
      name: users.name,
      email: users.email,
    })
    .from(marketplacePatientSelections)
    .innerJoin(patients, eq(patients.id, marketplacePatientSelections.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .where(and(
      eq(marketplacePatientSelections.marketplaceProviderId, profile.id),
      eq(marketplacePatientSelections.status, "accepted"),
    ));

  return res.json(sels);
});

// ── GET /marketplace/my-incoming-requests ────────────────────────────────────
router.get("/marketplace/my-incoming-requests", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  const reqs = await db
    .select({
      id: marketplacePatientSelections.id,
      patientId: marketplacePatientSelections.patientId,
      requestMessage: marketplacePatientSelections.requestMessage,
      createdAt: marketplacePatientSelections.createdAt,
      name: users.name,
    })
    .from(marketplacePatientSelections)
    .innerJoin(patients, eq(patients.id, marketplacePatientSelections.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .where(and(
      eq(marketplacePatientSelections.marketplaceProviderId, profile.id),
      eq(marketplacePatientSelections.status, "pending"),
    ))
    .orderBy(marketplacePatientSelections.createdAt);

  return res.json(reqs);
});

// ── PUT /marketplace/requests/:selectionId/respond ────────────────────────────
router.put("/marketplace/requests/:selectionId/respond", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const { action } = req.body ?? {};
  if (!["accept", "decline"].includes(action)) {
    return res.status(400).json({ error: "action must be 'accept' or 'decline'" });
  }

  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  const [sel] = await db
    .select()
    .from(marketplacePatientSelections)
    .where(and(
      eq(marketplacePatientSelections.id, req.params.selectionId),
      eq(marketplacePatientSelections.marketplaceProviderId, profile.id),
    ))
    .limit(1);
  if (!sel) return res.status(404).json({ error: "Request not found" });

  if (sel.status !== "pending") {
    return res.status(409).json({ error: "Request has already been responded to" });
  }

  const newStatus = action === "accept" ? "accepted" : "declined";
  const [updated] = await db
    .update(marketplacePatientSelections)
    .set({ status: newStatus, respondedAt: new Date() })
    .where(eq(marketplacePatientSelections.id, sel.id))
    .returning();

  return res.json(updated);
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

// ── POST /booking-requests ────────────────────────────────────────────────────
// Patient submits an appointment request to a marketplace provider
router.post("/booking-requests", requireAuth, requireRole("patient"), async (req, res) => {
  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const { marketplaceProviderId, reason, preferredDate, preferredTime, message } = req.body ?? {};
  if (!marketplaceProviderId || !reason) {
    return res.status(400).json({ error: "marketplaceProviderId and reason are required" });
  }

  const [provider] = await db
    .select({ id: marketplaceProviders.id, displayName: marketplaceProviders.displayName })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.id, marketplaceProviderId))
    .limit(1);
  if (!provider) return res.status(404).json({ error: "Provider not found" });

  const [request] = await db
    .insert(bookingRequests)
    .values({
      patientId: patient.id,
      marketplaceProviderId,
      reason,
      preferredDate: preferredDate ?? null,
      preferredTime: preferredTime ?? null,
      message: message ?? null,
      status: "pending",
    })
    .returning();

  return res.json({ ok: true, request, providerName: provider.displayName });
});

// ── GET /booking-requests ─────────────────────────────────────────────────────
// Patient views their own booking requests
router.get("/booking-requests", requireAuth, requireRole("patient"), async (req, res) => {
  const patient = await getPatientForUser(req.user!);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const rows = await db
    .select()
    .from(bookingRequests)
    .where(eq(bookingRequests.patientId, patient.id))
    .orderBy(desc(bookingRequests.createdAt));

  const enriched = await Promise.all(rows.map(async (r) => {
    const [provider] = await db
      .select({ displayName: marketplaceProviders.displayName, headshot: marketplaceProviders.headshot, providerType: marketplaceProviders.providerType })
      .from(marketplaceProviders)
      .where(eq(marketplaceProviders.id, r.marketplaceProviderId))
      .limit(1);
    return { ...r, provider };
  }));

  return res.json(enriched);
});

// ── GET /booking-requests/incoming ────────────────────────────────────────────
// Marketplace provider views incoming booking requests
router.get("/booking-requests/incoming", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const [mp] = await db
    .select({ id: marketplaceProviders.id })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!mp) return res.status(404).json({ error: "Provider not found" });

  const rows = await db
    .select()
    .from(bookingRequests)
    .where(eq(bookingRequests.marketplaceProviderId, mp.id))
    .orderBy(desc(bookingRequests.createdAt));

  const enriched = await Promise.all(rows.map(async (r) => {
    const [pat] = await db
      .select({ id: patients.id })
      .from(patients)
      .where(eq(patients.id, r.patientId))
      .limit(1);
    const [u] = pat
      ? await db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, pat?.id ?? "")).limit(1).catch(() => [])
      : [];
    return { ...r, patientName: u?.name ?? "Patient", patientEmail: u?.email };
  }));

  return res.json(enriched);
});

// ── PUT /booking-requests/:id/respond ────────────────────────────────────────
// Marketplace provider accepts or declines a booking request
router.put("/booking-requests/:id/respond", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const { action } = req.body ?? {};
  if (!["accept", "decline"].includes(action)) {
    return res.status(400).json({ error: "action must be 'accept' or 'decline'" });
  }

  const [mp] = await db
    .select({ id: marketplaceProviders.id })
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!mp) return res.status(404).json({ error: "Provider not found" });

  const [existing] = await db
    .select()
    .from(bookingRequests)
    .where(and(eq(bookingRequests.id, req.params.id), eq(bookingRequests.marketplaceProviderId, mp.id)))
    .limit(1);
  if (!existing) return res.status(404).json({ error: "Request not found" });

  const [updated] = await db
    .update(bookingRequests)
    .set({ status: action === "accept" ? "accepted" : "declined", respondedAt: new Date() })
    .where(eq(bookingRequests.id, req.params.id))
    .returning();

  return res.json({ ok: true, request: updated });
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
