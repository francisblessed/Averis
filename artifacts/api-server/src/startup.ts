import { db, practices, users, providers, patients } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword } from "./lib/auth";

interface DemoAccount {
  email: string;
  password: string;
  name: string;
  role: "admin" | "provider" | "patient";
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: "admin@kelhealthandwellness.com",
    password: "KelAdmin2025!",
    name: "Kel Admin",
    role: "admin",
  },
  {
    email: "provider@kelhealthandwellness.com",
    password: "KelProvider2025!",
    name: "Dr. Demo Provider",
    role: "provider",
  },
  {
    email: "patient@kelhealthandwellness.com",
    password: "KelPatient2025!",
    name: "Demo Patient",
    role: "patient",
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
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, demo.email))
      .limit(1);

    if (existing) continue;

    const passwordHash = await hashPassword(demo.password);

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
}
