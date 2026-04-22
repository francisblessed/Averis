# Kel Holistic Care Platform

## Overview
Kel Holistic Care Platform is a full-stack SaaS designed for comprehensive, culturally-sensitive clinical care across five key domains: Mind, Body, Nutrition, Spirit, and Community. It aims to provide whole-person care, incorporating cultural affirmation into its services. The platform supports various user roles, including Admins, Providers, and Patients, offering tailored dashboards and functionalities for each. Key capabilities include wellness check-ins, personalized care plans, a robust patient self-tracking system, a gamification and rewards system to encourage engagement, and a marketplace for verified wellness providers. The project envisions becoming a leading platform for inclusive and holistic health management.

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