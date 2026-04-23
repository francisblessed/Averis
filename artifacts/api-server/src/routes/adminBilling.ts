import { Router, type IRouter } from "express";
import { db, marketplaceProviders } from "@workspace/db";
import { sql, eq, and, gte, lt } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getStripeClient, isStripeConfigured } from "../stripeClient";

const router: IRouter = Router();

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

// ── GET /admin/billing/stats ──────────────────────────────────────────────────
router.get("/admin/billing/stats", requireAuth, requireRole("admin"), async (_req, res) => {
  const now = new Date();
  const thisMonthStart = startOfMonth(now);
  const lastMonthStart = addMonths(thisMonthStart, -1);

  const allProviders = await db.select().from(marketplaceProviders);

  const activeProviders = allProviders.filter((p) => p.subscriptionStatus === "active");
  const failedProviders = allProviders.filter((p) => p.subscriptionStatus === "past_due" && p.paymentFailedAt);

  const tierMonthlyPrices: Record<string, number> = {
    basic: 4900,
    pro: 12400,
    clinical: 17400,
    enterprise: 29900,
  };

  const mrr = activeProviders.reduce((sum, p) => {
    return sum + (tierMonthlyPrices[p.subscriptionTier ?? ""] ?? 0);
  }, 0);

  const tierCounts: Record<string, number> = { basic: 0, pro: 0, clinical: 0, enterprise: 0 };
  for (const p of activeProviders) {
    if (p.subscriptionTier && tierCounts[p.subscriptionTier] !== undefined) {
      tierCounts[p.subscriptionTier]++;
    }
  }

  const canceledThisMonth = allProviders.filter((p) => {
    return p.subscriptionStatus === "inactive" && p.updatedAt >= thisMonthStart;
  }).length;
  const canceledLastMonth = allProviders.filter((p) => {
    return p.subscriptionStatus === "inactive" && p.updatedAt >= lastMonthStart && p.updatedAt < thisMonthStart;
  }).length;
  const activeLastMonth = allProviders.filter((p) => p.updatedAt < thisMonthStart && p.subscriptionStatus === "active").length;
  const churnRate = activeLastMonth > 0 ? Math.round((canceledThisMonth / activeLastMonth) * 100) : 0;

  const newThisMonth = allProviders.filter((p) => p.createdAt >= thisMonthStart && p.subscriptionStatus === "active").length;
  const newLastMonth = allProviders.filter((p) => p.createdAt >= lastMonthStart && p.createdAt < thisMonthStart && p.subscriptionStatus === "active").length;

  const connectedProviders = allProviders.filter((p) => p.stripeConnectAccountId && p.connectOnboardingComplete);

  let stripeStats: Record<string, any> = {};
  if (isStripeConfigured()) {
    try {
      const stripe = getStripeClient();
      const charges = await stripe.charges.list({ limit: 100, created: { gte: Math.floor(thisMonthStart.getTime() / 1000) } });
      const packageRevenue = charges.data
        .filter((c) => c.metadata?.type === "wellness_package" && c.paid)
        .reduce((s, c) => s + c.amount, 0);
      const payoutVolume = charges.data
        .filter((c) => c.metadata?.type === "direct_session" && c.paid)
        .reduce((s, c) => s + c.amount, 0);
      stripeStats = { packageRevenue, payoutVolume };
    } catch {
      stripeStats = { packageRevenue: 0, payoutVolume: 0 };
    }
  }

  const mrrHistory = Array.from({ length: 12 }, (_, i) => {
    const month = addMonths(thisMonthStart, -(11 - i));
    const label = month.toLocaleString("en-US", { month: "short", year: "2-digit" });
    const activeThen = allProviders.filter((p) => {
      return p.subscriptionStatus === "active" || (p.createdAt <= month && p.subscriptionStatus !== "inactive");
    });
    const mrrThen = activeThen.reduce((sum, p) => sum + (tierMonthlyPrices[p.subscriptionTier ?? ""] ?? 0), 0);
    return { month: label, mrr: mrrThen };
  });

  return res.json({
    mrr,
    mrrHistory,
    tierCounts,
    totalActive: activeProviders.length,
    failedPaymentCount: failedProviders.length,
    churnRate,
    newThisMonth,
    newLastMonth,
    connectedProvidersCount: connectedProviders.length,
    stripeConfigured: isStripeConfigured(),
    ...stripeStats,
  });
});

export default router;
