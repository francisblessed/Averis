import { Router } from "express";
import { requireAuth } from "../lib/auth";
import { db } from "@workspace/db";
import { patientHistoryForms, providerNotifications, patients, users } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { getPatientForUser } from "../lib/scope";

const router = Router();

// ── GET /patient-history/status ───────────────────────────────────────────────
// Patient: check whether they have a completed or in-progress history form
router.get("/patient-history/status", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "patient") return res.json({ hasForm: false, status: null });

  const patient = await getPatientForUser(u);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const rows = await db.execute(
    sql`SELECT id, status, completed_at, updated_at FROM patient_history_forms WHERE patient_id = ${patient.id} ORDER BY created_at DESC LIMIT 1`
  );

  const form = (rows.rows[0] as any) ?? null;
  return res.json({
    hasForm: !!form,
    status: form?.status ?? null,
    formId: form?.id ?? null,
    completedAt: form?.completed_at ?? null,
    updatedAt: form?.updated_at ?? null,
  });
});

// ── GET /patient-history/my-form ──────────────────────────────────────────────
// Patient: load their current form data (for resuming)
router.get("/patient-history/my-form", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "patient") return res.status(403).json({ error: "Patients only" });

  const patient = await getPatientForUser(u);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const rows = await db.execute(
    sql`SELECT * FROM patient_history_forms WHERE patient_id = ${patient.id} ORDER BY created_at DESC LIMIT 1`
  );

  return res.json({ form: (rows.rows[0] as any) ?? null });
});

// ── POST /patient-history ─────────────────────────────────────────────────────
// Patient: save (or update) their history form — can be called on each section save
router.post("/patient-history", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "patient") return res.status(403).json({ error: "Patients only" });

  const patient = await getPatientForUser(u);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const body = req.body;

  // Check if we're completing the form
  const isCompleting = body.complete === true;

  // Check for existing form
  const existing = await db.execute(
    sql`SELECT id FROM patient_history_forms WHERE patient_id = ${patient.id} ORDER BY created_at DESC LIMIT 1`
  );

  const now = new Date();

  if (existing.rows[0]) {
    const formId = (existing.rows[0] as any).id;

    await db
      .update(patientHistoryForms)
      .set({
        bookingRequestId: body.bookingRequestId ?? null,
        status: isCompleting ? "completed" : "in_progress",
        completedAt: isCompleting ? now : undefined,

        reasonForVisit: body.reasonForVisit ?? undefined,
        durationOfIssue: body.durationOfIssue ?? undefined,
        whatChangedRecently: body.whatChangedRecently ?? undefined,
        treatmentGoals: body.treatmentGoals ?? undefined,

        symptoms: body.symptoms ?? undefined,
        symptomsOther: body.symptomsOther ?? undefined,

        previousTreatment: body.previousTreatment ?? undefined,
        previousTreatmentTypes: body.previousTreatmentTypes ?? undefined,
        previousDiagnoses: body.previousDiagnoses ?? undefined,
        previousMedications: body.previousMedications ?? undefined,
        hospitalized: body.hospitalized ?? undefined,
        hospitalizationCount: body.hospitalizationCount ?? undefined,
        hospitalizationRecentYear: body.hospitalizationRecentYear ?? undefined,
        suicideAttempt: body.suicideAttempt ?? undefined,
        suicideAttemptYear: body.suicideAttemptYear ?? undefined,
        suicideAttemptMethod: body.suicideAttemptMethod ?? undefined,
        suicideAttemptTreatment: body.suicideAttemptTreatment ?? undefined,
        selfHarm: body.selfHarm ?? undefined,

        currentMedications: body.currentMedications ?? undefined,
        medicationAllergies: body.medicationAllergies ?? undefined,
        supplements: body.supplements ?? undefined,

        medicalConditions: body.medicalConditions ?? undefined,
        recentHospitalizations: body.recentHospitalizations ?? undefined,
        lastPhysical: body.lastPhysical ?? undefined,
        pcpName: body.pcpName ?? undefined,

        alcoholUse: body.alcoholUse ?? undefined,
        alcoholDrinksPerWeek: body.alcoholDrinksPerWeek ?? undefined,
        cannabisUse: body.cannabisUse ?? undefined,
        tobaccoUse: body.tobaccoUse ?? undefined,
        prescriptionMisuse: body.prescriptionMisuse ?? undefined,
        otherSubstances: body.otherSubstances ?? undefined,
        substanceTreatment: body.substanceTreatment ?? undefined,
        substanceTreatmentDetail: body.substanceTreatmentDetail ?? undefined,

        familyMentalHealth: body.familyMentalHealth ?? undefined,
        familyMedical: body.familyMedical ?? undefined,

        livingSituation: body.livingSituation ?? undefined,
        employmentStatus: body.employmentStatus ?? undefined,
        educationLevel: body.educationLevel ?? undefined,
        primaryLanguage: body.primaryLanguage ?? undefined,
        culturalBackground: body.culturalBackground ?? undefined,
        faithTradition: body.faithTradition ?? undefined,
        immigrationHistory: body.immigrationHistory ?? undefined,
        sexualOrientation: body.sexualOrientation ?? undefined,
        genderIdentity: body.genderIdentity ?? undefined,
        hasChildren: body.hasChildren ?? undefined,
        childrenInfo: body.childrenInfo ?? undefined,
        supportSystem: body.supportSystem ?? undefined,

        hasPrivateSpace: body.hasPrivateSpace ?? undefined,
        homeInterference: body.homeInterference ?? undefined,
        hasReliableTech: body.hasReliableTech ?? undefined,
        safetyPlan: body.safetyPlan ?? undefined,
        emergencyContactName: body.emergencyContactName ?? undefined,
        emergencyContactPhone: body.emergencyContactPhone ?? undefined,
        emergencyContactRelationship: body.emergencyContactRelationship ?? undefined,

        updatedAt: now,
      })
      .where(eq(patientHistoryForms.id, formId));

    // If completing, notify assigned provider
    if (isCompleting && patient.assignedProviderId) {
      const nameRows = await db
        .select({ name: users.name })
        .from(patients)
        .innerJoin(users, eq(users.id, patients.userId))
        .where(eq(patients.id, patient.id))
        .limit(1);

      const firstName = nameRows[0]?.name?.split(" ")?.[0] ?? "Patient";

      await db.insert(providerNotifications).values({
        providerId: patient.assignedProviderId,
        patientId: patient.id,
        type: "milestone",
        message: `${firstName} has completed their pre-appointment patient history form. Please review before your session.`,
        patientFirstName: firstName,
      }).onConflictDoNothing();
    }

    return res.json({ formId, status: isCompleting ? "completed" : "in_progress" });
  } else {
    // Insert new form
    const [record] = await db
      .insert(patientHistoryForms)
      .values({
        patientId: patient.id,
        bookingRequestId: body.bookingRequestId ?? null,
        status: isCompleting ? "completed" : "in_progress",
        completedAt: isCompleting ? now : undefined,

        reasonForVisit: body.reasonForVisit,
        durationOfIssue: body.durationOfIssue,
        whatChangedRecently: body.whatChangedRecently,
        treatmentGoals: body.treatmentGoals,
        symptoms: body.symptoms ?? [],
        symptomsOther: body.symptomsOther,
        previousTreatment: body.previousTreatment,
        previousTreatmentTypes: body.previousTreatmentTypes ?? [],
        previousDiagnoses: body.previousDiagnoses ?? [],
        previousMedications: body.previousMedications,
        hospitalized: body.hospitalized,
        hospitalizationCount: body.hospitalizationCount,
        hospitalizationRecentYear: body.hospitalizationRecentYear,
        suicideAttempt: body.suicideAttempt,
        suicideAttemptYear: body.suicideAttemptYear,
        suicideAttemptMethod: body.suicideAttemptMethod,
        suicideAttemptTreatment: body.suicideAttemptTreatment,
        selfHarm: body.selfHarm,
        currentMedications: body.currentMedications,
        medicationAllergies: body.medicationAllergies,
        supplements: body.supplements,
        medicalConditions: body.medicalConditions ?? [],
        recentHospitalizations: body.recentHospitalizations,
        lastPhysical: body.lastPhysical,
        pcpName: body.pcpName,
        alcoholUse: body.alcoholUse,
        alcoholDrinksPerWeek: body.alcoholDrinksPerWeek,
        cannabisUse: body.cannabisUse,
        tobaccoUse: body.tobaccoUse,
        prescriptionMisuse: body.prescriptionMisuse,
        otherSubstances: body.otherSubstances ?? [],
        substanceTreatment: body.substanceTreatment,
        substanceTreatmentDetail: body.substanceTreatmentDetail,
        familyMentalHealth: body.familyMentalHealth ?? [],
        familyMedical: body.familyMedical ?? [],
        livingSituation: body.livingSituation,
        employmentStatus: body.employmentStatus,
        educationLevel: body.educationLevel,
        primaryLanguage: body.primaryLanguage,
        culturalBackground: body.culturalBackground,
        faithTradition: body.faithTradition,
        immigrationHistory: body.immigrationHistory,
        sexualOrientation: body.sexualOrientation,
        genderIdentity: body.genderIdentity,
        hasChildren: body.hasChildren,
        childrenInfo: body.childrenInfo,
        supportSystem: body.supportSystem,
        hasPrivateSpace: body.hasPrivateSpace,
        homeInterference: body.homeInterference,
        hasReliableTech: body.hasReliableTech,
        safetyPlan: body.safetyPlan,
        emergencyContactName: body.emergencyContactName,
        emergencyContactPhone: body.emergencyContactPhone,
        emergencyContactRelationship: body.emergencyContactRelationship,
      })
      .returning();

    return res.json({ formId: record.id, status: record.status });
  }
});

// ── GET /patients/:id/history — provider views patient history form ────────────
router.get("/patients/:id/history", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  const rows = await db.execute(
    sql`SELECT * FROM patient_history_forms WHERE patient_id = ${req.params.id} ORDER BY created_at DESC LIMIT 1`
  );

  return res.json({ form: (rows.rows[0] as any) ?? null });
});

// ── PUT /patients/:id/history/review — provider marks history as reviewed ─────
router.put("/patients/:id/history/review", requireAuth, async (req, res) => {
  const u = (req as any).user;
  if (u.role !== "provider" && u.role !== "admin")
    return res.status(403).json({ error: "Providers only" });

  await db.execute(
    sql`UPDATE patient_history_forms SET reviewed_by_provider_id = ${u.id}, reviewed_at = NOW() WHERE patient_id = ${req.params.id} AND status = 'completed'`
  );

  return res.json({ ok: true });
});

export default router;
