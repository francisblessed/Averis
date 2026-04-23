import { Router, type IRouter } from "express";
import { db, marketplaceProviders, users, wellnessPackagePayments, wellnessPackages, wellnessPackageItems, directSessionPayments } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getStripeClient, getStripePublishableKey, isStripeConfigured, StripeNotConfiguredError } from "../stripeClient";
import {
  sendEmail,
  emailPaymentConfirmed,
  emailPaymentFailed,
  emailSubscriptionCanceled,
  emailSubscriptionUpdated,
  emailPackageActivated,
  emailPayoutSent,
} from "../lib/email";

const router: IRouter = Router();

// ── Plan definitions ───────────────────────────────────────────────────────────
export const PLANS = [
  {
    id: "basic",
    name: "Basic Listing",
    monthlyPrice: 4900,
    annualPrice: 49000,
    currency: "usd",
    stripePriceIdMonthly: process.env.STRIPE_PRICE_BASIC_MONTHLY ?? null,
    stripePriceIdAnnual: process.env.STRIPE_PRICE_BASIC_ANNUAL ?? null,
    badge: null,
    highlight: false,
    maxProfiles: 1,
    who: "Solo wellness providers — yoga instructors, nutritionists, life coaches, somatic therapists, coaches",
    features: [
      "Verified provider badge on public profile",
      "Listed in patient search and discovery",
      "Receive patient connection requests",
      "Basic messaging with connected patients",
      "Listed as Wellness Rx recipient",
      "Basic analytics: profile views, connection requests received",
      "Up to 1 provider profile",
    ],
  },
  {
    id: "pro",
    name: "Pro Provider",
    monthlyPrice: 12400,
    annualPrice: 124000,
    currency: "usd",
    stripePriceIdMonthly: process.env.STRIPE_PRICE_PRO_MONTHLY ?? null,
    stripePriceIdAnnual: process.env.STRIPE_PRICE_PRO_ANNUAL ?? null,
    badge: "Most Popular",
    highlight: true,
    maxProfiles: 3,
    who: "Established wellness businesses — studios, gyms, nutrition practices, group wellness providers",
    features: [
      "Everything in Basic",
      "Priority placement in search results",
      "Build and offer independent Wellness Packages",
      "Detailed analytics dashboard",
      "Direct Wellness Rx inbox with priority routing",
      "Featured in 'Recommended Providers' section once per month",
      "Up to 3 team member profiles",
      "Practice/studio photos (up to 10)",
    ],
  },
  {
    id: "clinical",
    name: "Clinical Provider",
    monthlyPrice: 17400,
    annualPrice: 174000,
    currency: "usd",
    stripePriceIdMonthly: process.env.STRIPE_PRICE_CLINICAL_MONTHLY ?? null,
    stripePriceIdAnnual: process.env.STRIPE_PRICE_CLINICAL_ANNUAL ?? null,
    badge: null,
    highlight: false,
    maxProfiles: 5,
    who: "Licensed clinicians from other practices — PMHNP, LCSW, LMFT, LPC, PhD/PsyD",
    features: [
      "Everything in Pro",
      "Full Kel 5-Domain Wellness Check-In tool for your patients",
      "Build and update Kel Care Plans for your caseload",
      "Issue Wellness Rx to patients in your own practice",
      "Collaborative Care messaging with Kel Health providers",
      "Clinical outcome data reports (monthly)",
      "Two-way Wellness Rx — send referrals to Kel Health clinical providers",
      "Up to 5 team member profiles",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise Partner",
    monthlyPrice: 29900,
    annualPrice: 299000,
    currency: "usd",
    stripePriceIdMonthly: process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY ?? null,
    stripePriceIdAnnual: process.env.STRIPE_PRICE_ENTERPRISE_ANNUAL ?? null,
    badge: "Partner",
    highlight: false,
    maxProfiles: null,
    who: "Group practices, wellness centers, community health orgs, large gyms with multiple providers",
    features: [
      "Everything in Clinical",
      "Unlimited team member profiles",
      "Custom practice branding on profile page",
      "Dedicated account support",
      "Co-marketing with Kel Health (email campaigns & social posts)",
      "First access to new platform features",
      "Verified Partner Practice badge",
      "Custom analytics reports (downloadable CSV)",
      "Direct integration with Kel Health's referral pipeline",
    ],
  },
] as const;

// ── Helpers ────────────────────────────────────────────────────────────────────
function stripeNotAvailable(res: any) {
  return res.status(503).json({
    error: "Payment processing is not yet configured. Please add your Stripe API keys to enable billing.",
    stripeConfigured: false,
  });
}

async function getProviderProfile(userId: string) {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.userId, userId))
    .limit(1);
  return profile ?? null;
}

async function getOrCreateStripeCustomer(userId: string, profile: any): Promise<string> {
  if (profile.stripeCustomerId) return profile.stripeCustomerId;

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const stripe = getStripeClient();
  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name,
    metadata: { userId, marketplaceProviderId: profile.id },
  });
  await db
    .update(marketplaceProviders)
    .set({ stripeCustomerId: customer.id, updatedAt: new Date() })
    .where(eq(marketplaceProviders.id, profile.id));
  return customer.id;
}

// ── GET /marketplace/billing/plans ────────────────────────────────────────────
router.get("/marketplace/billing/plans", requireAuth, (_req, res) => {
  res.json({
    plans: PLANS.map((p) => ({ ...p })),
    stripeConfigured: isStripeConfigured(),
  });
});

// ── GET /marketplace/billing/subscription ─────────────────────────────────────
router.get("/marketplace/billing/subscription", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  const profile = await getProviderProfile(req.user!.id);
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  const plan = PLANS.find((p) => p.id === profile.subscriptionTier) ?? null;

  let stripeSubscription: any = null;
  if (profile.stripeSubscriptionId && isStripeConfigured()) {
    try {
      const stripe = getStripeClient();
      stripeSubscription = await stripe.subscriptions.retrieve(profile.stripeSubscriptionId);
    } catch {
      stripeSubscription = null;
    }
  }

  return res.json({
    subscriptionTier: profile.subscriptionTier,
    subscriptionStatus: profile.subscriptionStatus,
    stripeSubscriptionId: profile.stripeSubscriptionId,
    stripeCustomerId: profile.stripeCustomerId,
    connectOnboardingComplete: profile.connectOnboardingComplete,
    stripeConnectAccountId: profile.stripeConnectAccountId,
    paymentFailedAt: profile.paymentFailedAt,
    cancelAtPeriodEnd: profile.cancelAtPeriodEnd,
    currentPeriodEnd: profile.currentPeriodEnd,
    plan,
    stripeSubscription,
    stripeConfigured: isStripeConfigured(),
  });
});

// ── POST /marketplace/billing/checkout ────────────────────────────────────────
router.post("/marketplace/billing/checkout", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  if (!isStripeConfigured()) return stripeNotAvailable(res);

  const { planId, interval = "month" } = req.body ?? {};
  const plan = PLANS.find((p) => p.id === planId);
  if (!plan) return res.status(400).json({ error: "Invalid plan" });

  const priceId = interval === "year" ? plan.stripePriceIdAnnual : plan.stripePriceIdMonthly;
  if (!priceId) {
    return res.status(503).json({ error: "Stripe price ID not configured for this plan. Run the seed-products script first.", stripeConfigured: true });
  }

  try {
    const profile = await getProviderProfile(req.user!.id);
    if (!profile) return res.status(404).json({ error: "Profile not found" });

    const customerId = await getOrCreateStripeCustomer(req.user!.id, profile);
    const stripe = getStripeClient();

    const host = `${req.protocol}://${req.get("host")}`;
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      billing_address_collection: "required",
      success_url: `${host}/billing?session_id={CHECKOUT_SESSION_ID}&status=success`,
      cancel_url: `${host}/pricing?status=canceled`,
      metadata: { marketplaceProviderId: profile.id, planId, interval },
    });

    return res.json({ url: session.url });
  } catch (err: any) {
    if (err instanceof StripeNotConfiguredError) return stripeNotAvailable(res);
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /marketplace/billing/portal ──────────────────────────────────────────
router.post("/marketplace/billing/portal", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  if (!isStripeConfigured()) return stripeNotAvailable(res);

  try {
    const profile = await getProviderProfile(req.user!.id);
    if (!profile) return res.status(404).json({ error: "Profile not found" });
    if (!profile.stripeCustomerId) {
      return res.status(400).json({ error: "No billing account found. Please subscribe to a plan first." });
    }

    const stripe = getStripeClient();
    const host = `${req.protocol}://${req.get("host")}`;
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: profile.stripeCustomerId,
      return_url: `${host}/billing`,
    });

    return res.json({ url: portalSession.url });
  } catch (err: any) {
    if (err instanceof StripeNotConfiguredError) return stripeNotAvailable(res);
    return res.status(500).json({ error: err.message });
  }
});

// ── GET /marketplace/billing/invoices ─────────────────────────────────────────
router.get("/marketplace/billing/invoices", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  if (!isStripeConfigured()) return res.json({ invoices: [], stripeConfigured: false });

  try {
    const profile = await getProviderProfile(req.user!.id);
    if (!profile || !profile.stripeCustomerId) return res.json({ invoices: [] });

    const stripe = getStripeClient();
    const { data: invoices } = await stripe.invoices.list({
      customer: profile.stripeCustomerId,
      limit: 6,
    });

    const safe = invoices.map((inv) => ({
      id: inv.id,
      number: inv.number,
      status: inv.status,
      amountDue: inv.amount_due,
      amountPaid: inv.amount_paid,
      currency: inv.currency,
      created: inv.created,
      periodStart: inv.period_start,
      periodEnd: inv.period_end,
      hostedInvoiceUrl: inv.hosted_invoice_url,
      invoicePdf: inv.invoice_pdf,
    }));

    return res.json({ invoices: safe, stripeConfigured: true });
  } catch (err: any) {
    if (err instanceof StripeNotConfiguredError) return res.json({ invoices: [], stripeConfigured: false });
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /marketplace/billing/connect/onboard ─────────────────────────────────
router.post("/marketplace/billing/connect/onboard", requireAuth, requireRole("marketplace_provider"), async (req, res) => {
  if (!isStripeConfigured()) return stripeNotAvailable(res);

  try {
    const profile = await getProviderProfile(req.user!.id);
    if (!profile) return res.status(404).json({ error: "Profile not found" });

    const stripe = getStripeClient();
    let accountId = profile.stripeConnectAccountId;

    if (!accountId) {
      const [user] = await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1);
      const account = await stripe.accounts.create({
        type: "express",
        email: user.email,
        metadata: { userId: req.user!.id, marketplaceProviderId: profile.id },
      });
      accountId = account.id;
      await db
        .update(marketplaceProviders)
        .set({ stripeConnectAccountId: accountId, updatedAt: new Date() })
        .where(eq(marketplaceProviders.id, profile.id));
    }

    const host = `${req.protocol}://${req.get("host")}`;
    const link = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${host}/billing?connect=refresh`,
      return_url: `${host}/billing?connect=complete`,
      type: "account_onboarding",
    });

    return res.json({ url: link.url });
  } catch (err: any) {
    if (err instanceof StripeNotConfiguredError) return stripeNotAvailable(res);
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /api/stripe/webhook (registered in app.ts BEFORE express.json()) ─────
export async function handleStripeWebhook(payload: Buffer, signature: string): Promise<void> {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) throw new Error("STRIPE_WEBHOOK_SECRET not configured");

  let event: any;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (err: any) {
    throw new Error(`Webhook signature verification failed: ${err.message}`);
  }

  const data = event.data.object as any;
  const host = process.env.APP_BASE_URL ?? "https://app.kel.health";

  switch (event.type) {
    case "checkout.session.completed": {
      const meta = data.metadata ?? {};

      // ── Provider subscription checkout ──────────────────────────────────────
      if (meta.type !== "wellness_package" && meta.type !== "direct_session" && meta.marketplaceProviderId && meta.planId) {
        await db
          .update(marketplaceProviders)
          .set({
            subscriptionTier: meta.planId,
            subscriptionStatus: "active",
            stripeSubscriptionId: data.subscription,
            updatedAt: new Date(),
          })
          .where(eq(marketplaceProviders.id, meta.marketplaceProviderId));
      }

      // ── Wellness package payment ────────────────────────────────────────────
      if (meta.type === "wellness_package" && meta.packageId) {
        const pi = data.payment_intent;
        await db
          .update(wellnessPackagePayments)
          .set({ status: "paid", stripePaymentIntentId: pi, paidAt: new Date() })
          .where(eq(wellnessPackagePayments.stripeSessionId, data.id));

        await db
          .update(wellnessPackages)
          .set({ paymentStatus: "paid", stripePaymentIntentId: pi, paidAt: new Date(), activatedAt: new Date(), status: "active", updatedAt: new Date() })
          .where(eq(wellnessPackages.id, meta.packageId));

        const [pkg] = await db.select().from(wellnessPackages).where(eq(wellnessPackages.id, meta.packageId)).limit(1);
        const items = await db.select().from(wellnessPackageItems).where(eq(wellnessPackageItems.packageId, meta.packageId));

        if (data.customer_email && pkg) {
          const emailItems = items.map((i) => ({
            label: `${i.serviceDescription} (×${i.sessionCount})`,
            amount: `$${(i.totalPrice / 100).toFixed(2)}`,
          }));
          const email = emailPackageActivated({
            patientName: "there",
            packageName: pkg.name,
            items: emailItems,
            total: `$${(pkg.totalAmount / 100).toFixed(2)}`,
            dashboardUrl: `${host}/packages/${pkg.id}`,
          });
          await sendEmail({ to: data.customer_email, ...email });
        }
      }

      // ── Direct session payment ──────────────────────────────────────────────
      if (meta.type === "direct_session") {
        const pi = data.payment_intent;
        await db
          .update(directSessionPayments)
          .set({ status: "paid", stripePaymentIntentId: pi, paidAt: new Date() })
          .where(eq(directSessionPayments.stripeSessionId, data.id));
      }
      break;
    }

    case "customer.subscription.updated": {
      const profile = await getProfileByCustomerId(data.customer);
      if (profile) {
        const oldTier = profile.subscriptionTier;
        const newTier = data.metadata?.planId ?? profile.subscriptionTier;
        await db
          .update(marketplaceProviders)
          .set({
            subscriptionStatus: data.status === "active" ? "active" : data.status === "past_due" ? "past_due" : "inactive",
            subscriptionTier: newTier,
            cancelAtPeriodEnd: data.cancel_at_period_end ?? false,
            currentPeriodEnd: data.current_period_end ? new Date(data.current_period_end * 1000) : null,
            updatedAt: new Date(),
          })
          .where(eq(marketplaceProviders.id, profile.id));

        if (oldTier !== newTier) {
          const [user] = await db.select().from(users).where(eq(users.id, profile.userId)).limit(1);
          if (user) {
            const PLAN_NAMES: Record<string, string> = { basic: "Basic Listing", pro: "Pro Provider", clinical: "Pro+Clinical", enterprise: "Enterprise Partner" };
            const PLAN_PRICES: Record<string, string> = { basic: "$49/mo", pro: "$124/mo", clinical: "$174/mo", enterprise: "$299/mo" };
            const email = emailSubscriptionUpdated({
              name: user.name,
              oldPlan: PLAN_NAMES[oldTier ?? ""] ?? (oldTier ?? "none"),
              newPlan: PLAN_NAMES[newTier ?? ""] ?? (newTier ?? "none"),
              newPrice: PLAN_PRICES[newTier ?? ""] ?? "",
              billingUrl: `${host}/billing`,
            });
            await sendEmail({ to: user.email, ...email });
          }
        }
      }
      break;
    }

    case "customer.subscription.deleted": {
      const profile = await getProfileByCustomerId(data.customer);
      if (profile) {
        await db
          .update(marketplaceProviders)
          .set({
            subscriptionStatus: "inactive",
            subscriptionTier: null,
            stripeSubscriptionId: null,
            updatedAt: new Date(),
          })
          .where(eq(marketplaceProviders.id, profile.id));

        const [user] = await db.select().from(users).where(eq(users.id, profile.userId)).limit(1);
        if (user) {
          const email = emailSubscriptionCanceled({ name: user.name, reactivateUrl: `${host}/pricing` });
          await sendEmail({ to: user.email, ...email });
        }
      }
      break;
    }

    case "invoice.payment_failed": {
      const profile = await getProfileByCustomerId(data.customer);
      if (profile) {
        await db
          .update(marketplaceProviders)
          .set({ subscriptionStatus: "past_due", paymentFailedAt: new Date(), updatedAt: new Date() })
          .where(eq(marketplaceProviders.id, profile.id));

        const [user] = await db.select().from(users).where(eq(users.id, profile.userId)).limit(1);
        if (user) {
          const email = emailPaymentFailed({ name: user.name, updateUrl: `${host}/billing` });
          await sendEmail({ to: user.email, ...email });
        }
      }
      break;
    }

    case "invoice.payment_succeeded": {
      const profile = await getProfileByCustomerId(data.customer);
      if (profile) {
        const PLAN_NAMES: Record<string, string> = { basic: "Basic Listing", pro: "Pro Provider", clinical: "Pro+Clinical", enterprise: "Enterprise Partner" };
        await db
          .update(marketplaceProviders)
          .set({ subscriptionStatus: "active", paymentFailedAt: null, updatedAt: new Date() })
          .where(eq(marketplaceProviders.id, profile.id));

        const [user] = await db.select().from(users).where(eq(users.id, profile.userId)).limit(1);
        if (user) {
          const amountPaid = `$${((data.amount_paid ?? 0) / 100).toFixed(2)}`;
          const planName = PLAN_NAMES[profile.subscriptionTier ?? ""] ?? (profile.subscriptionTier ?? "Subscription");
          const email = emailPaymentConfirmed({
            name: user.name,
            planName,
            amount: amountPaid,
            invoiceUrl: data.hosted_invoice_url ?? undefined,
          });
          await sendEmail({ to: user.email, ...email });
        }
      }
      break;
    }

    case "account.updated": {
      if (data.details_submitted) {
        const [profile] = await db
          .select()
          .from(marketplaceProviders)
          .where(eq(marketplaceProviders.stripeConnectAccountId, data.id))
          .limit(1);
        if (profile) {
          await db
            .update(marketplaceProviders)
            .set({ connectOnboardingComplete: true, updatedAt: new Date() })
            .where(eq(marketplaceProviders.id, profile.id));
        }
      }
      break;
    }

    case "transfer.created": {
      const meta = data.metadata ?? {};
      if (meta.marketplaceProviderId) {
        const [profile] = await db
          .select()
          .from(marketplaceProviders)
          .where(eq(marketplaceProviders.id, meta.marketplaceProviderId))
          .limit(1);
        if (profile) {
          const [user] = await db.select().from(users).where(eq(users.id, profile.userId)).limit(1);
          if (user) {
            const amount = `$${((data.amount ?? 0) / 100).toFixed(2)}`;
            const arrival = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
            const email = emailPayoutSent({ providerName: user.name, amount, expectedArrival: arrival, dashboardUrl: `${host}/` });
            await sendEmail({ to: user.email, ...email });
          }
        }
      }
      break;
    }
  }
}

async function getProfileByCustomerId(customerId: string) {
  const [profile] = await db
    .select()
    .from(marketplaceProviders)
    .where(eq(marketplaceProviders.stripeCustomerId, customerId))
    .limit(1);
  return profile ?? null;
}

export default router;
