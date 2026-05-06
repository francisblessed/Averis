import { db, practices, users, providers, patients, marketplaceProviders, careNavigatorProfiles } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { hashPassword } from "./lib/auth";
import { sql } from "drizzle-orm";

interface DemoAccount {
  email: string;
  password: string;
  name: string;
  role: "admin" | "provider" | "patient" | "marketplace_provider" | "care_navigator";
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: "admin@kelhealthandwellness.com",
    password: "KelAdmin2025!",
    name: "Kel Admin",
    role: "admin",
  },
  {
    email: "ferdinand@kel.health",
    password: "KelProvider2025!",
    name: "Dr. Ferdinand Osuagwu",
    role: "provider",
  },
  {
    email: "provider@kelhealthandwellness.com",
    password: "KelProvider2025!",
    name: "Dr. Demo Provider",
    role: "provider",
  },
  {
    email: "maya@example.com",
    password: "KelPatient2025!",
    name: "Maya Reyes",
    role: "patient",
  },
  {
    email: "patient@kelhealthandwellness.com",
    password: "KelPatient2025!",
    name: "Demo Patient",
    role: "patient",
  },
  {
    email: "marcus@demo.provider",
    password: "KelMarket2025!",
    name: "Marcus DeLeon, LPC",
    role: "marketplace_provider",
  },
  {
    email: "amara@demo.provider",
    password: "KelMarket2025!",
    name: "Dr. Amara Okonkwo",
    role: "marketplace_provider",
  },
  {
    email: "joy@demo.provider",
    password: "KelMarket2025!",
    name: "Sister Joy Mensah",
    role: "marketplace_provider",
  },
  {
    email: "navigator@kel.health",
    password: "KelNavigator2025!",
    name: "Amara Osei, RN",
    role: "care_navigator",
  },
];

export async function ensureDemoAccounts(): Promise<void> {
  const [practice] = await db.select().from(practices).limit(1);
  if (!practice) {
    console.log("[startup] No practice found — skipping demo account setup.");
    return;
  }
  const practiceId = practice.id;

  const [firstProvider] = await db.select().from(providers).limit(1);

  for (const demo of DEMO_ACCOUNTS) {
    const passwordHash = await hashPassword(demo.password);

    const [existing] = await db
      .select({ id: users.id, role: users.role })
      .from(users)
      .where(eq(users.email, demo.email))
      .limit(1);

    if (existing) {
      // Always sync password so demo credentials stay correct
      await db
        .update(users)
        .set({ passwordHash })
        .where(eq(users.email, demo.email));
      console.log(`[startup] Synced password for: ${demo.email}`);
      continue;
    }

    const [newUser] = await db
      .insert(users)
      .values({ email: demo.email, passwordHash, name: demo.name, role: demo.role, practiceId })
      .returning();

    if (demo.role === "provider") {
      await db.insert(providers).values({
        userId: newUser.id,
        practiceId,
        credentials: "PMHNP-BC",
        languages: ["English"],
        culturalBackgrounds: ["Demo"],
        specializations: ["General"],
        bio: "Demo provider account for testing.",
      });
    }

    if (demo.role === "care_navigator") {
      // Check if a profile already exists
      const existing = await db.execute(
        sql`SELECT id FROM care_navigator_profiles WHERE user_id = ${newUser.id} LIMIT 1`
      );
      if (!existing.rows[0]) {
        await db.insert(careNavigatorProfiles).values({
          userId: newUser.id,
          supervisingProviderId: firstProvider?.userId ?? null,
          licenseType: "RN",
          organization: "Kel Health & Wellness",
          status: "active",
        });
        // Auto-assign demo patients to this navigator
        const demoPatients = await db.select({ id: patients.id }).from(patients).limit(2);
        for (const dp of demoPatients) {
          await db.execute(
            sql`INSERT INTO care_navigator_assignments (patient_id, navigator_id, assigned_by_provider_id, status)
                VALUES (${dp.id}, ${newUser.id}, ${firstProvider?.userId ?? null}, 'active')
                ON CONFLICT DO NOTHING`
          );
        }
      }
    }

    if (demo.role === "patient" && firstProvider) {
      await db.insert(patients).values({
        userId: newUser.id,
        practiceId,
        assignedProviderId: firstProvider.id,
        reasonForVisit: "Demo patient account",
        matchPreference: "yes",
      });
    }

    console.log(`[startup] Created demo account: ${demo.email} (${demo.role})`);
  }

  // ── Auto-approve all pending marketplace providers (demo mode) ──────────────
  try {
    const pendingProviders = await db
      .select({ id: marketplaceProviders.id, displayName: marketplaceProviders.displayName, credentialDocUrl: marketplaceProviders.credentialDocUrl, idDocUrl: marketplaceProviders.idDocUrl })
      .from(marketplaceProviders)
      .where(inArray(marketplaceProviders.status, ["pending", "draft", "under_review"]));

    for (const mp of pendingProviders) {
      let tier = "self_reported";
      if (mp.credentialDocUrl && mp.idDocUrl) tier = "fully_verified";
      else if (mp.credentialDocUrl) tier = "credential_verified";

      await db
        .update(marketplaceProviders)
        .set({
          status: "verified",
          verificationTier: tier,
          verifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(marketplaceProviders.id, mp.id));

      console.log(`[startup] Auto-approved marketplace provider: ${mp.displayName} (tier: ${tier})`);
    }
  } catch (e) {
    console.warn("[startup] Could not auto-approve marketplace providers:", e);
  }
}
