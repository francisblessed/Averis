/**
 * Seed Stripe products and prices for Kel Health provider subscriptions.
 * Run with: pnpm --filter @workspace/api-server exec tsx src/seed-products.ts
 *
 * Requires STRIPE_SECRET_KEY environment variable to be set.
 */
import Stripe from "stripe";

const secretKey = process.env.STRIPE_SECRET_KEY;
if (!secretKey) {
  console.error("STRIPE_SECRET_KEY environment variable is required.");
  process.exit(1);
}

const stripe = new Stripe(secretKey, { apiVersion: "2025-04-30.basil" });

const PRODUCTS = [
  {
    name: "Basic Listing",
    description: "Solo wellness providers — yoga instructors, nutritionists, life coaches, somatic therapists",
    tier: "basic",
    monthlyAmount: 4900,
    annualAmount: 49000,
  },
  {
    name: "Pro Provider",
    description: "Established wellness businesses — studios, gyms, nutrition practices, group wellness providers",
    tier: "pro",
    monthlyAmount: 12400,
    annualAmount: 124000,
  },
  {
    name: "Clinical Provider",
    description: "Licensed clinicians from other practices — PMHNP, LCSW, LMFT, LPC, PhD/PsyD",
    tier: "clinical",
    monthlyAmount: 17400,
    annualAmount: 174000,
  },
  {
    name: "Enterprise Partner",
    description: "Group practices, wellness centers, community health orgs, large gyms with multiple providers",
    tier: "enterprise",
    monthlyAmount: 29900,
    annualAmount: 299000,
  },
] as const;

async function seedProducts() {
  console.log("Creating Kel Health subscription products in Stripe...\n");

  for (const p of PRODUCTS) {
    const existing = await stripe.products.search({
      query: `name:'${p.name}' AND active:'true'`,
    });

    let productId: string;
    if (existing.data.length > 0) {
      productId = existing.data[0].id;
      console.log(`✓ "${p.name}" already exists (${productId})`);
    } else {
      const product = await stripe.products.create({
        name: p.name,
        description: p.description,
        metadata: { tier: p.tier },
      });
      productId = product.id;
      console.log(`✓ Created "${p.name}" (${productId})`);
    }

    // Monthly price
    const existingMonthly = await stripe.prices.list({ product: productId, active: true, recurring: { interval: "month" } as any });
    if (existingMonthly.data.length === 0) {
      const monthlyPrice = await stripe.prices.create({
        product: productId,
        unit_amount: p.monthlyAmount,
        currency: "usd",
        recurring: { interval: "month" },
        metadata: { tier: p.tier, interval: "month" },
      });
      console.log(`  → Monthly price: $${(p.monthlyAmount / 100).toFixed(2)}/mo (${monthlyPrice.id})`);
      console.log(`     Set STRIPE_PRICE_${p.tier.toUpperCase()}_MONTHLY=${monthlyPrice.id}`);
    } else {
      console.log(`  → Monthly price already exists (${existingMonthly.data[0].id})`);
    }

    // Annual price (2 months free = 10x monthly)
    const existingAnnual = await stripe.prices.list({ product: productId, active: true, recurring: { interval: "year" } as any });
    if (existingAnnual.data.length === 0) {
      const annualPrice = await stripe.prices.create({
        product: productId,
        unit_amount: p.annualAmount,
        currency: "usd",
        recurring: { interval: "year" },
        metadata: { tier: p.tier, interval: "year" },
      });
      console.log(`  → Annual price: $${(p.annualAmount / 100).toFixed(2)}/yr (${annualPrice.id})`);
      console.log(`     Set STRIPE_PRICE_${p.tier.toUpperCase()}_ANNUAL=${annualPrice.id}`);
    } else {
      console.log(`  → Annual price already exists (${existingAnnual.data[0].id})`);
    }

    console.log();
  }

  console.log("Done! Copy the price IDs above into your environment variables.");
  console.log("Required env vars:");
  console.log("  STRIPE_SECRET_KEY=sk_...");
  console.log("  STRIPE_PUBLISHABLE_KEY=pk_...");
  console.log("  STRIPE_WEBHOOK_SECRET=whsec_...");
  for (const p of PRODUCTS) {
    console.log(`  STRIPE_PRICE_${p.tier.toUpperCase()}_MONTHLY=price_...`);
    console.log(`  STRIPE_PRICE_${p.tier.toUpperCase()}_ANNUAL=price_...`);
  }
}

seedProducts().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
