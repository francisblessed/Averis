import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import {
  Package, CheckCircle2, Clock, ArrowLeft, CreditCard, ShoppingCart, CalendarDays, User2, Loader2, AlertCircle,
} from "lucide-react";

type PackageItem = {
  id: string;
  serviceDescription: string;
  sessionCount: number;
  pricePerSession: number;
  totalPrice: number;
  provider: { id: string; displayName: string; providerType: string; headshot: string | null } | null;
};

type WellnessPkg = {
  id: string;
  name: string;
  goal: string | null;
  timeline: string | null;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  platformFeePct: number;
  activatedAt: string | null;
  createdAt: string;
  items: PackageItem[];
};

function fmt(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

function StatusBadge({ status, paymentStatus }: { status: string; paymentStatus: string }) {
  if (paymentStatus === "paid") return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Active</Badge>;
  if (status === "pending_patient_approval") return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Awaiting your approval</Badge>;
  if (status === "draft") return <Badge variant="secondary">Draft</Badge>;
  return <Badge variant="secondary" className="capitalize">{status.replace(/_/g, " ")}</Badge>;
}

function PackageCard({ pkg, onClick }: { pkg: WellnessPkg; onClick: () => void }) {
  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={onClick}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-navy truncate">{pkg.name}</div>
            {pkg.goal && <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{pkg.goal}</div>}
            <div className="flex items-center gap-3 mt-2">
              <StatusBadge status={pkg.status} paymentStatus={pkg.paymentStatus} />
              {pkg.timeline && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />{pkg.timeline}
                </span>
              )}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold text-navy">{fmt(pkg.totalAmount)}</div>
            <div className="text-xs text-muted-foreground">{pkg.items.length} service{pkg.items.length !== 1 ? "s" : ""}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PackageList() {
  const [, navigate] = useLocation();
  const [packages, setPackages] = useState<WellnessPkg[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<WellnessPkg[]>("/packages").then(setPackages).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const pending = packages.filter((p) => p.paymentStatus !== "paid");
  const active = packages.filter((p) => p.paymentStatus === "paid");

  if (loading) return <div className="p-8 text-muted-foreground">Loading your packages…</div>;

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
          <Package className="h-6 w-6 text-[hsl(var(--green))]" />
          My Wellness Packages
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Coordinated care bundles built for you by your providers.</p>
      </div>

      {packages.length === 0 && (
        <Card>
          <CardContent className="p-10 text-center">
            <Package className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <div className="font-semibold text-navy">No packages yet</div>
            <div className="text-sm text-muted-foreground mt-1">When a provider creates a Wellness Package for you, it will appear here.</div>
          </CardContent>
        </Card>
      )}

      {pending.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-amber-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Clock className="h-4 w-4" />Awaiting your review
          </h2>
          <div className="space-y-3">
            {pending.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} onClick={() => navigate(`/packages/${pkg.id}`)} />
            ))}
          </div>
        </div>
      )}

      {active.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-green-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />Active packages
          </h2>
          <div className="space-y-3">
            {active.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} onClick={() => navigate(`/packages/${pkg.id}`)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PackageDetail({ id }: { id: string }) {
  const [, navigate] = useLocation();
  const [pkg, setPkg] = useState<WellnessPkg | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [installments, setInstallments] = useState(false);

  useEffect(() => {
    api<WellnessPkg>(`/packages/${id}`).then(setPkg).catch(() => {}).finally(() => setLoading(false));

    const params = new URLSearchParams(window.location.search);
    if (params.get("payment") === "success") {
      toast.success("Payment successful! Your Wellness Package is now active.");
    } else if (params.get("payment") === "canceled") {
      toast.info("Checkout was canceled. You can try again anytime.");
    }
  }, [id]);

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      const { url } = await api<{ url: string }>(`/packages/${id}/checkout`, {
        method: "POST",
        body: JSON.stringify({ installments }),
      });
      window.location.href = url;
    } catch (err: any) {
      toast.error(err.message ?? "Could not start checkout. Stripe may not be configured.");
      setCheckingOut(false);
    }
  };

  if (loading) return <div className="p-8 text-muted-foreground">Loading package…</div>;
  if (!pkg) return <div className="p-8 text-destructive">Package not found.</div>;

  const platformFee = Math.round(pkg.totalAmount * (pkg.platformFeePct / 100));
  const isPaid = pkg.paymentStatus === "paid";

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-2xl">
      <button onClick={() => navigate("/packages")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-navy transition-colors">
        <ArrowLeft className="h-4 w-4" />Back to packages
      </button>

      <div>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-navy">{pkg.name}</h1>
          <StatusBadge status={pkg.status} paymentStatus={pkg.paymentStatus} />
        </div>
        {pkg.goal && <p className="text-muted-foreground mt-1 text-sm">{pkg.goal}</p>}
        {pkg.timeline && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
            <CalendarDays className="h-4 w-4" />{pkg.timeline}
          </div>
        )}
      </div>

      {isPaid && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-green-50 border border-green-200">
          <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-green-800">Package is active!</p>
            <p className="text-xs text-green-700 mt-0.5">All providers have been notified and will be in touch to schedule your sessions.</p>
          </div>
        </div>
      )}

      {/* Itemized breakdown */}
      <Card>
        <CardHeader><CardTitle className="text-base">Package breakdown</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {pkg.items.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-3 py-3 border-b border-gray-50 last:border-0">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-navy">{item.serviceDescription}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {item.sessionCount} session{item.sessionCount !== 1 ? "s" : ""}
                  {item.pricePerSession > 0 && ` · ${fmt(item.pricePerSession)} each`}
                </div>
                {item.provider && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <User2 className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{item.provider.displayName} · {item.provider.providerType}</span>
                  </div>
                )}
              </div>
              <div className="text-sm font-semibold text-navy shrink-0">{fmt(item.totalPrice)}</div>
            </div>
          ))}

          <div className="flex items-center justify-between pt-2">
            <div className="text-sm text-muted-foreground">Platform coordination fee ({pkg.platformFeePct}%)</div>
            <div className="text-sm text-muted-foreground">{fmt(platformFee)}</div>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-gray-100">
            <div className="font-semibold text-navy">Total</div>
            <div className="text-xl font-bold text-navy">{fmt(pkg.totalAmount)}</div>
          </div>
        </CardContent>
      </Card>

      {/* Payment section */}
      {!isPaid && (
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><CreditCard className="h-4 w-4" />Review & Purchase</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-navy">Payment option</label>
              <div className="space-y-2">
                <label className="flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors hover:bg-gray-50 border-[hsl(var(--green))]">
                  <input
                    type="radio"
                    name="payment"
                    checked={!installments}
                    onChange={() => setInstallments(false)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-semibold text-navy">Pay in full</div>
                    <div className="text-xs text-muted-foreground">{fmt(pkg.totalAmount)} today</div>
                  </div>
                </label>
                <label className="flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors hover:bg-gray-50 border-gray-100">
                  <input
                    type="radio"
                    name="payment"
                    checked={installments}
                    onChange={() => setInstallments(true)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-semibold text-navy">3 monthly installments</div>
                    <div className="text-xs text-muted-foreground">{fmt(Math.ceil(pkg.totalAmount / 3))}/mo · Total {fmt(pkg.totalAmount)}</div>
                  </div>
                </label>
              </div>
            </div>

            <div className="flex items-start gap-2 text-xs text-muted-foreground bg-gray-50 rounded-lg p-3">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>You'll be taken to a secure Stripe Checkout page. Clinical sessions billed to insurance are handled separately by your clinical team.</span>
            </div>

            <Button
              className="w-full bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
              onClick={handleCheckout}
              disabled={checkingOut}
            >
              {checkingOut ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Redirecting to checkout…</>
              ) : (
                <><ShoppingCart className="h-4 w-4 mr-2" />Proceed to checkout · {fmt(pkg.totalAmount)}</>
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function PatientPackages() {
  const [matchDetail, params] = useRoute("/packages/:id");
  if (matchDetail && params?.id) return <PackageDetail id={params.id} />;
  return <PackageList />;
}
