import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { Check, Loader2, Zap, AlertCircle, ArrowLeft } from "lucide-react";

type Plan = {
  id: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  badge: string | null;
  highlight: boolean;
  maxProfiles: number | null;
  who: string;
  features: string[];
};

function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(0)}`;
}

export default function MarketplacePricing() {
  const [, navigate] = useLocation();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [stripeConfigured, setStripeConfigured] = useState(true);
  const [interval, setInterval] = useState<"month" | "year">("month");
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [currentTier, setCurrentTier] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("status") === "canceled") {
      toast.error("Checkout was canceled. You can try again anytime.");
    }

    Promise.all([
      api("/marketplace/billing/plans").then((r: any) => {
        setPlans(r.plans);
        setStripeConfigured(r.stripeConfigured);
      }),
      api("/marketplace/billing/subscription").then((r: any) => {
        setCurrentTier(r.subscriptionTier ?? null);
      }).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const startCheckout = async (planId: string) => {
    if (!stripeConfigured) {
      toast.error("Payment processing is not yet configured. Please contact the platform administrator.");
      return;
    }
    setCheckingOut(planId);
    try {
      const { url } = await api("/marketplace/billing/checkout", {
        method: "POST",
        body: JSON.stringify({ planId, interval }),
      });
      if (url) window.location.href = url;
    } catch (e: any) {
      toast.error(e.message || "Could not start checkout. Please try again.");
    } finally {
      setCheckingOut(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading plans…
      </div>
    );
  }

  const annualSavingsLabel = "2 months free";

  return (
    <div className="p-6 lg:p-10 max-w-6xl mx-auto space-y-8">
      {/* Back */}
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to dashboard
      </button>

      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl font-bold text-navy">Choose your plan</h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Get listed in the Kel Health marketplace and start connecting with patients who share your cultural values.
        </p>

        {/* Stripe not configured banner */}
        {!stripeConfigured && (
          <div className="mx-auto max-w-xl flex items-start gap-3 p-4 rounded-lg border border-amber-300 bg-amber-50 text-left">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800">Payment system not yet configured</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Stripe API keys are not set up. To activate billing, add <code className="font-mono bg-amber-100 px-1 rounded">STRIPE_SECRET_KEY</code> and related
                environment variables, then restart the server.
              </p>
            </div>
          </div>
        )}

        {/* Billing interval toggle */}
        <div className="inline-flex items-center rounded-full border p-1 gap-1 bg-muted/30 mt-2">
          <button
            onClick={() => setInterval("month")}
            className={`px-5 py-1.5 rounded-full text-sm font-medium transition-all ${
              interval === "month" ? "bg-white shadow text-navy" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setInterval("year")}
            className={`px-5 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 ${
              interval === "year" ? "bg-white shadow text-navy" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Annual
            <span className="text-[10px] font-semibold text-[hsl(var(--green))] bg-[hsl(var(--green))]/10 px-1.5 py-0.5 rounded-full">
              {annualSavingsLabel}
            </span>
          </button>
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {plans.map((plan) => {
          const price = interval === "month" ? plan.monthlyPrice : plan.annualPrice;
          const perMonth = interval === "year" ? Math.round(plan.annualPrice / 12) : plan.monthlyPrice;
          const isCurrent = currentTier === plan.id;

          return (
            <Card
              key={plan.id}
              className={`relative flex flex-col ${
                plan.highlight
                  ? "border-[hsl(var(--green))] shadow-lg shadow-[hsl(var(--green))]/10 ring-1 ring-[hsl(var(--green))]"
                  : ""
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge
                    className={`text-xs font-semibold px-3 py-0.5 ${
                      plan.highlight
                        ? "bg-[hsl(var(--green))] text-white"
                        : "bg-navy text-white"
                    }`}
                  >
                    {plan.badge}
                  </Badge>
                </div>
              )}

              <CardHeader className="pb-3 pt-6">
                <CardTitle className="text-base font-bold text-navy">{plan.name}</CardTitle>
                <p className="text-xs text-muted-foreground leading-snug">{plan.who}</p>
              </CardHeader>

              <CardContent className="flex flex-col flex-1 gap-5">
                {/* Price */}
                <div>
                  <div className="flex items-end gap-1">
                    <span className="text-3xl font-extrabold text-navy">{formatPrice(perMonth)}</span>
                    <span className="text-sm text-muted-foreground mb-1">/mo</span>
                  </div>
                  {interval === "year" && (
                    <p className="text-xs text-muted-foreground">
                      Billed annually ({formatPrice(price)}/yr)
                    </p>
                  )}
                </div>

                {/* CTA */}
                {isCurrent ? (
                  <Button variant="outline" disabled className="w-full text-sm">
                    <Check className="h-4 w-4 mr-1.5 text-[hsl(var(--green))]" />
                    Current plan
                  </Button>
                ) : (
                  <Button
                    onClick={() => startCheckout(plan.id)}
                    disabled={!!checkingOut || !stripeConfigured}
                    className={`w-full text-sm ${
                      plan.highlight
                        ? "bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
                        : "bg-navy hover:bg-navy/90 text-white"
                    }`}
                  >
                    {checkingOut === plan.id ? (
                      <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />Redirecting…</>
                    ) : (
                      <><Zap className="h-3.5 w-3.5 mr-1.5" />Get started</>
                    )}
                  </Button>
                )}

                {/* Features */}
                <ul className="space-y-2 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs">
                      <Check className="h-3.5 w-3.5 text-[hsl(var(--green))] shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{f}</span>
                    </li>
                  ))}
                </ul>

                {plan.maxProfiles && (
                  <p className="text-[10px] text-muted-foreground border-t pt-2">
                    Up to {plan.maxProfiles} provider profile{plan.maxProfiles > 1 ? "s" : ""}
                  </p>
                )}
                {plan.maxProfiles === null && (
                  <p className="text-[10px] text-muted-foreground border-t pt-2">
                    Unlimited provider profiles
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Footer note */}
      <p className="text-center text-xs text-muted-foreground">
        All plans include a 30-day cancellation window with full data preservation. No setup fees. Cancel anytime.
      </p>
    </div>
  );
}
