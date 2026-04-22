import { db, providers, patients, type Provider, type Patient } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { AuthedUser } from "./auth";

export const getProviderForUser = async (
  user: AuthedUser,
): Promise<Provider | null> => {
  if (user.role !== "provider") return null;
  const [p] = await db
    .select()
    .from(providers)
    .where(eq(providers.userId, user.id))
    .limit(1);
  return p ?? null;
};

export const getPatientForUser = async (
  user: AuthedUser,
): Promise<Patient | null> => {
  if (user.role !== "patient") return null;
  const [p] = await db
    .select()
    .from(patients)
    .where(eq(patients.userId, user.id))
    .limit(1);
  return p ?? null;
};
