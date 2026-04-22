import { Router, type IRouter } from "express";
import { db, users, providers, patients, carePlans, practices, marketplaceProviders } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
} from "../lib/auth";

const router: IRouter = Router();

router.post("/auth/register", async (req, res) => {
  try {
    const { email, password, name, role, practiceId } = req.body ?? {};
    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    if (!["admin", "provider", "patient", "marketplace_provider"].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    if (existing) return res.status(409).json({ error: "Email already in use" });

    let pid = practiceId;
    if (!pid) {
      const [p] = await db.select().from(practices).limit(1);
      pid = p?.id;
    }
    if (!pid) return res.status(400).json({ error: "No practice configured" });

    const passwordHash = await hashPassword(password);
    const [user] = await db
      .insert(users)
      .values({
        email: email.toLowerCase(),
        passwordHash,
        name,
        role,
        practiceId: pid,
      })
      .returning();

    if (role === "provider") {
      await db.insert(providers).values({
        userId: user.id,
        practiceId: pid,
        credentials: req.body.credentials ?? "MD",
        languages: req.body.languages ?? ["English"],
        culturalBackgrounds: req.body.culturalBackgrounds ?? [],
        specializations: req.body.specializations ?? [],
        bio: req.body.bio ?? null,
      });
    } else if (role === "patient") {
      const [p] = await db
        .insert(patients)
        .values({
          userId: user.id,
          practiceId: pid,
          pronouns: req.body.pronouns ?? null,
          dateOfBirth: req.body.dateOfBirth ?? null,
          phone: req.body.phone ?? null,
          insuranceCarrier: req.body.insuranceCarrier ?? null,
          insuranceMemberId: req.body.insuranceMemberId ?? null,
          reasonForVisit: req.body.reasonForVisit ?? null,
          culturalIdentity: req.body.culturalIdentity ?? null,
          languages: req.body.languages ?? [],
          faithTradition: req.body.faithTradition ?? null,
          familyStructure: req.body.familyStructure ?? null,
          immigrationHistory: req.body.immigrationHistory ?? null,
          culturalStrengths: req.body.culturalStrengths ?? null,
          matchPreference: req.body.matchPreference ?? "no_preference",
        })
        .returning();
      await db.insert(carePlans).values({ patientId: p.id, practiceId: pid });
    } else if (role === "marketplace_provider") {
      await db.insert(marketplaceProviders).values({
        userId: user.id,
        legalName: name,
        displayName: name,
        status: "draft",
        onboardingStep: 1,
      });
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        practiceId: user.practiceId,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Register failed");
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password)
      return res.status(400).json({ error: "Missing credentials" });
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    if (!user) return res.status(401).json({ error: "Invalid credentials" });
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });
    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        practiceId: user.practiceId,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Login failed");
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
