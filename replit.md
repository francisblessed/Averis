# Kel Holistic Care Platform

## Overview
Kel Holistic Care Platform is a full-stack SaaS designed for comprehensive, culturally-sensitive clinical care across five key domains: Mind, Body, Nutrition, Spirit, and Community. It aims to provide whole-person care, incorporating cultural affirmation into its services. The platform supports various user roles, including Admins, Providers, and Patients, offering tailored dashboards and functionalities for each. Key capabilities include wellness check-ins, personalized care plans, a robust patient self-tracking system, a gamification and rewards system to encourage engagement, and a marketplace for verified wellness providers. The project envisions becoming a leading platform for inclusive and holistic health management.

## Investor Demo
A dedicated guided demo page lives at `/demo` (no login required — accessible to anyone with the link).
- **13-step walkthrough**: Patient intake → Provider snapshot → AI care plan → Provider approves → Patient views plan → Browse marketplace → Select provider → Data permission screen → Marketplace provider restricted view → Care team tab → Admin audit logs → Subscription tiers → Investor takeaway
- **Sidebar navigation**: All 13 steps listed; completed steps show a checkmark
- **Role quick-jump**: Bottom grid lets investors jump directly to Patient / Provider / Marketplace / Admin view
- **Auto-login**: "View in App" buttons auto-login as the correct demo user (maya, ferdinand, marcus, admin) before navigating
- **Investor takeaway card**: Three revenue streams (SaaS, patient subs, provider retainers) shown on the final step
- **Subscription tier grid**: $49.99 / $99.99 / $199 / $299 shown on step 12
- Route added to all four role guards + unauthenticated guard

## User Preferences
I prefer iterative development, with a focus on delivering functional features incrementally. I appreciate clear and concise communication, avoiding overly technical jargon when possible. Please ask before making any major architectural changes or significant modifications to existing features. I value detailed explanations for complex implementations but prefer high-level summaries for routine updates.

## System Architecture
The platform is built with a monorepo structure.
- **Backend**: Utilizes Express.js, Drizzle ORM, PostgreSQL for data persistence, JWT and bcrypt for authentication, and pdfkit for PDF generation.
- **Frontend**: Developed with React, Vite, Tailwind CSS v4, TanStack Query for data fetching, wouter for routing, and Recharts for data visualization.
- **UI/UX**: Features a consistent branding with a Navy, Teal, and Coral color palette, and the Inter font. The design emphasizes accessibility with appropriate ARIA attributes, htmlFor/id pairings, and focus-visible rings. A polished user experience includes confirmation modals for critical actions, toast notifications for feedback, and a redesigned login experience.
- **Database**: Comprises 17 tables managing practices, users, patient data, wellness activities, care plans, appointments, messages, and content. Patient privacy is a core design principle, with explicit columns for activity sharing and partner access.
- **Core Features**:
    - **5 Kel Domains**: Mind, Body, Nutrition, Spirit, Community.
    - **Role-Based Access**: Distinct interfaces and functionalities for Admin, Provider, and Patient roles.
    - **Wellness Tracking**: Includes wellness check-ins, a wellness visit tracker with geolocation and map integration (Leaflet.js, OpenStreetMap), daily wellness and spiritual content engine, and a comprehensive patient self-tracking system for various activities.
    - **Clinical Workflow**: Features a 5-step session flow, Wellness Rx generation, and secure patient-provider messaging.
    - **Engagement & Gamification**: A multi-level rewards system (Wellness Starter to Wellness Legend) based on lifetime points, domain-specific monthly points and medals, streak badges, and milestone achievements.
    - **Patient Dashboard**: Personalized with daily content, wellness radar, upcoming appointments, care plan previews, and journal quick-links. Includes "Monday Quick Win" cards and consultation prompts.
    - **Provider Marketplace**: A full sub-platform for independent providers to register, be credential-verified, and be discovered by patients. Features:
      - **9-Step Onboarding**: Practice info → Account type → Credentials (doc URL + type + liability) → Professional identity → Cultural approach → Identity (gov ID, individual only) → References (up to 3 contacts + 7 public profile links) → Agreement (5 checkboxes) → Review & submit.
      - **Automated Credential Checks**: NPI Registry validation (CMS public API), license format regex, duplicate detection, headshot presence, field completeness — stored in `autoCheckResults` jsonb.
      - **4-Tier Verification Badge System**: 🟢 Fully Verified (ID + credential doc + admin reviewed) | 🔵 Credential Verified (credential doc confirmed) | 🟡 Self-Reported (no doc required) | 🔴 Pending. `VerificationBadge` component used on browse cards, profile pages.
      - **Admin Queue**: Displays auto-check results with ✓/✗ icons per check, uploaded document links (credential, liability, gov ID), references, public profiles, agreements, "Re-run checks" button, tier selector dropdown, and Verify/Reject/Request-more-info actions.
      - **Browse Filters**: Filter by type, language, specialization, session format, Wellness Rx acceptance, and verification tier.
      - **Provider Profile Page**: Badge beside provider type, public profile links card ("Find me elsewhere"), `VerificationTierLegend` in sidebar. Includes availability badge (colored pill), dual star ratings (Overall + Cultural), reviews list with anonymous/public display, and review submission form for connected patients.
      - **Reviews & Ratings**: `providerReviews` table with overall_rating, cultural_rating, would_recommend, review_text, is_public. GET/POST `/providers/:id/reviews`. Provider stats: avgRating, avgCulturalRating, reviewCount.
      - **Availability Status**: `availabilityStatus` column on `marketplaceProviders` (accepting/waitlist/not_accepting). Shown as colored dot+label on browse cards and header badge on profile page. PUT `/marketplace/my-profile/availability` for external providers.
      - **Cultural Match Score**: Computed server-side from patient↔provider language and community overlap. Shown as a progress bar on browse cards. Sort order: tier → cultural match desc → avg rating desc.
      - **My Care Team (Patient)**: `/my-care-team` page showing accepted + pending connections with availability indicators, star ratings, message & disconnect actions. Link in patient sidebar.
      - **External Provider Dashboard**: `/` for marketplace_provider role — 4-tab layout (Overview/Patients/Reviews/Settings) with quick stats, patient list, review cards with dual stars, and availability selector.
      - **Demo Data**: 5 verified providers (2× fully_verified, 2× credential_verified, 1× self_reported) + 2 pending applications + 12 seeded reviews across providers.
      - **Login Demo**: 4th demo button "Login as Marketplace Provider" (marcus@demo.provider). All demo passwords: "password".
- **Cross-Feature Integrations**: Seamless connections between self-tracking, gamification, and clinical workflows, including provider notifications for patient milestones, "Celebrate with Patient" functionality, ghost suggested scores in session flows, and personalized patient prompts.

## Recent Additions (Session Plan + Master Build Prompt)
- **Admin Trust & Safety** (`/trust-safety`) — Audit Log (all provider data access events), Reports (patient complaints with Investigate/Resolve/Dismiss), Anomalies (suspicious access pattern detection with Suspend action). 3-tab layout. All access events seeded for demo. Route: admin only.
- **Patient Health Profile** (`/health-profile`) — 5-pillar tab page (Mind/mood chart + journal, Body/step ring, Nutrition/meal log, Spirit/faith prompts, Community/feed). Added to patient nav as "Health Profile".
  - **Tracking API** (`activities.ts`): Fixed practiceId NOT NULL bug on 3 tracking inserts. Endpoints: `POST/GET /mood-checkins` (emoji mood 1-5, 7-day history), `POST /steps/today` + `GET /steps` (step count + active minutes, JSON-stored in notes), `POST/GET /meals` (meal log with calorie/protein, JSON-stored in notes). All backed by `patient_activities` table.
- **Holistic Score Trends** — Recharts LineChart on PatientDashboard showing all 5 pillar scores across the last 12 check-ins.
- **Provider Access Warning Banner** — Amber banner in PatientDetail: "Only access patient information necessary for your role and authorized by the patient. All data access is audit logged."
- **Care Team Tab (6th tab in PatientDetail)** — Shows all marketplace providers connected to a patient, their access level (patient-approved), clinical vs. wellness badge, pending/accepted status, and remove capability. Access levels: No health information / Goals only / Wellness activities only / Care plan summary / Clinical summary.
- **Patient Data Permission Dialog** — When patient clicks "Request to Connect" on a marketplace provider profile, a dialog appears ("Choose what to share") with 5 radio options for data access level. Clinical summary shows amber warning. Confirmed connection passes `dataAccessLevel` to API.
- **Mobile Meal Scanner** — "Scan" button (coral, camera icon) next to "Log Meal" in Nutrition tab. Opens image picker (camera or library), then shows modal with image preview + food name + calories + protein fields. Saves to mealStorage. Uses expo-image-picker (already installed).

## Mobile App — Kel Health Patient App (Expo)
The Expo React Native mobile app (`artifacts/kel-health-mobile`) is the full patient-facing mobile experience.

### Tab Navigation (5 tabs)
1. **Home** — Dashboard with wellness domain bars, quick actions, provider card, daily wellness content
2. **Mind** (`app/(tabs)/mind.tsx`) — 3 sub-tabs:
   - *Journal*: API-backed journal entries with mood/domain tags, today's writing prompt, new entry modal
   - *Mood*: Emoji mood check-in grid, 7-day SVG line trend chart, recent mood history
   - *Meditate*: Session selector (4 types × 2 durations), animated breathing ring timer, session log, total minutes
3. **Body** (`app/(tabs)/body.tsx`) — 2 sub-tabs:
   - *Body*: SVG step counter ring (goal: 10,000), weekly bar chart, workout log modal (6 types), recent workouts
   - *Nutrition*: Today's calorie/protein totals, meal log (from food library), habit streaks bar chart with toggle completion
4. **Spirit** (`app/(tabs)/spirit.tsx`) — 2 sub-tabs:
   - *Spirit*: Daily rotating faith prompt (navy card), 4 category cards (Prayer/Reflection/Gratitude/Faith Note), recent reflections list, Faith-Based Events (5 seeded events)
   - *Community*: 3 sub-tabs (Cultural/Connections/Protocols) — community feed posts, cultural groups with join/leave, seeded community posts
5. **Me** (`app/(tabs)/profile.tsx`) — 3 sections:
   - *Score*: Holistic wellness score ring (SVG), 5-pillar domain bar chart, domain breakdown bars, care team preview
   - *Identity*: Cultural Identity Profile — ethnicity multi-select (max 3), faith picker, family structure, role/position, languages — all auto-saved to AsyncStorage
   - *Settings*: Account menu, notification toggles (4 settings with live toggle UI), privacy/help/about

### Local Storage Layer (`lib/storage.ts`)
AsyncStorage-backed local data for offline-first tracking:
- `moodStorage` — mood logs with valence (1-5), 7-day query, today check
- `meditationStorage` — session log with total minutes computed
- `workoutStorage` — workout entries (6 types: strength/cardio/yoga/run/walk/stretch)
- `stepStorage` — daily step count, 7-day history
- `mealStorage` — meal entries (breakfast/lunch/dinner/snack) with items + calorie totals
- `habitStorage` — 5 default habits across domains, streak calculation, daily toggle
- `prayerStorage` — prayer/reflection/gratitude/faith entries
- `communityStorage` — seeded community posts + cultural groups with like/join toggles
- `culturalProfileStorage` — full cultural identity profile (ethnicity, faith, family, position, languages)

### Pre-seeded Community Content
- 6 community posts across Cultural/Connections/Protocols categories
- 6 cultural groups (Black Wellness Circle, Latina Health Collective, Asian Wellness Network, Faith & Healing, LGBTQ+ Wellness, Indigenous Wellness)
- 10 rotating daily faith prompts
- 8 rotating daily journal prompts
- 5 faith-based events

### Charts (react-native-svg)
- `MoodTrendChart` — 7-day line chart with data-point dots
- `StepRing` — circular progress ring (SVG)
- `WeeklyStepsChart` — day-labeled bar chart
- `WeeklyTrendChart` (Me/Score) — domain bar chart with rounded tops
- `HolisticScoreRing` — animated progress ring showing overall wellness score
- `HabitStreakBar` — inline progress bars for each habit

## External Dependencies
- **PostgreSQL**: Primary database for all application data.
- **JWT (JSON Web Tokens)**: Used for secure authentication.
- **bcrypt**: For password hashing.
- **pdfkit**: Library for generating PDF documents (e.g., Wellness Rx).
- **TanStack Query**: For server state management and data fetching in the frontend.
- **wouter**: A minimalistic React router.
- **Recharts**: For charting and data visualization (e.g., Wellness Radar).
- **Leaflet.js**: Open-source JavaScript library for interactive maps.
- **OpenStreetMap**: Provides map data, integrated via Leaflet.js.
- **Overpass API**: Used to query nearby wellness places for the wellness visit tracker.
- **Nominatim**: Geocoding service for text-based location search.
- **canvas-confetti**: For celebratory animations in the gamification system.
- **Web Audio API**: For audio feedback in the gamification system.