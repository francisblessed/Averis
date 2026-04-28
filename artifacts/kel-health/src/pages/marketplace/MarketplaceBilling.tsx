import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import {
  CreditCard, ExternalLink, Loader2, AlertTriangle, CheckCircle2,
  ArrowLeft, Zap, Link2, DownloadCloud,
} from "lucide-react";

function formatAmount(cents: number, currency = "usd") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

function formatDate(ts: number | string | Date) {
  return new Date(ts).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export default function MarketplaceBilling() {
  const [, navigate] = useLocation();
  const [sub, setSub] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const [connectLoading, setConnectLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("status") === "success") {
      toast.success("Subscription activated! Welcome to Kel Health.", {
        style: { background: "#277458", color: "#fff" },
      });
    }
    if (params.get("connect") === "complete") {
      toast.success("Payout account connected! You can now receive payments.", {
        style: { background: "#277458", color: "#fff" },
      });
    }

    Promise.all([
      api("/marketplace/billing/subscription").then(setSub),
      api("/marketplace/billing/invoices").then((r: any) => setInvoices(r.invoices ?? [])).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const openPortal = async () => {
    setPortalLoading(true);
    try {
      const { url } = await api("/marketplace/billing/portal", { method: "POST" });
      if (url) window.location.href = url;
    } catch (e: any) {
      toast.error(e.message || "Could not open billing portal.");
    } finally {
      setPortalLoading(false);
    }
  };

  const startConnectOnboarding = async () => {
    setConnectLoading(true);
    try {
      const { url } = await api("/marketplace/billing/connect/onboard", { method: "POST" });
      if (url) window.location.href = url;
    } catch (e: any) {
      toast.error(e.message || "Could not start payout setup.");
    } finally {
      setConnectLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading billing…
      </div>
    );
  }

  const tierColors: Record<string, string> = {
    basic: "bg-gray-100 text-gray-700",
    pro: "bg-[hsl(var(--green))]/10 text-[hsl(var(--green))]",
    clinical: "bg-blue-50 text-blue-700",
    enterprise: "bg-purple-50 text-purple-700",
  };

  const statusColors: Record<string, string> = {
    active: "bg-green-100 text-green-700",
    past_due: "bg-red-50 text-red-600",
    canceled: "bg-gray-100 text-gray-600",
    inactive: "bg-gray-100 text-gray-600",
  };

  const noSub = !sub?.subscriptionTier || !sub?.subscriptionStatus || sub.subscriptionStatus === "inactive";

  return (
    <div className="p-6 lg:p-10 max-w-3xl mx-auto space-y-8">
      {/* Back */}
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to dashboard
      </button>

      <h1 className="text-2xl font-bold text-navy">Billing & Subscription</h1>

      {/* Payment failed banner */}
      {sub?.paymentFailedAt && (
        <div className="flex items-start gap-3 p-4 rounded-lg border border-red-300 bg-red-50">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-red-800">Payment failed</p>
            <p className="text-xs text-red-700 mt-0.5">
              Your last payment failed on {formatDate(sub.paymentFailedAt)}. Please update your payment method to keep your profile active.
            </p>
          </div>
          <Button size="sm" onClick={openPortal} disabled={portalLoading} className="bg-red-600 hover:bg-red-700 text-white text-xs shrink-0">
            {portalLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Update card"}
          </Button>
        </div>
      )}

      {/* No subscription */}
      {noSub && (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center space-y-4">
            <CreditCard className="h-12 w-12 text-muted-foreground/30 mx-auto" />
            <div>
              <p className="font-semibold text-navy">No active subscription</p>
              <p className="text-sm text-muted-foreground mt-1">Choose a plan to get listed in the marketplace.</p>
            </div>
            <Button onClick={() => navigate("/pricing")} className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
              <Zap className="h-4 w-4 mr-1.5" />View plans
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Active subscription card */}
      {!noSub && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Current plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span className={`text-sm font-semibold px-3 py-1 rounded-full capitalize ${tierColors[sub.subscriptionTier] ?? "bg-gray-100 text-gray-700"}`}>
                  {sub.plan?.name ?? sub.subscriptionTier}
                </span>
                <Badge className={`text-xs capitalize ${statusColors[sub.subscriptionStatus] ?? "bg-gray-100 text-gray-600"}`}>
                  {sub.subscriptionStatus === "active" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                  {sub.subscriptionStatus === "past_due" && <AlertTriangle className="h-3 w-3 mr-1" />}
                  {sub.subscriptionStatus}
                </Badge>
                {sub.cancelAtPeriodEnd && (
                  <Badge className="bg-amber-100 text-amber-700 text-xs">Cancels at period end</Badge>
                )}
              </div>

              <Button size="sm" variant="outline" className="text-xs" onClick={openPortal} disabled={portalLoading || !sub.stripeConfigured}>
                {portalLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <ExternalLink className="h-3.5 w-3.5 mr-1" />}
                Manage billing
              </Button>
            </div>

            {sub.currentPeriodEnd && (
              <p className="text-xs text-muted-foreground">
                {sub.cancelAtPeriodEnd
                  ? `Access ends on ${formatDate(sub.currentPeriodEnd)}`
                  : `Next billing date: ${formatDate(sub.currentPeriodEnd)}`}
              </p>
            )}

            {sub.plan && (
              <div className="pt-2 border-t">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Plan includes</p>
                <ul className="grid sm:grid-cols-2 gap-1.5">
                  {sub.plan.features.slice(0, 6).map((f: string) => (
                    <li key={f} className="flex items-start gap-1.5 text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--green))] shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(sub.subscriptionTier === "basic" || sub.subscriptionTier === "pro") && (
              <div className="pt-2 border-t">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs text-[hsl(var(--green))] border-[hsl(var(--green))]"
                  onClick={() => navigate("/pricing")}
                >
                  <Zap className="h-3.5 w-3.5 mr-1" />
                  Upgrade plan
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Stripe Connect / Payouts */}
      {!noSub && sub.subscriptionTier !== "basic" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Link2 className="h-4 w-4" />
              Payout setup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sub.connectOnboardingComplete ? (
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium text-green-700">Payouts active</span>
                <span className="text-xs text-muted-foreground">— Patients can pay you directly through the platform.</span>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-800">Complete your payout setup</p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      To receive payments from patients through the platform, connect your bank account.
                      This is required for Pro, Clinical, and Enterprise tier providers.
                    </p>
                  </div>
                </div>
                <Button
                  onClick={startConnectOnboarding}
                  disabled={connectLoading || !sub.stripeConfigured}
                  className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white text-sm"
                >
                  {connectLoading ? (
                    <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />Setting up…</>
                  ) : (
                    <><Link2 className="h-3.5 w-3.5 mr-1.5" />Set up payouts</>
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Invoice history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <DownloadCloud className="h-4 w-4" />
            Invoice history
          </CardTitle>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground italic">No invoices yet.</p>
          ) : (
            <div className="space-y-2">
              {invoices.map((inv: any) => (
                <div key={inv.id} className="flex items-center justify-between py-2 border-b last:border-0 gap-2 flex-wrap">
                  <div>
                    <p className="text-sm font-medium text-navy">
                      {formatAmount(inv.amountPaid || inv.amountDue, inv.currency)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(inv.created * 1000)} · #{inv.number ?? inv.id.slice(-8)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`text-xs capitalize ${
                      inv.status === "paid" ? "bg-green-100 text-green-700" :
                      inv.status === "open" ? "bg-amber-100 text-amber-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {inv.status}
                    </Badge>
                    {inv.invoicePdf && (
                      <a href={inv.invoicePdf} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          <DownloadCloud className="h-3 w-3 mr-1" />PDF
                        </Button>
                      </a>
                    )}
                    {inv.hostedInvoiceUrl && (
                      <a href={inv.hostedInvoiceUrl} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="ghost" className="h-7 text-xs">
                          <ExternalLink className="h-3 w-3 mr-1" />View
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {!sub?.stripeConfigured && (
        <div className="flex items-start gap-3 p-4 rounded-lg border border-amber-300 bg-amber-50">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Stripe not configured</p>
            <p className="text-xs text-amber-700 mt-0.5">
              Add <code className="font-mono bg-amber-100 px-1 rounded">STRIPE_SECRET_KEY</code> and related environment variables to enable billing.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
