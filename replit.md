# Kel Holistic Care Platform

A full-stack production SaaS for whole-person, culturally-affirmed clinical care across the **5 Kel Domains**: Mind, Body, Nutrition, Spirit, Community.

## Stack
- **Backend**: Express + Drizzle ORM + PostgreSQL + JWT/bcrypt + pdfkit
- **Frontend**: React + Vite + Tailwind v4 + TanStack Query + wouter + Recharts
- **Branding**: Navy `#0A1628` / Teal `#00B4A0` / Coral `#FF6B5C`, Inter font

## Roles
- **Admin** — Practice dashboard, providers, patients
- **Provider** — Today queue, panel, patient detail (5 tabs), 5-step session flow, Wellness Rx
- **Patient** — Dashboard, Wellness Map, Care Plan, Wellness Rx, Cultural Lens, Messages, Booking, Journal, Settings

## Demo accounts (password: `password`)
- `admin@kel.health` (admin)
- `ferdinand@kel.health`, `kemi@kel.health`, `david@kel.health` (providers)
- `maya@example.com` and 9 other diverse patients

## Run
- API: `pnpm --filter @workspace/api-server dev`
- Web: `pnpm --filter @workspace/kel-health dev`
- Schema push: `pnpm --filter @workspace/db push`

## Database (15 tables)
practices, users, providers, patients, wellness_checkins, care_plans, care_plan_history, wellness_rx, sessions, appointments, messages, wellness_visits, daily_content, patient_saved_content, patient_journal, patient_notifications.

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

## Key features
- 5-domain wellness check-ins with radar + trendline visualization
- Wellness Rx with PDF download via pdfkit
- 5-step session flow with required-step gating (check-in / clinical discussion / care plan)
- Cultural Lens (identity, language, faith, family, history, strengths, match preference)
- Provider matching by language + cultural background
- Secure patient↔provider messaging
- Role-aware sidebar nav and routing
