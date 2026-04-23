import { Router, type IRouter } from "express";
import { db, wellnessPackages, wellnessPackageItems, wellnessPackagePayments, wellnessPackagePayouts, directSessionPayments, marketplaceProviders, patients, users } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getStripeClient, isStripeConfigured, StripeNotConfiguredError } from "../stripeClient";

const router: IRouter = Router();

function stripeNotAvailable(res: any) {
  return res.status(503).json({
    error: "Payment processing is not yet configured.",
    stripeConfigured: false,
  });
}

// ── GET /packages — patient's packages ────────────────────────────────────────
router.get("/packages", requireAuth, requireRole("patient"), async (req, res) => {
  const [patient] = await db.select().from(patients).where(eq(patients.userId, req.user!.id)).limit(1);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const pkgs = await db
    .select()
    .from(wellnessPackages)
    .where(eq(wellnessPackages.patientId, patient.id));

  const withItems = await Promise.all(
    pkgs.map(async (pkg) => {
      const items = await db
        .select()
        .from(wellnessPackageItems)
        .where(eq(wellnessPackageItems.packageId, pkg.id));

      const providerIds = items
        .map((i) => i.marketplaceProviderId)
        .filter(Boolean) as string[];

      const providers: Record<string, string> = {};
      if (providerIds.length) {
        const rows = await db
          .select({ id: marketplaceProviders.id, displayName: marketplaceProviders.displayName })
          .from(marketplaceProviders)
          .where(eq(marketplaceProviders.id, providerIds[0]));
        rows.forEach((r) => { providers[r.id] = r.displayName; });
      }

      return { ...pkg, items: items.map((i) => ({ ...i, providerName: i.marketplaceProviderId ? (providers[i.marketplaceProviderId] ?? "Provider") : null })) };
    }),
  );

  return res.json(withItems);
});

// ── GET /packages/:id ─────────────────────────────────────────────────────────
router.get("/packages/:id", requireAuth, async (req, res) => {
  const [pkg] = await db
    .select()
    .from(wellnessPackages)
    .where(eq(wellnessPackages.id, req.params.id))
    .limit(1);

  if (!pkg) return res.status(404).json({ error: "Package not found" });

  const items = await db
    .select()
    .from(wellnessPackageItems)
    .where(eq(wellnessPackageItems.packageId, pkg.id));

  const providerIds = [...new Set(items.map((i) => i.marketplaceProviderId).filter(Boolean) as string[])];
  const providerMap: Record<string, any> = {};
  for (const pid of providerIds) {
    const [p] = await db
      .select({ id: marketplaceProviders.id, displayName: marketplaceProviders.displayName, providerType: marketplaceProviders.providerType, headshot: marketplaceProviders.headshot })
      .from(marketplaceProviders)
      .where(eq(marketplaceProviders.id, pid))
      .limit(1);
    if (p) providerMap[pid] = p;
  }

  const enrichedItems = items.map((i) => ({
    ...i,
    provider: i.marketplaceProviderId ? (providerMap[i.marketplaceProviderId] ?? null) : null,
  }));

  return res.json({ ...pkg, items: enrichedItems });
});

// ── POST /packages — create a package (marketplace_provider) ──────────────────
router.post("/packages", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const { name, goal, timeline, patientId, items = [] } = req.body ?? {};
  if (!name || !patientId) return res.status(400).json({ error: "name and patientId are required" });

  const [providerProfile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, req.user!.id))
    .limit(1);
  if (!providerProfile) return res.status(404).json({ error: "Provider profile not found" });

  const totalAmount = (items as any[]).reduce((sum: number, item: any) => sum + (item.totalPrice ?? 0), 0);

  const [pkg] = await db
    .insert(wellnessPackages)
    .values({
      name,
      goal: goal ?? null,
      timeline: timeline ?? null,
      patientId,
      createdByProviderId: providerProfile.id,
      totalAmount,
      platformFeePct: 12,
      status: "pending_patient_approval",
    })
    .returning();

  if (items.length) {
    await db.insert(wellnessPackageItems).values(
      (items as any[]).map((item: any) => ({
        packageId: pkg.id,
        marketplaceProviderId: item.marketplaceProviderId ?? null,
        serviceDescription: item.serviceDescription,
        sessionCount: item.sessionCount ?? 1,
        pricePerSession: item.pricePerSession ?? 0,
        totalPrice: item.totalPrice ?? 0,
      })),
    );
  }

  return res.status(201).json(pkg);
});

// ── POST /packages/:id/checkout — patient initiates purchase ─────────────────
router.post("/packages/:id/checkout", requireAuth, requireRole("patient"), async (req, res) => {
  if (!isStripeConfigured()) return stripeNotAvailable(res);

  const [pkg] = await db
    .select()
    .from(wellnessPackages)
    .where(eq(wellnessPackages.id, req.params.id))
    .limit(1);

  if (!pkg) return res.status(404).json({ error: "Package not found" });
  if (pkg.paymentStatus === "paid") return res.status(400).json({ error: "Package already paid for" });

  const [patient] = await db.select().from(patients).where(eq(patients.id, pkg.patientId!)).limit(1);
  const [user] = await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1);

  const items = await db
    .select()
    .from(wellnessPackageItems)
    .where(eq(wellnessPackageItems.packageId, pkg.id));

  if (!items.length) return res.status(400).json({ error: "Package has no items" });

  const { installments = false } = req.body ?? {};

  try {
    const stripe = getStripeClient();
    const host = `${req.protocol}://${req.get("host")}`;

    const lineItems = items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.serviceDescription,
          description: `${item.sessionCount} session${item.sessionCount !== 1 ? "s" : ""}`,
        },
        unit_amount: item.totalPrice,
      },
      quantity: 1,
    }));

    const platformFee = Math.round(pkg.totalAmount * (pkg.platformFeePct / 100));

    const sessionParams: any = {
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${host}/packages/${pkg.id}?payment=success`,
      cancel_url: `${host}/packages/${pkg.id}?payment=canceled`,
      customer_email: user.email,
      metadata: {
        packageId: pkg.id,
        patientId: patient?.id ?? "",
        platformFee: String(platformFee),
        type: "wellness_package",
      },
    };

    if (installments) {
      sessionParams.payment_intent_data = {
        metadata: { packageId: pkg.id, patientId: patient?.id ?? "", installments: "true" },
      };
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    await db
      .insert(wellnessPackagePayments)
      .values({
        packageId: pkg.id,
        patientId: patient!.id,
        stripeSessionId: session.id,
        totalAmount: pkg.totalAmount,
        platformFee,
        status: "pending",
      });

    return res.json({ url: session.url });
  } catch (err: any) {
    if (err instanceof StripeNotConfiguredError) return stripeNotAvailable(res);
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /packages/:id/direct-session-checkout ───────────────────────────────
router.post("/direct-session-checkout", requireAuth, requireRole("patient"), async (req, res) => {
  if (!isStripeConfigured()) return stripeNotAvailable(res);

  const { marketplaceProviderId, sessionType, amount } = req.body ?? {};
  if (!marketplaceProviderId || !sessionType || !amount) {
    return res.status(400).json({ error: "marketplaceProviderId, sessionType, and amount are required" });
  }

  const [patient] = await db.select().from(patients).where(eq(patients.userId, req.user!.id)).limit(1);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const [provider] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.id, marketplaceProviderId))
    .limit(1);
  if (!provider) return res.status(404).json({ error: "Provider not found" });

  const [user] = await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1);

  try {
    const stripe = getStripeClient();
    const host = `${req.protocol}://${req.get("host")}`;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${sessionType} with ${provider.displayName}`,
              description: `Direct session booking through Kel Health`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${host}/my-care-team?booking=success`,
      cancel_url: `${host}/marketplace/${marketplaceProviderId}?booking=canceled`,
      customer_email: user.email,
      payment_intent_data: {
        transfer_data: provider.stripeConnectAccountId
          ? { destination: provider.stripeConnectAccountId }
          : undefined,
        metadata: {
          type: "direct_session",
          patientId: patient.id,
          marketplaceProviderId,
          sessionType,
        },
      },
      metadata: {
        type: "direct_session",
        patientId: patient.id,
        marketplaceProviderId,
        sessionType,
      },
    });

    await db.insert(directSessionPayments).values({
      patientId: patient.id,
      marketplaceProviderId,
      sessionType,
      amount,
      stripeSessionId: session.id,
      status: "pending",
    });

    return res.json({ url: session.url });
  } catch (err: any) {
    if (err instanceof StripeNotConfiguredError) return stripeNotAvailable(res);
    return res.status(500).json({ error: err.message });
  }
});

export default router;
