# Kel Holistic Care Platform

## Overview
Kel Holistic Care Platform is a full-stack SaaS designed for comprehensive, culturally-sensitive clinical care across five key domains: Mind, Body, Nutrition, Spirit, and Community. It aims to provide whole-person care, incorporating cultural affirmation into its services. The platform supports various user roles (Admins, Providers, Patients) with tailored dashboards and functionalities. Key capabilities include wellness check-ins, personalized care plans, patient self-tracking, gamification, and a marketplace for verified wellness providers. The project's vision is to become a leading platform for inclusive and holistic health management, with a dedicated investor demo highlighting revenue streams from SaaS, patient subscriptions, and provider retainers.

## User Preferences
I prefer iterative development, with a focus on delivering functional features incrementally. I appreciate clear and concise communication, avoiding overly technical jargon when possible. Please ask before making any major architectural changes or significant modifications to existing features. I value detailed explanations for complex implementations but prefer high-level summaries for routine updates.

## System Architecture
The platform utilizes a monorepo structure with a clear separation between frontend and backend.

- **Backend**: Built with Express.js, Drizzle ORM, and PostgreSQL for data persistence. Authentication is handled using JWT and bcrypt. PDF generation is managed by pdfkit.
- **Frontend**: Developed using React, Vite, Tailwind CSS v4, with TanStack Query for data fetching, wouter for routing, and Recharts for data visualization.
- **UI/UX**: Features a consistent brand identity with a Navy, Teal, and Coral color palette and the Inter font. Design prioritizes accessibility with ARIA attributes and focus-visible rings, ensuring a polished user experience with confirmation modals and toast notifications.
- **Database**: Comprises 23 tables managing practices, users, patient data, wellness activities, care plans, appointments, messages, content, intake screenings, patient history forms, care navigator coordination data, session safety events, and external clinical note uploads, with patient privacy as a core design principle.
- **Core Features**:
    - **5 Kel Domains**: Integration across Mind, Body, Nutrition, Spirit, and Community.
    - **Role-Based Access**: Distinct interfaces for Admin, Provider, Patient, Marketplace Provider, and **Care Navigator** roles.
    - **Wellness Tracking**: Includes wellness check-ins, a wellness visit tracker with geolocation, daily content, and comprehensive patient self-tracking.
    - **Clinical Workflow**: Supports a 5-step session flow, Wellness Rx generation, and secure patient-provider messaging.
    - **Engagement & Gamification**: A multi-level rewards system with points, medals, streak badges, and milestone achievements.
    - **Patient Dashboard**: Personalized with daily content, wellness radar, appointments, and care plan previews.
    - **Provider Marketplace**: A sub-platform for independent providers including a 9-step onboarding process with automated credential checks (NPI Registry validation), a 4-tier verification badge system, an Admin review queue, and advanced browse filters. Provider profiles feature dual star ratings (Overall + Cultural), availability status, and a computed cultural match score.
    - **Pre-Appointment Patient History Form**: 9-section comprehensive clinical history form triggered after booking. Sections cover: Reason for Visit, Current Symptoms (with severity sliders), Psychiatric History (including hospitalization and safety flags), Current Medications, Medical History, Substance Use, Family History, Social & Cultural Background, and Telehealth Safety (with required emergency contact). Auto-saves per section; provider is notified on completion. Provider's PatientDetail has a 7th "History" tab with read-only view, safety alerts, and "Mark Reviewed" action.
    - **Care Navigator Role**: A licensed clinical staff role (RN/LCSW) working under physician/NP supervision. Can view read-only care plans, domain scores, Wellness Rx, and patient history. Can send messages (labeled as Care Navigator), log contacts (call/message/video/email), and create coordination notes (visible only to care team). Cannot edit clinical data or issue Rx. Assigned by admin; supervision label on every note. Dashboard at `/` with alerts, today's tasks, assigned patients. Demo: `navigator@kel.health / KelNavigator2025!`
    - **Patient History Tab Enhancements**: Yellow/amber highlights on clinically significant sections (medications, hospitalization, substance use). "History Complete" green badge on patient list cards when history form is fully submitted.
    - **Telehealth Exclusion Criteria (Prompt 5)**: Place 1 — 5th step added to patient intake screening with 6 checkboxes (psychosis, self-care inability, withdrawal syndromes); blocks booking with amber "Telehealth Exclusion" screen if any of first 5 are selected. Place 2 — Step 0 Safety Check in every provider session (5 items); if any unchecked, shows amber alert with required clinical decision documentation + audit log via `session_safety_events` table; patient `safety_event_flag` set and visible as red banner in future sessions.
    - **External Clinical Note Uploads (Prompt 6)**: Providers can upload PDFs from external EHRs (SimplePractice, TherapyNotes, Epic) via "Uploads" tab (8th tab) in PatientDetail. Upload form with PDF-only validation (10 MB max), date of service, note type dropdown, brief summary (250 chars), EHR source. List view with download and soft-delete (with required deletion reason + audit). Max 50 uploads per patient. Files stored at `artifacts/api-server/uploads/clinical-notes/` with sanitized UUID filenames for HIPAA compliance.
    - **Mobile App (Expo React Native)**: A comprehensive patient-facing mobile application (`artifacts/kel-health-mobile`) with tab navigation for Home, Mind, Body, Spirit, and Me sections. It includes API-backed journal entries, mood tracking, meditation timers, step counters, meal logging, habit tracking, and a cultural identity profile.
- **Key System Integrations**: Seamless connections between self-tracking, gamification, and clinical workflows, including provider notifications for patient milestones and personalized patient prompts. Admin Trust & Safety features include audit logs, reports, and anomaly detection. Patient features include a Health Profile (Mind, Body, Nutrition, Spirit, Community tabs), Holistic Score Trends, and granular data permission controls for sharing information with providers.

## External Dependencies
- **PostgreSQL**: Primary database.
- **JWT**: For secure authentication.
- **bcrypt**: For password hashing.
- **pdfkit**: For PDF generation.
- **TanStack Query**: For frontend data fetching.
- **wouter**: For frontend routing.
- **Recharts**: For data visualization.
- **Leaflet.js**: For interactive maps.
- **OpenStreetMap**: Provides map data.
- **Overpass API**: Used for querying nearby wellness places.
- **Nominatim**: Geocoding service.
- **canvas-confetti**: For celebratory animations.
- **Web Audio API**: For audio feedback in gamification.