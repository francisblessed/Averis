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

export const roleEnum = pgEnum("user_role", ["admin", "provider", "patient", "marketplace_provider"]);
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
