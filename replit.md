# Kel Holistic Care Platform

A full-stack production SaaS for whole-person, culturally-affirmed clinical care across the **5 Kel Domains**: Mind, Body, Nutrition, Spirit, Community.

## Stack
- **Backend**: Express + Drizzle ORM + PostgreSQL + JWT/bcrypt + pdfkit
- **Frontend**: React + Vite + Tailwind v4 + TanStack Query + wouter + Recharts
- **Branding**: Navy `#0A1628` / Teal `#00B4A0` / Coral `#FF6B5C`, Inter font

## Roles
- **Admin** — Practice dashboard, providers, patients
- **Provider** — Today queue, panel, patient detail (5 tabs: Snapshot / Wellness Journey / Clinical Record / App Context / Goals & Rewards), 5-step session flow, Wellness Rx, clinician first-visit modal
- **Patient** — Dashboard, Wellness Map, Care Plan, Wellness Rx, Cultural Lens, Messages, Booking, Journal, Settings (with Privacy Controls)

## Demo accounts (password: `password`)
- `admin@kel.health` (admin)
- `ferdinand@kel.health`, `kemi@kel.health`, `david@kel.health` (providers)
- `maya@example.com` and 9 other diverse patients

## Run
- API: `pnpm --filter @workspace/api-server dev`
- Web: `pnpm --filter @workspace/kel-health dev`
- Schema push: `pnpm --filter @workspace/db push`

## Database (17 tables)
practices, users, providers, patients, wellness_checkins, care_plans, care_plan_history, wellness_rx, sessions, appointments, messages, wellness_visits, daily_content, patient_saved_content, patient_journal, patient_notifications, patient_activities, **provider_notifications**.

`patients` table includes `share_activity_log` (bool, default true) and `allow_partner_clinic_access` (bool, default false) privacy columns.

## Polish Pass (April 2026)
- **Confirmation modals** (AlertDialog): Delete Patient (admin), Remove Provider (admin), Mark Rx Complete, Submit Session — all with destructive red confirm button.
- **Toast notifications** (Sonner, bottom-right, 4 s): teal success / coral error — fired on Care Plan save, Rx issued, Session submitted, profile updated, settings saved, invite sent, provider removed.
- **Login redesign**: navy bg, teal "KEL HEALTH & WELLNESS" header, "Different Voices. One Standard of Care." tagline, white card, Demo Login section (3 one-click buttons).
- **Admin Settings** (3 sections): Practice Settings (name/phone/address/logo), Notification Settings (toggle switches), User Management (providers list + Invite Provider form).
- **Chart PNG export**: WellnessRadar exposes hover download icon → SVG→Canvas→PNG named `[chartName]-[date].png`.
- **Global search bar**: Sticky top-bar (admin/provider only); real-time client-side patient filter; dropdown navigates to patient detail.
- **Accessibility**: `htmlFor`/`id` on all inputs, `aria-label` on icon buttons, `aria-current` on nav, `role="status"` on loaders, `role="alert"` on errors, focus-visible rings throughout.

## Wellness Visit Tracker (April 2026)
- **New `wellness_visits` DB table**: patientId, practiceId, placeName, placeAddress, placeType, lat, lng, visitType, notes, visitedAt.
- **Backend**: `GET /patients/:id/visits` + `POST /patients/:id/visits` in `artifacts/api-server/src/routes/visits.ts`.
- **Patient "My Visits" page** (`/visits`): chronological list of all logged visits with emoji type icons; "Log a Visit" button opens a 3-step modal dialog.
  - **Step 1** — Location: request browser geolocation or skip to manual entry.
  - **Step 2** — Map (Leaflet.js + OpenStreetMap, no API key): shows user's location + nearby wellness places from Overpass API as clickable pins; text search via Nominatim geocoding.
  - **Step 3** — Form: place name/address (auto-filled from map selection), visit type dropdown (11 types), notes, confirm.
- **Provider "Visit History" tab** on PatientDetail: full chronological list of the patient's self-logged visits visible to all providers.

## Daily Wellness & Spiritual Content (April 2026)
- **810-entry content library** (`seed-content.ts`): 18 entries × 5 wellness domains × 9 faith traditions (Christianity, Catholic, Islam, Judaism, Buddhism, Hinduism, Mindfulness, Indigenous, Secular).
- **4 new DB tables**: `daily_content`, `patient_saved_content`, `patient_journal`, `patient_notifications`.
- **4 new patient preference columns**: `daily_content_enabled`, `weekly_challenge_enabled`, `content_tradition_override`, `content_notification_time`.
- **Daily content engine** (`GET /daily-content`): deterministic daily pick, 60% toward patient's lowest wellness domain, tradition-aware via `faithTradition` or patient override, weekly challenge on Mondays.
- **DailyContentCard component**: domain-colored card with Save/Share/Reflect buttons, inline reflection textarea posting to journal, weekly challenge banner on Mondays.
- **Patient Dashboard** (new root `/` route): shows `DailyContentCard` at top + wellness radar + upcoming appointment + care plan preview + journal quick-link card.
- **Patient Journal** (`/journal`): create/edit/delete entries with mood slider (1–5 emoji), domain tag, share-with-provider toggle; private by default.
- **Patient Content Settings** (`/settings`): toggles for daily card + weekly challenge, tradition override dropdown (9 options), preferred reflection time input.
- **Backend routes**: `wellness-content.ts` + `journal.ts` registered in `routes/index.ts`.
- **Auth fix**: `/login` route now redirects to `/` in all authenticated role layouts.

## Cross-Feature Enhancements (April 2026)
- **Visit Congrats Message**: POST /patients/:id/visits returns `congratsMessage` when visit type maps to a domain scored <60 at last check-in; modal shows 🎉 step before closing.
- **Wellness Engagement Score**: `GET /patients/:id/engagement` — (visits × 10 + journal × 5 + saves × 3, cap 100); colored badge (green/yellow/red) in PatientDetail Care snapshot header.
- **Session Flow Visit Context**: SessionFlow Step 1 fetches patient's external visits since last check-in and shows them in a teal context box below domain sliders.
- **Weekly Highlights Card**: Patient dashboard shows "Your Week at a Glance" card (visits + journal + saved content + top domain) — appears only on Sundays.
- **Offline Daily Content Cache**: DailyContentCard caches today's response in `localStorage` under `kel-daily-content-YYYY-MM-DD`; shows cached content instantly on load.
- **Visit manual entry bug fix**: FormStep now correctly passes typed place names to the parent submit handler.

## Gamification & Rewards System (April 2026)
- **5-Level system based on lifetime points**: Wellness Starter (0+, ⬜ gray), Wellness Explorer (200+, 🥉 bronze), Wellness Builder (500+, 🥈 silver), Wellness Champion (1000+, 🥇 gold), Wellness Legend (2000+, 💎 platinum). Level-up triggers full-screen celebration modal with confetti (canvas-confetti) + Web Audio chime.
- **Level banner on My Progress page**: badge emoji, level name, stars, lifetime points, progress bar to next level.
- **Domain rings now show MONTHLY points** (progress toward 100-pt domain medal) instead of 7-day scores.
- **Domain Medals**: Awarded when any domain reaches 100+ points in a calendar month — computed dynamically. Trophy shelf shown on /progress (current month) and full month-by-month history on /achievements.
- **Streak Badges**: Week Warrior (7d), Month Strong (30d), Unstoppable (90d) — earned and displayed on both pages.
- **7 Milestone Achievements** (computed dynamically from DB):
  - `first_log` — first activity ever
  - `whole_life_day` — all 5 domains in one day
  - `spiritually_grounded` — 10 Spirit activities in one month
  - `out_in_world` — 5 external wellness visits
  - `opening_up` — shared journal entry with provider
  - `mind_matters` — Mind activity every day for 14 consecutive days
  - `all_in` — Kel session + 3 self-activities in the same calendar week
- **My Achievements page** (`/achievements`): all achievements, streak badges, domain medals with full history, locked achievements shown as grayed silhouettes with hint text. Progress-toward-unlock stats shown at bottom.
- **New achievement notifications**: POST /activities returns `newAchievements` array; earned achievements trigger dark navy toast pop-ups.
- **Level-up detection**: POST /activities computes level before/after insert; returns `levelUp: { from, to }` if changed.
- **New API route**: `GET /achievements` — returns full achievement status, streak badges, domain medal history, and stats.
- **No new DB table needed**: all achievements computed dynamically from existing `patient_activities`, `wellness_visits`, `patient_journal`, and `sessions` tables.

## Patient Self-Tracking System (April 2026)
- **New `patient_activities` DB table**: domain, activityType, duration, intensity, mood, presenceFeeling, oneWord, notes, privateNote, extraData (jsonb), pointsEarned, loggedAt.
- **Backend routes** (`activities.ts`): POST /activities (patient only, calculates points + streak + bonuses), GET /activities (providers see list without privateNote), GET /activities/summary (domain scores, streak, weekly stats).
- **My Progress page** (`/progress`): patient-owned wellness activity log with 5 circular SVG progress rings (domain-colored, 0–100%), central Wellness Score (avg of 5), star rating (0–5), tier badge (Bronze/Silver/Gold/Platinum), day streak counter, weekly activity stats.
- **Log Activity modal**: 3-step flow — (1) domain selector, (2) activity list (4–21 activities per domain), (3) domain-specific form (duration, intensity, mood/presence pickers, extra fields per activity type like Bible book/chapter, Surah, yoga style, coping skill, etc.).
- **Mind domain design**: patients cannot change clinical score — step 2 shows restriction info box; activities log to a "Self-Care Effort" score shown separately under the Mind ring.
- **Spirit domain**: highest base points (12), +15 bonus for full spiritual day (prayer + reflection); form includes presenceFeeling picker, one-word descriptor, private note (never shared with provider).
- **Points system**: Body 10 pts (+5 Intense, +3 for 7-day streak), Nutrition 8, Community 8, Spirit 12 (+15 full day), Mind 10 (+20 "Reached out for help").
- **Privacy**: Spirit `privateNote` field is stripped from provider-facing API responses.
- **Streak calculation**: counts consecutive calendar days with at least 1 logged activity.

## Final Integrations (April 2026)
5 cross-feature integrations connecting self-tracking, gamification, and clinical workflows:

1. **Provider milestone notifications** (`provider_notifications` table): POST /activities now detects level-ups, new achievements, and domain medals (100 pts/month) and inserts provider notifications. New backend: `GET /provider-notifications`, `PUT /provider-notifications/:id/read`, `PUT /provider-notifications/read-all`, `POST /provider-notifications/:id/celebrate`. Routes in `providerNotifications.ts`.

2. **"Celebrate with Patient" button** (ProviderDashboard.tsx): Provider dashboard has a "Patient Milestones" card (🔔) showing real-time achievement/medal/level-up notifications per patient. Each card shows a "Celebrate with Patient" button that sends a warm in-app celebration message via the messages table. Celebrated notifications are marked and the button is replaced with a checkmark.

3. **Session Flow ghost suggested scores** (SessionFlow.tsx / `GET /patients/:id/suggested-scores`): Step 1 of the 5-step session shows a teal banner if the patient logged activities since their last visit. Per-domain suggested scores (base clinical score + up to +20 based on activity count) appear as ghost values next to each slider. Providers can click individual "suggested: X" links or the "Apply all" button to pre-fill all sliders.

4. **Monday Quick Win card** (PatientDashboard.tsx): Every Monday, patients see a personalized weekly goal card targeting their lowest wellness domain (from latest check-in). Shows the domain name, score context, and 3 curated activity suggestions. Dismissible and completable (localStorage-persisted per week).

5. **30-day consultation prompt** (PatientDashboard.tsx): If a patient has never had a clinical visit OR their last check-in was 30+ days ago, a coral-bordered card prompts them to book with their provider. Monthly dismissible via localStorage.

## Verified Provider Marketplace (April 2026)
A dedicated sub-platform allowing independent wellness and mental health providers to apply, get verified, and be discovered by Kel patients.

### New role: `marketplace_provider`
- Registers at `/marketplace/join` (linked from login page as "Join the Marketplace")
- After registration → lands on 5-step onboarding wizard at `/onboarding`
- Has its own sidebar nav (My Dashboard, My Application, Settings)

### 5-step onboarding (`/onboarding`)
1. **Account Type** — Individual practitioner vs. business/organization
2. **Basic Info** — Legal name, display name, provider type (28 types), license #, NPI, states of practice, years of experience, location, address
3. **Cultural Profile** — Cultural identities, languages spoken, faith traditions, communities served, competency training, lived experience
4. **Services** — Services offered, specializations (12 topics), age groups, session formats, fee range, insurance, Wellness Rx opt-in
5. **Bio & Photos** — Headshot URL, 500-word bio, "Why I do this work", cultural approach statement. Submit for verification.

### Public Marketplace (patients, `/marketplace`)
- Search bar + filter panel (provider type, language, specialization, format, Wellness Rx acceptance)
- Provider cards with headshot, type, location, languages, session formats, specialization badges, bio excerpt
- "Connect" / "Disconnect" buttons for each provider (persisted in `marketplace_patient_selections`)
- Full provider profile page (`/marketplace/:id`) — bio, "why I do this work", cultural approach, specializations, practical info, communities served

### Marketplace provider dashboard (`/`)
- Status card: Draft → Under Review → Verified (with Verified badge) or Not Approved (with notes and resubmit button)
- Progress alert cards guiding through draft / pending / rejected states
- Stats: connected patients count, Wellness Rx enrollment status
- Profile preview with live headshot, bio excerpt, specialization badges
- Connected patients list with name, email, and connect date

### Admin verification queue (`/marketplace-admin`)
- Lists all `pending` applications sorted by submission date
- Shows license #, NPI, issuing organization, states, years, languages, communities served, bio excerpt
- Reviewer notes textarea (shown to provider if rejected)
- Three action buttons: **Verify & Publish**, **Request more info**, **Reject**
- After verification, provider appears in browse directory with ✓ Verified badge

### New DB tables (3)
- `marketplace_providers` — full profile, 35 columns, status enum (draft/pending/under_review/verified/rejected)
- `marketplace_provider_photos` — gallery photos linked to provider
- `marketplace_patient_selections` — many-to-many patient↔marketplace_provider connections

### Backend endpoints (11)
`GET /marketplace/me`, `PUT /marketplace/onboarding`, `POST /marketplace/submit`,
`GET /marketplace/providers`, `GET /marketplace/providers/:id`,
`POST /marketplace/select/:id`, `DELETE /marketplace/select/:id`,
`GET /marketplace/my-patients`, `GET /marketplace/admin/queue`, `PUT /marketplace/admin/:id/status`

## Key features
- 5-domain wellness check-ins with radar + trendline visualization
- Wellness Rx with PDF download via pdfkit
- 5-step session flow with required-step gating (check-in / clinical discussion / care plan)
- Cultural Lens (identity, language, faith, family, history, strengths, match preference)
- Provider matching by language + cultural background
- Secure patient↔provider messaging
- Role-aware sidebar nav and routing
- Cross-feature integrations: provider milestone alerts, celebrate-with-patient, ghost suggested scores, Monday Quick Win, consultation prompt
