# Threat Model

## Project Overview

Kel Health is a pnpm monorepo for a multi-role health and wellness platform. The production application consists of an Express API in `artifacts/api-server`, a React/Vite frontend in `artifacts/kel-health`, and a shared PostgreSQL/Drizzle data layer in `lib/db`.

The platform handles sensitive healthcare-adjacent data for patients, providers, administrators, and marketplace providers. Production traffic crosses from an untrusted browser client into authenticated API routes under `/api`, then into PostgreSQL and a small number of external services such as the CMS NPI registry lookup used during marketplace verification.

Assumptions for repeated scans:
- `artifacts/mockup-sandbox` is development-only and is not deployed to production unless production reachability is demonstrated.
- In production, `NODE_ENV` is `production`.
- TLS between clients and the deployed app is handled by the platform.

## Assets

- **User accounts and sessions** — JWT bearer tokens, password hashes, role assignments, and practice membership. Compromise allows impersonation and privilege escalation.
- **Patient health and wellness records** — patient demographics, cultural background, check-ins, care plans, appointments, journal entries, messages, activities, prescriptions, and session notes. This is the most sensitive application data.
- **Provider and marketplace verification records** — provider credentials, liability insurance links, government ID links, references, reviews, and verification notes. These records are sensitive and some fields are admin-only.
- **Practice-scoped business data** — provider rosters, patient assignments, practice analytics, and marketplace connection data. Exposure affects tenant isolation and clinical operations.
- **Application secrets and infrastructure credentials** — `DATABASE_URL`, JWT signing secret, and any future third-party API secrets. Compromise enables broad unauthorized access.

## Trust Boundaries

- **Browser to API** — all frontend input is untrusted. The API must authenticate callers and enforce authorization on every route using server-side checks.
- **Authenticated user to role-restricted routes** — patients, providers, admins, and marketplace providers have materially different privileges. Role checks must be enforced server-side rather than inferred from client behavior.
- **User to object-level data access** — routes that take `patientId`, `providerId`, review IDs, notification IDs, or other record identifiers must verify both tenant scope and ownership/assignment.
- **API to PostgreSQL** — the API has broad read/write access to high-sensitivity records. Query scope mistakes or injection flaws can expose or tamper with large amounts of PHI/PII.
- **API to external services** — marketplace verification calls the public NPI registry. External calls must use fixed destinations, bounded timeouts, and must not trust third-party responses for authorization decisions.
- **Browser to third-party content** — the frontend fetches map/search data directly from OpenStreetMap-derived services on the patient visits page. Third-party strings must be treated as untrusted and never inserted into HTML sinks.
- **Production to dev-only artifacts** — `artifacts/mockup-sandbox` should normally be ignored for production security conclusions unless the code becomes reachable from deployed entry points.

## Scan Anchors

- **Production entry points:** `artifacts/api-server/src/index.ts`, `artifacts/api-server/src/app.ts`, `artifacts/api-server/src/routes/*.ts`, `artifacts/kel-health/src/main.tsx`, `artifacts/kel-health/src/lib/api.ts`, `lib/db/src/index.ts`.
- **Highest-risk server areas:** `artifacts/api-server/src/lib/auth.ts`, `artifacts/api-server/src/lib/scope.ts`, `artifacts/api-server/src/routes/auth.ts`, `patients.ts`, `clinical.ts`, `visits.ts`, `activities.ts`, `dashboard.ts`, `marketplace.ts`.
- **Highest-risk client sinks:** `artifacts/kel-health/src/pages/patient/PatientVisits.tsx` and any future component that passes user- or third-party-controlled strings into `innerHTML`, `dangerouslySetInnerHTML`, or equivalent HTML-rendering APIs.
- **Surface split:** public routes are primarily `/auth/register`, `/auth/login`, and `/healthz`; most other routes are authenticated; admin-only marketplace actions live under `/marketplace/admin/*` but depend on trustworthy role assignment.
- **Current production exclusions:** `artifacts/mockup-sandbox/**` is dev-only, and `artifacts/kel-health/src/components/ui/chart.tsx` is currently not imported by the production frontend. Revisit that chart sink only if it becomes reachable.

## Threat Categories

### Spoofing

The application relies on JWT bearer tokens for all authenticated API access. The system must only issue privileged roles through trusted administrative workflows, and the API must reject insecure startup states such as missing production signing secrets. Session tokens must be signed with a strong secret that is never hardcoded or allowed to fall back to a development default.

### Tampering

Patients, providers, admins, and marketplace providers all submit writable JSON payloads that update database records directly. The API must treat every request body as untrusted, strictly constrain writable fields, and enforce server-side business rules so users cannot alter protected records, assignment relationships, verification state, or clinical data outside their authorization.

### Information Disclosure

The database stores sensitive wellness, cultural, and clinical records along with marketplace identity documents. Every route that reads patient or provider data must enforce both practice scoping and object ownership/assignment rules. Responses, logs, and PDFs must not expose records to unrelated authenticated users, other tenants, or non-admin marketplace users.

### Denial of Service

Public authentication and registration endpoints are internet-facing and can be abused for credential stuffing, account creation abuse, or resource exhaustion. The production API must apply bounded request sizes, reasonable authentication throttling or rate limits, and timeouts on external calls so unauthenticated or low-privilege callers cannot degrade availability.

### Elevation of Privilege

This project has multiple privilege boundaries: unauthenticated to authenticated, patient to provider, provider to admin, and regular marketplace profile access to admin-only verification data. The API must verify role, practice membership, and per-record ownership on every state-changing and data-reading route. Any route that trusts caller-supplied role, provider ID, patient ID, or practice context is security-critical and should be reviewed first in future scans.
