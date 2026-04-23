import Stripe from "stripe";

const STRIPE_NOT_CONFIGURED = "STRIPE_NOT_CONFIGURED";

export class StripeNotConfiguredError extends Error {
  constructor() {
    super(STRIPE_NOT_CONFIGURED);
    this.name = "StripeNotConfiguredError";
  }
}

export function isStripeConfigured(): boolean {
  return !!process.env.STRIPE_SECRET_KEY;
}

export function getStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new StripeNotConfiguredError();
  }
  return new Stripe(secretKey, { apiVersion: "2025-04-30.basil" });
}

export function getStripePublishableKey(): string {
  const key = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!key) throw new StripeNotConfiguredError();
  return key;
}
