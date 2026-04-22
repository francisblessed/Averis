# Kel Health & Wellness — Two-Portal Web App

A culturally-affirming psychiatry & wellness practice web app with two distinct portal experiences (Provider + Patient), built around the 5-domain Kel Holistic Care Preset (Mind, Body, Nutrition, Spirit, Community).

## Architecture
- **Single artifact** at `artifacts/kel-health` — React + Vite + TypeScript + Tailwind + shadcn/ui.
- **No backend** — state persists in `localStorage` under key `kel_health_store_v2` (see `src/lib/store.ts`).
- **Routing**: wouter, base from `import.meta.env.BASE_URL`. Welcome at `/`, provider at `/provider/*`, patient at `/patient/*`.
- **Charts**: recharts (RadarChart, RadialBarChart). **Animations**: framer-motion. **Icons**: lucide-react.

## Theme
- Colors set in `src/index.css`: warm earthy palette — terracotta primary, sage, amber, ivory, charcoal.
- Type: Playfair Display (serif headings) + DM Sans (body). No emojis anywhere.
- Domain accents: Mind=indigo, Body=emerald, Nutrition=amber, Spirit=terracotta, Community=rose.

## Pages
**Provider** (`/provider`): Dashboard, Patients list, Patient detail, Session flow stepper, Wellness Rx form, Cultural Lens reference, Onboarding checklist.
**Patient** (`/patient`): Dashboard, Wellness Map, Care Plan, My Wellness Rx, Journey timeline, About, Book a visit.

## Editing
- All shared logic in `src/lib/{store.ts,useStore.ts,domain.ts}`. The `store` object exposes `setRole`, `updatePatient`, `addWellnessRx`, `addSession`, `addBooking`, `toggleOnboarding`, `reset`.
- Reactive `useStore()` hook listens for the `kel-store-update` event.
