# Kel Holistic Care Platform

A full-stack production SaaS for whole-person, culturally-affirmed clinical care across the **5 Kel Domains**: Mind, Body, Nutrition, Spirit, Community.

## Stack
- **Backend**: Express + Drizzle ORM + PostgreSQL + JWT/bcrypt + pdfkit
- **Frontend**: React + Vite + Tailwind v4 + TanStack Query + wouter + Recharts
- **Branding**: Navy `#0A1628` / Teal `#00B4A0` / Coral `#FF6B5C`, Inter font

## Roles
- **Admin** — Practice dashboard, providers, patients
- **Provider** — Today queue, panel, patient detail (5 tabs), 5-step session flow, Wellness Rx
- **Patient** — Dashboard, Wellness Map, Care Plan, Wellness Rx, Cultural Lens, Messages, Booking

## Demo accounts (password: `password`)
- `admin@kel.health` (admin)
- `ferdinand@kel.health`, `kemi@kel.health`, `david@kel.health` (providers)
- `maya@example.com` and 9 other diverse patients

## Run
- API: `pnpm --filter @workspace/api-server dev`
- Web: `pnpm --filter @workspace/kel-health dev`
- Seed (idempotent): `pnpm exec tsx artifacts/api-server/src/seed.ts`
- Schema push: `pnpm --filter @workspace/db push`

## Database (11 tables)
practices, users, providers, patients, wellness_checkins, care_plans, care_plan_history, wellness_rx, sessions, appointments, messages.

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
- Visit types: Therapy, Medical, Gym/Fitness, Yoga/Pilates, Nutritionist, Community Group, Spiritual Practice, Meditation, Acupuncture/Alt Care, Support Group, Other.

## Key features
- 5-domain wellness check-ins with radar + trendline visualization
- Versioned Care Plan (history on every save)
- Wellness Rx with PDF download via pdfkit
- 5-step session flow with required-step gating (check-in / clinical discussion / care plan)
- Cultural Lens (identity, language, faith, family, history, strengths, match preference)
- Provider matching by language + cultural background
- Secure patient↔provider messaging
- Role-aware sidebar nav and routing
