import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  jsonb,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const roleEnum = pgEnum("user_role", ["admin", "provider", "patient", "marketplace_provider", "care_navigator"]);
export const rxStatusEnum = pgEnum("rx_status", [
  "active",
  "completed",
  "expired",
  "follow_up_needed",
]);
export const familyStructureEnum = pgEnum("family_structure", [
  "individual",
  "couple",
  "multigenerational",
  "other",
]);
export const matchPrefEnum = pgEnum("match_preference", [
  "yes",
  "no",
  "no_preference",
]);

export const practices = pgTable("practices", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  logo: text("logo"),
  address: text("address"),
  phone: text("phone"),
  primaryContact: text("primary_contact"),
  licenseNumber: text("license_number"),
  state: text("state"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: roleEnum("role").notNull(),
  practiceId: uuid("practice_id").references(() => practices.id, {
    onDelete: "cascade",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const providers = pgTable("providers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  practiceId: uuid("practice_id")
    .notNull()
    .references(() => practices.id, { onDelete: "cascade" }),
  credentials: text("credentials").notNull(),
  languages: jsonb("languages").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  culturalBackgrounds: jsonb("cultural_backgrounds")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  specializations: jsonb("specializations")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  bio: text("bio"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const patients = pgTable("patients", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  practiceId: uuid("practice_id")
    .notNull()
    .references(() => practices.id, { onDelete: "cascade" }),
  assignedProviderId: uuid("assigned_provider_id").references(() => providers.id),
  dateOfBirth: text("date_of_birth"),
  pronouns: text("pronouns"),
  phone: text("phone"),
  insuranceCarrier: text("insurance_carrier"),
  insuranceMemberId: text("insurance_member_id"),
  reasonForVisit: text("reason_for_visit"),
  // Cultural Lens
  culturalIdentity: text("cultural_identity"),
  languages: jsonb("languages").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  faithTradition: text("faith_tradition"),
  familyStructure: familyStructureEnum("family_structure"),
  immigrationHistory: text("immigration_history"),
  priorNegativeExperiences: text("prior_negative_experiences"),
  culturalStrengths: text("cultural_strengths"),
  matchPreference: matchPrefEnum("match_preference").default("no_preference"),
  safetyEventFlag: boolean("safety_event_flag").notNull().default(false),
  dailyContentEnabled: boolean("daily_content_enabled").notNull().default(true),
  weeklyChallengeEnabled: boolean("weekly_challenge_enabled").notNull().default(true),
  contentTraditionOverride: text("content_tradition_override"),
  contentNotificationTime: text("content_notification_time"),
  shareActivityLog: boolean("share_activity_log").notNull().default(true),
  allowPartnerClinicAccess: boolean("allow_partner_clinic_access").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const wellnessCheckins = pgTable("wellness_checkins", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id")
    .notNull()
    .references(() => providers.id),
  practiceId: uuid("practice_id")
    .notNull()
    .references(() => practices.id, { onDelete: "cascade" }),
  visitDate: timestamp("visit_date").defaultNow().notNull(),
  mindScore: integer("mind_score").notNull(),
  bodyScore: integer("body_score").notNull(),
  nutritionScore: integer("nutrition_score").notNull(),
  spiritScore: integer("spirit_score").notNull(),
  communityScore: integer("community_score").notNull(),
  mindNotes: text("mind_notes"),
  bodyNotes: text("body_notes"),
  nutritionNotes: text("nutrition_notes"),
  spiritNotes: text("spirit_notes"),
  communityNotes: text("community_notes"),
  isDraft: boolean("is_draft").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const carePlans = pgTable("care_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" })
    .unique(),
  practiceId: uuid("practice_id")
    .notNull()
    .references(() => practices.id, { onDelete: "cascade" }),
  clinicalGoals: text("clinical_goals").notNull().default(""),
  movementPlan: text("movement_plan").notNull().default(""),
  nutritionGoals: text("nutrition_goals").notNull().default(""),
  spiritGrounding: text("spirit_grounding").notNull().default(""),
  supportNetwork: text("support_network").notNull().default(""),
  updatedById: uuid("updated_by_id").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const carePlanHistory = pgTable("care_plan_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  carePlanId: uuid("care_plan_id")
    .notNull()
    .references(() => carePlans.id, { onDelete: "cascade" }),
  snapshot: jsonb("snapshot").notNull(),
  changedById: uuid("changed_by_id").references(() => users.id),
  changedByName: text("changed_by_name"),
  changedAt: timestamp("changed_at").defaultNow().notNull(),
});

export const wellnessRx = pgTable("wellness_rx", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id")
    .notNull()
    .references(() => providers.id),
  practiceId: uuid("practice_id")
    .notNull()
    .references(() => practices.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  serviceType: text("service_type").notNull(),
  rationale: text("rationale").notNull(),
  instructions: text("instructions").notNull().default(""),
  validDays: integer("valid_days").notNull().default(30),
  issuedDate: timestamp("issued_date").defaultNow().notNull(),
  status: rxStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id")
    .notNull()
    .references(() => providers.id),
  practiceId: uuid("practice_id")
    .notNull()
    .references(() => practices.id, { onDelete: "cascade" }),
  sessionDate: timestamp("session_date").defaultNow().notNull(),
  stepsCompleted: jsonb("steps_completed")
    .$type<Record<string, boolean>>()
    .notNull()
    .default(sql`'{}'::jsonb`),
  clinicalNotes: text("clinical_notes").notNull().default(""),
  durationMinutes: integer("duration_minutes"),
  checkinId: uuid("checkin_id").references(() => wellnessCheckins.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const appointments = pgTable("appointments", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id")
    .notNull()
    .references(() => providers.id),
  practiceId: uuid("practice_id")
    .notNull()
    .references(() => practices.id, { onDelete: "cascade" }),
  scheduledFor: timestamp("scheduled_for").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  fromUserId: uuid("from_user_id")
    .notNull()
    .references(() => users.id),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const dailyContent = pgTable("daily_content", {
  id: uuid("id").primaryKey().defaultRandom(),
  tradition: text("tradition").notNull(),
  quoteText: text("quote_text").notNull(),
  source: text("source").notNull(),
  reflection: text("reflection").notNull(),
  domainTag: text("domain_tag").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const patientSavedContent = pgTable("patient_saved_content", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  contentId: uuid("content_id").notNull().references(() => dailyContent.id, { onDelete: "cascade" }),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
});

export const patientJournal = pgTable("patient_journal", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  title: text("title").notNull().default(""),
  content: text("content").notNull(),
  moodTag: integer("mood_tag").notNull().default(3),
  domainTag: text("domain_tag").notNull().default("Mind"),
  isShared: boolean("is_shared").notNull().default(false),
  sharedWithProviderId: uuid("shared_with_provider_id").references(() => providers.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const patientNotifications = pgTable("patient_notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const wellnessVisits = pgTable("wellness_visits", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  practiceId: uuid("practice_id")
    .notNull()
    .references(() => practices.id, { onDelete: "cascade" }),
  placeName: text("place_name").notNull(),
  placeAddress: text("place_address").notNull().default(""),
  placeType: text("place_type").notNull().default(""),
  lat: text("lat"),
  lng: text("lng"),
  visitType: text("visit_type").notNull(),
  notes: text("notes").notNull().default(""),
  visitedAt: timestamp("visited_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const providerNotifications = pgTable("provider_notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  providerId: uuid("provider_id").notNull().references(() => providers.id, { onDelete: "cascade" }),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  message: text("message").notNull(),
  patientFirstName: text("patient_first_name").notNull().default(""),
  isRead: boolean("is_read").notNull().default(false),
  celebrated: boolean("celebrated").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const patientActivities = pgTable("patient_activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  practiceId: uuid("practice_id").notNull().references(() => practices.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  activityType: text("activity_type").notNull(),
  duration: text("duration"),
  intensity: text("intensity"),
  mood: integer("mood"),
  presenceFeeling: integer("presence_feeling"),
  oneWord: text("one_word"),
  notes: text("notes"),
  privateNote: text("private_note"),
  extraData: jsonb("extra_data"),
  pointsEarned: integer("points_earned").notNull().default(0),
  loggedAt: timestamp("logged_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Practice = typeof practices.$inferSelect;
export type User = typeof users.$inferSelect;
export type Provider = typeof providers.$inferSelect;
export type Patient = typeof patients.$inferSelect;
export type WellnessCheckin = typeof wellnessCheckins.$inferSelect;
export type CarePlan = typeof carePlans.$inferSelect;
export type CarePlanHistoryEntry = typeof carePlanHistory.$inferSelect;
export type WellnessRxEntry = typeof wellnessRx.$inferSelect;
export type SessionRecord = typeof sessions.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type WellnessVisit = typeof wellnessVisits.$inferSelect;
export type DailyContent = typeof dailyContent.$inferSelect;
export type PatientSavedContent = typeof patientSavedContent.$inferSelect;
export type PatientJournalEntry = typeof patientJournal.$inferSelect;
export type PatientNotification = typeof patientNotifications.$inferSelect;
export type ProviderNotification = typeof providerNotifications.$inferSelect;

// ── Marketplace ───────────────────────────────────────────────────────────────
export const marketplaceProviders = pgTable("marketplace_providers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accountType: text("account_type").notNull().default("individual"),
  // Subscription & billing
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  stripeConnectAccountId: text("stripe_connect_account_id"),
  connectOnboardingComplete: boolean("connect_onboarding_complete").notNull().default(false),
  subscriptionTier: text("subscription_tier"),
  subscriptionStatus: text("subscription_status"),
  paymentFailedAt: timestamp("payment_failed_at"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  currentPeriodEnd: timestamp("current_period_end"),
  // Step 2 — Basic info
  legalName: text("legal_name").notNull().default(""),
  displayName: text("display_name").notNull().default(""),
  providerType: text("provider_type").notNull().default(""),
  licenseNumber: text("license_number").notNull().default(""),
  issuingOrganization: text("issuing_organization").notNull().default(""),
  statesOfPractice: text("states_of_practice").array().notNull().default(sql`'{}'::text[]`),
  npiNumber: text("npi_number"),
  yearsInPractice: integer("years_in_practice"),
  practiceLocation: text("practice_location").notNull().default(""),
  showAddress: boolean("show_address").notNull().default(false),
  practiceAddress: text("practice_address"),
  // Step 3 — Cultural competency
  culturalIdentities: text("cultural_identities").array().notNull().default(sql`'{}'::text[]`),
  languagesSpoken: text("languages_spoken").array().notNull().default(sql`'{}'::text[]`),
  faithTraditions: text("faith_traditions").array().notNull().default(sql`'{}'::text[]`),
  communitiesServed: text("communities_served").array().notNull().default(sql`'{}'::text[]`),
  culturalCompetencyTraining: text("cultural_competency_training"),
  hasLivedExperience: boolean("has_lived_experience"),
  livedExperienceDescription: text("lived_experience_description"),
  // Step 4 — Services
  servicesOffered: text("services_offered").array().notNull().default(sql`'{}'::text[]`),
  specializations: text("specializations").array().notNull().default(sql`'{}'::text[]`),
  ageGroupsServed: text("age_groups_served").array().notNull().default(sql`'{}'::text[]`),
  sessionFormats: text("session_formats").array().notNull().default(sql`'{}'::text[]`),
  avgSessionLength: text("avg_session_length"),
  feeRange: text("fee_range"),
  insuranceAccepted: text("insurance_accepted").array().notNull().default(sql`'{}'::text[]`),
  acceptsWellnessRx: boolean("accepts_wellness_rx").notNull().default(false),
  // Step 5 — Bio & photos
  bio: text("bio"),
  whyIDoThis: text("why_i_do_this"),
  culturalApproach: text("cultural_approach"),
  headshot: text("headshot"),
  // Step 6 — Credential upload
  credentialDocUrl: text("credential_doc_url"),
  credentialDocType: text("credential_doc_type"),
  liabilityInsuranceUrl: text("liability_insurance_url"),
  // Step 7 — Identity verification (admin-only, never shown to patients)
  idDocUrl: text("id_doc_url"),
  idDocType: text("id_doc_type"),
  // Step 8 — References & public links
  providerReferences: jsonb("provider_references").default([]).$type<Array<{name:string;email:string;relationship:string}>>(),
  publicProfileLinks: jsonb("public_profile_links").default({}).$type<{psychologyToday?:string;googleBusiness?:string;zocdoc?:string;yelp?:string;website?:string;instagram?:string;linkedin?:string}>(),
  // Step 9 — Agreement
  agreementConductSigned: boolean("agreement_conduct_signed").notNull().default(false),
  agreementCulturalSigned: boolean("agreement_cultural_signed").notNull().default(false),
  agreementWellnessRxSigned: boolean("agreement_wellness_rx_signed").notNull().default(false),
  agreementTosSigned: boolean("agreement_tos_signed").notNull().default(false),
  agreementPrivacySigned: boolean("agreement_privacy_signed").notNull().default(false),
  // Availability
  availabilityStatus: text("availability_status").notNull().default("accepting"),
  // Verification status & tier
  status: text("status").notNull().default("draft"),
  verificationTier: text("verification_tier").notNull().default("pending"),
  verificationNotes: text("verification_notes"),
  autoCheckResults: jsonb("auto_check_results").$type<{npiValid?:boolean;licenseFormatValid?:boolean;duplicateFree?:boolean;headshotPresent?:boolean;allFieldsComplete?:boolean;npiData?:any}>(),
  onboardingStep: integer("onboarding_step").notNull().default(1),
  submittedAt: timestamp("submitted_at"),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const marketplaceProviderPhotos = pgTable("marketplace_provider_photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  marketplaceProviderId: uuid("marketplace_provider_id").notNull().references(() => marketplaceProviders.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  photoType: text("photo_type").notNull().default("space"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const marketplacePatientSelections = pgTable("marketplace_patient_selections", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  marketplaceProviderId: uuid("marketplace_provider_id").notNull().references(() => marketplaceProviders.id, { onDelete: "cascade" }),
  connectionType: text("connection_type").notNull().default("care_team"),
  status: text("status").notNull().default("accepted"),
  requestMessage: text("request_message"),
  respondedAt: timestamp("responded_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const marketplaceProviderReviews = pgTable("marketplace_provider_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  marketplaceProviderId: uuid("marketplace_provider_id").notNull().references(() => marketplaceProviders.id, { onDelete: "cascade" }),
  overallRating: integer("overall_rating").notNull(),
  culturalRating: integer("cultural_rating").notNull(),
  wouldRecommend: boolean("would_recommend").notNull(),
  reviewText: text("review_text"),
  isPublic: boolean("is_public").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type MarketplaceProvider = typeof marketplaceProviders.$inferSelect;
export type MarketplaceProviderPhoto = typeof marketplaceProviderPhotos.$inferSelect;
export type MarketplacePatientSelection = typeof marketplacePatientSelections.$inferSelect;
export type MarketplaceProviderReview = typeof marketplaceProviderReviews.$inferSelect;

// ── Wellness Packages ─────────────────────────────────────────────────────────
export const wellnessPackages = pgTable("wellness_packages", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  goal: text("goal"),
  timeline: text("timeline"),
  status: text("status").notNull().default("draft"),
  createdByProviderId: uuid("created_by_provider_id").references(() => marketplaceProviders.id, { onDelete: "set null" }),
  patientId: uuid("patient_id").references(() => patients.id, { onDelete: "cascade" }),
  totalAmount: integer("total_amount").notNull().default(0),
  platformFeePct: integer("platform_fee_pct").notNull().default(12),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  paymentStatus: text("payment_status").notNull().default("pending"),
  paidAt: timestamp("paid_at"),
  activatedAt: timestamp("activated_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const wellnessPackageItems = pgTable("wellness_package_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  packageId: uuid("package_id").notNull().references(() => wellnessPackages.id, { onDelete: "cascade" }),
  marketplaceProviderId: uuid("marketplace_provider_id").references(() => marketplaceProviders.id, { onDelete: "set null" }),
  serviceDescription: text("service_description").notNull(),
  sessionCount: integer("session_count").notNull().default(1),
  pricePerSession: integer("price_per_session").notNull().default(0),
  totalPrice: integer("total_price").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const wellnessPackagePayments = pgTable("wellness_package_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  packageId: uuid("package_id").notNull().references(() => wellnessPackages.id, { onDelete: "cascade" }),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeSessionId: text("stripe_session_id"),
  totalAmount: integer("total_amount").notNull(),
  platformFee: integer("platform_fee").notNull().default(0),
  providerPayouts: jsonb("provider_payouts").default([]).$type<Array<{ providerId: string; amount: number; transferId?: string }>>(),
  status: text("status").notNull().default("pending"),
  paidAt: timestamp("paid_at"),
  installmentPlan: boolean("installment_plan").notNull().default(false),
  installmentCount: integer("installment_count"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const wellnessPackagePayouts = pgTable("wellness_package_payouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  packagePaymentId: uuid("package_payment_id").notNull().references(() => wellnessPackagePayments.id, { onDelete: "cascade" }),
  marketplaceProviderId: uuid("marketplace_provider_id").notNull().references(() => marketplaceProviders.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  stripeTransferId: text("stripe_transfer_id"),
  status: text("status").notNull().default("pending"),
  paidOutAt: timestamp("paid_out_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const directSessionPayments = pgTable("direct_session_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  marketplaceProviderId: uuid("marketplace_provider_id").notNull().references(() => marketplaceProviders.id, { onDelete: "cascade" }),
  sessionType: text("session_type").notNull(),
  amount: integer("amount").notNull(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeSessionId: text("stripe_session_id"),
  status: text("status").notNull().default("pending"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Booking Requests ──────────────────────────────────────────────────────────
// Patient → marketplace provider appointment request (pre-connection)
export const bookingRequests = pgTable("booking_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  marketplaceProviderId: uuid("marketplace_provider_id").notNull().references(() => marketplaceProviders.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  preferredDate: text("preferred_date"),
  preferredTime: text("preferred_time"),
  message: text("message"),
  status: text("status").notNull().default("pending"),
  respondedAt: timestamp("responded_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type WellnessPackage = typeof wellnessPackages.$inferSelect;
export type WellnessPackageItem = typeof wellnessPackageItems.$inferSelect;
export type WellnessPackagePayment = typeof wellnessPackagePayments.$inferSelect;
export type WellnessPackagePayout = typeof wellnessPackagePayouts.$inferSelect;
export type DirectSessionPayment = typeof directSessionPayments.$inferSelect;
export type BookingRequest = typeof bookingRequests.$inferSelect;

// ── Gamification (Section 01) ─────────────────────────────────────────────────
export const patientPoints = pgTable("patient_points", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  points: integer("points").notNull().default(0),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  totalLifetime: integer("total_lifetime").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const patientAchievements = pgTable("patient_achievements", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  achievementType: text("achievement_type").notNull(),
  achievementName: text("achievement_name").notNull(),
  earnedAt: timestamp("earned_at").defaultNow().notNull(),
});

export const patientMedals = pgTable("patient_medals", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  earnedAt: timestamp("earned_at").defaultNow().notNull(),
});

export const patientStreaks = pgTable("patient_streaks", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }).unique(),
  currentStreak: integer("current_streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastLogDate: text("last_log_date"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const patientLevel = pgTable("patient_level", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }).unique(),
  levelName: text("level_name").notNull().default("Wellness Starter"),
  starCount: integer("star_count").notNull().default(1),
  totalPoints: integer("total_points").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type PatientPoints = typeof patientPoints.$inferSelect;
export type PatientAchievement = typeof patientAchievements.$inferSelect;
export type PatientMedal = typeof patientMedals.$inferSelect;
export type PatientStreak = typeof patientStreaks.$inferSelect;
export type PatientLevel = typeof patientLevel.$inferSelect;

// ── 8-Field Domain Plans (Section 03) ────────────────────────────────────────
export const domainPlans = pgTable("domain_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  carePlanId: uuid("care_plan_id").notNull().references(() => carePlans.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  goal: text("goal").notNull().default(""),
  recommendedAction: text("recommended_action").notNull().default(""),
  frequency: text("frequency").notNull().default("weekly"),
  assignedProviderId: uuid("assigned_provider_id").references(() => providers.id, { onDelete: "set null" }),
  patientTask: text("patient_task").notNull().default(""),
  measurement: text("measurement").notNull().default(""),
  milestone30Day: text("milestone_30_day").notNull().default(""),
  notes: text("notes").notNull().default(""),
  isPriority: boolean("is_priority").notNull().default(false),
  priorityOverrideReason: text("priority_override_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type DomainPlan = typeof domainPlans.$inferSelect;

// ── Billing Intelligence (Section 05) ────────────────────────────────────────
export const sessionBilling = pgTable("session_billing", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id").notNull().references(() => providers.id, { onDelete: "cascade" }),
  primaryCptCode: text("primary_cpt_code"),
  addonCptCodes: text("addon_cpt_codes").array().notNull().default(sql`'{}'::text[]`),
  icd10Codes: text("icd10_codes").array().notNull().default(sql`'{}'::text[]`),
  modifiers: text("modifiers").array().notNull().default(sql`'{}'::text[]`),
  placeOfService: text("place_of_service").notNull().default("02"),
  suggestedCode: text("suggested_code"),
  suggestionReason: text("suggestion_reason"),
  providerAcceptedSuggestion: boolean("provider_accepted_suggestion"),
  selfPay: boolean("self_pay").notNull().default(false),
  estimatedReimbursement: integer("estimated_reimbursement"),
  sessionDurationMinutes: integer("session_duration_minutes"),
  isTelehealth: boolean("is_telehealth").notNull().default(false),
  isInitialVisit: boolean("is_initial_visit").notNull().default(false),
  domainsUpdated: integer("domains_updated").notNull().default(0),
  wellnessRxIssued: boolean("wellness_rx_issued").notNull().default(false),
  culturalStressorsDocumented: boolean("cultural_stressors_documented").notNull().default(false),
  riskLevel: text("risk_level"),
  cocmEnrolled: boolean("cocm_enrolled").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const careManagementLog = pgTable("care_management_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id").notNull().references(() => providers.id, { onDelete: "cascade" }),
  activityType: text("activity_type").notNull(),
  minutes: integer("minutes").notNull().default(0),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  cocmEnrolled: boolean("cocm_enrolled").notNull().default(false),
  billingFlagStatus: text("billing_flag_status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const tmsTracker = pgTable("tms_tracker", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }).unique(),
  courseStartDate: timestamp("course_start_date"),
  totalSessionsApproved: integer("total_sessions_approved").notNull().default(0),
  sessionsCompleted: integer("sessions_completed").notNull().default(0),
  paNumber: text("pa_number"),
  paExpiry: timestamp("pa_expiry"),
  currentCptCode: text("current_cpt_code").notNull().default("90867"),
  status: text("status").notNull().default("not_started"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type SessionBilling = typeof sessionBilling.$inferSelect;
export type CareManagementLog = typeof careManagementLog.$inferSelect;
export type TmsTracker = typeof tmsTracker.$inferSelect;

export const aiOutputs = pgTable("ai_outputs", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").references(() => patients.id, { onDelete: "set null" }),
  providerId: uuid("provider_id").references(() => providers.id, { onDelete: "set null" }),
  feature: text("feature").notNull(),
  model: text("model").notNull(),
  promptSummary: text("prompt_summary"),
  response: text("response").notNull(),
  tokensUsed: integer("tokens_used"),
  flaggedCrisis: boolean("flagged_crisis").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const wellnessCoachMessages = pgTable("wellness_coach_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  flaggedCrisis: boolean("flagged_crisis").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type AiOutput = typeof aiOutputs.$inferSelect;
export type WellnessCoachMessage = typeof wellnessCoachMessages.$inferSelect;

// ── Intake Screening ──────────────────────────────────────────────────────────
export const consentRecords = pgTable("consent_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id"),
  bookingId: uuid("booking_id"),
  consentType: text("consent_type").notNull().default("intake"),
  patientSignature: text("patient_signature").notNull(),
  signedAt: timestamp("signed_at").defaultNow().notNull(),
  ipAddress: text("ip_address"),
  formVersion: text("form_version").notNull().default("1.0"),
});

export const intakeScreenings = pgTable("intake_screenings", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id"),
  bookingId: uuid("booking_id"),
  columbiaResponses: jsonb("columbia_responses").notNull().default(sql`'[]'::jsonb`),
  columbiaRiskLevel: text("columbia_risk_level"),
  phq9Responses: jsonb("phq9_responses").notNull().default(sql`'[]'::jsonb`),
  phq9Score: integer("phq9_score"),
  phq9Severity: text("phq9_severity"),
  gad7Responses: jsonb("gad7_responses").notNull().default(sql`'[]'::jsonb`),
  gad7Score: integer("gad7_score"),
  gad7Severity: text("gad7_severity"),
  // Telehealth exclusion criteria (Prompt 5)
  telehealthExclusionResponses: jsonb("telehealth_exclusion_responses").default(sql`'[]'::jsonb`),
  telehealthBlocked: boolean("telehealth_blocked").notNull().default(false),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
  reviewedByProviderId: uuid("reviewed_by_provider_id"),
  reviewedAt: timestamp("reviewed_at"),
});

export const intakeAlerts = pgTable("intake_alerts", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id"),
  alertType: text("alert_type").notNull(),
  alertLevel: text("alert_level").notNull(),
  message: text("message").notNull(),
  isResolved: boolean("is_resolved").notNull().default(false),
  resolvedBy: uuid("resolved_by"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Patient History Form ──────────────────────────────────────────────────────
export const patientHistoryForms = pgTable("patient_history_forms", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  bookingRequestId: uuid("booking_request_id"),
  status: text("status").notNull().default("in_progress"), // in_progress | completed
  completedAt: timestamp("completed_at"),

  // Section 1 — Reason for Visit
  reasonForVisit: text("reason_for_visit"),
  durationOfIssue: text("duration_of_issue"),
  whatChangedRecently: text("what_changed_recently"),
  treatmentGoals: text("treatment_goals"),

  // Section 2 — Current Symptoms [{name,severity}]
  symptoms: jsonb("symptoms").$type<{ name: string; severity: number }[]>().notNull().default(sql`'[]'::jsonb`),
  symptomsOther: text("symptoms_other"),

  // Section 3 — Psychiatric History
  previousTreatment: boolean("previous_treatment"),
  previousTreatmentTypes: jsonb("previous_treatment_types").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  previousDiagnoses: jsonb("previous_diagnoses").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  previousMedications: text("previous_medications"),
  hospitalized: boolean("hospitalized"),
  hospitalizationCount: integer("hospitalization_count"),
  hospitalizationRecentYear: text("hospitalization_recent_year"),
  suicideAttempt: boolean("suicide_attempt"),
  suicideAttemptYear: text("suicide_attempt_year"),
  suicideAttemptMethod: text("suicide_attempt_method"),
  suicideAttemptTreatment: text("suicide_attempt_treatment"),
  selfHarm: boolean("self_harm"),

  // Section 4 — Current Medications
  currentMedications: text("current_medications"),
  medicationAllergies: text("medication_allergies"),
  supplements: text("supplements"),

  // Section 5 — Medical History
  medicalConditions: jsonb("medical_conditions").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  recentHospitalizations: text("recent_hospitalizations"),
  lastPhysical: text("last_physical"),
  pcpName: text("pcp_name"),

  // Section 6 — Substance Use
  alcoholUse: text("alcohol_use"),
  alcoholDrinksPerWeek: integer("alcohol_drinks_per_week"),
  cannabisUse: text("cannabis_use"),
  tobaccoUse: text("tobacco_use"),
  prescriptionMisuse: text("prescription_misuse"),
  otherSubstances: jsonb("other_substances").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  substanceTreatment: boolean("substance_treatment"),
  substanceTreatmentDetail: text("substance_treatment_detail"),

  // Section 7 — Family History
  familyMentalHealth: jsonb("family_mental_health").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  familyMedical: jsonb("family_medical").$type<string[]>().notNull().default(sql`'[]'::jsonb`),

  // Section 8 — Social & Cultural Background
  livingSituation: text("living_situation"),
  employmentStatus: text("employment_status"),
  educationLevel: text("education_level"),
  primaryLanguage: text("primary_language"),
  culturalBackground: text("cultural_background"),
  faithTradition: text("faith_tradition"),
  immigrationHistory: text("immigration_history"),
  sexualOrientation: text("sexual_orientation"),
  genderIdentity: text("gender_identity"),
  hasChildren: boolean("has_children"),
  childrenInfo: text("children_info"),
  supportSystem: text("support_system"),

  // Section 9 — Telehealth Safety
  hasPrivateSpace: text("has_private_space"), // yes | no | sometimes
  homeInterference: boolean("home_interference"),
  hasReliableTech: boolean("has_reliable_tech"),
  safetyPlan: text("safety_plan"),
  emergencyContactName: text("emergency_contact_name"),
  emergencyContactPhone: text("emergency_contact_phone"),
  emergencyContactRelationship: text("emergency_contact_relationship"),

  // Provider review
  reviewedByProviderId: uuid("reviewed_by_provider_id"),
  reviewedAt: timestamp("reviewed_at"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type PatientHistoryForm = typeof patientHistoryForms.$inferSelect;

// ── Session Safety Events (Prompt 5 — Step 0 provider safety check) ───────────
export const sessionSafetyEvents = pgTable("session_safety_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: text("session_id"), // references the clinical session if available
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id").notNull().references(() => users.id),
  practiceId: uuid("practice_id").references(() => practices.id),
  flaggedItems: jsonb("flagged_items").notNull().default(sql`'[]'::jsonb`), // which checkboxes failed
  clinicalDecision: text("clinical_decision").notNull(), // required rationale text
  sessionContinued: boolean("session_continued").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── External Clinical Notes (Prompt 6 — PDF uploads from external EHRs) ───────
export const externalClinicalNotes = pgTable("external_clinical_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  uploadedByProviderId: uuid("uploaded_by_provider_id").notNull().references(() => users.id),
  filePath: text("file_path").notNull(), // sanitized server path, never original filename
  fileSize: integer("file_size").notNull(), // bytes
  noteDate: text("note_date").notNull(), // date of service (ISO string)
  noteType: text("note_type").notNull(), // Initial Evaluation | Progress Note | etc.
  briefSummary: text("brief_summary"), // max 250 chars
  ehrSource: text("ehr_source"), // optional: SimplePractice, TherapyNotes, Epic, etc.
  isDeleted: boolean("is_deleted").notNull().default(false),
  deletedBy: uuid("deleted_by").references(() => users.id),
  deletedAt: timestamp("deleted_at"),
  deletedReason: text("deleted_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Care Navigator ────────────────────────────────────────────────────────────
export const careNavigatorProfiles = pgTable("care_navigator_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  supervisingProviderId: uuid("supervising_provider_id").references(() => users.id),
  licenseType: text("license_type"),
  organization: text("organization"),
  status: text("status").notNull().default("active"), // active | inactive
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const careCoordinationNotes = pgTable("care_coordination_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  navigatorId: uuid("navigator_id").notNull().references(() => users.id),
  supervisingProviderId: uuid("supervising_provider_id").references(() => users.id),
  noteType: text("note_type").notNull().default("coordination_note"), // contact_log | coordination_note | rx_followup | appointment_log
  content: text("content").notNull(),
  contactMethod: text("contact_method"), // call | message | video | email
  contactOutcome: text("contact_outcome"), // reached | voicemail | no_answer | scheduled | completed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const careNavigatorAssignments = pgTable("care_navigator_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  navigatorId: uuid("navigator_id").notNull().references(() => users.id),
  assignedByProviderId: uuid("assigned_by_provider_id").references(() => users.id),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  status: text("status").notNull().default("active"), // active | inactive
});

// ── Clinical Questionnaires (Prompt 7 — MDQ / PCL-5) ─────────────────────────
export const clinicalQuestionnaires = pgTable("clinical_questionnaires", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  providerId: uuid("provider_id").notNull().references(() => users.id),
  questionnaireType: text("questionnaire_type").notNull(), // "MDQ" | "PCL5"
  status: text("status").notNull().default("pending"), // "pending" | "completed"
  responses: jsonb("responses").$type<Record<string, any>>(),
  totalScore: integer("total_score"),
  severityLevel: text("severity_level"),
  positiveScreen: boolean("positive_screen"),
  administeredAt: timestamp("administered_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  administeredBy: text("administered_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ClinicalQuestionnaire = typeof clinicalQuestionnaires.$inferSelect;

// ── Provider Reviews (Prompt 8 — Marketplace Rating & Review System) ──────────
export const providerReviews = pgTable("provider_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  marketplaceProviderId: uuid("marketplace_provider_id").notNull().references(() => marketplaceProviders.id, { onDelete: "cascade" }),
  visitId: uuid("visit_id").references(() => wellnessVisits.id, { onDelete: "set null" }),
  overallRating: integer("overall_rating").notNull(), // 1–5
  culturalRating: integer("cultural_rating").notNull(), // 1–5
  wouldRecommend: boolean("would_recommend").notNull(),
  whatWentWell: text("what_went_well"),
  suggestions: text("suggestions"),
  isPublic: boolean("is_public").notNull().default(false),
  isAnonymous: boolean("is_anonymous").notNull().default(true),
  isFlagged: boolean("is_flagged").notNull().default(false),
  flagReason: text("flag_reason"),
  adminStatus: text("admin_status").notNull().default("approved"), // "approved" | "removed" | "under_review"
  providerResponse: text("provider_response"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ProviderReview = typeof providerReviews.$inferSelect;
