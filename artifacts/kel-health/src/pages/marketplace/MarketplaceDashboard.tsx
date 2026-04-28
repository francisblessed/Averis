import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { VerificationBadge } from "@/components/VerificationBadge";
import {
  Star, Users, MessageSquare, ShieldCheck, Settings2, TrendingUp, CheckCircle2, XCircle, Bell, Clock,
  CreditCard, AlertTriangle, Link2, Zap,
} from "lucide-react";

const AVAILABILITY_OPTIONS = [
  { value: "accepting",     label: "Accepting new clients",  color: "bg-green-100 text-green-700 border-green-300" },
  { value: "waitlist",      label: "Waitlist only",           color: "bg-amber-100 text-amber-700 border-amber-300" },
  { value: "not_accepting", label: "Not accepting clients",   color: "bg-gray-100 text-gray-600 border-gray-300"  },
];

function StarBar({ rating, label, teal }: { rating: number | null; label: string; teal?: boolean }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-navy">{rating != null ? rating.toFixed(1) : "—"}</span>
      </div>
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={`h-4 w-4 ${rating != null && i <= Math.round(rating) ? (teal ? "fill-[hsl(var(--green))] text-[hsl(var(--green))]" : "fill-amber-400 text-amber-400") : "text-gray-200"}`} />
        ))}
      </div>
    </div>
  );
}

export default function MarketplaceDashboard() {
  const [profile, setProfile] = useState<any>(null);
  const [patientsData, setPatientsData] = useState<any[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [availSaving, setAvailSaving] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "requests" | "patients" | "reviews" | "settings">("overview");

  const loadData = () => {
    Promise.all([
      api("/marketplace/my-profile").then(setProfile).catch(() => {}),
      api("/marketplace/my-patients").then(setPatientsData).catch(() => {}),
      api("/marketplace/my-incoming-requests").then(setIncomingRequests).catch(() => {}),
      api("/marketplace/my-reviews").then((r: any) => { setReviews(r.reviews ?? []); setStats(r.stats); }).catch(() => {}),
      api("/marketplace/billing/subscription").then(setSubscription).catch(() => {}),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const respondToRequest = async (selectionId: string, action: "accept" | "decline") => {
    setRespondingId(selectionId);
    try {
      await api(`/marketplace/requests/${selectionId}/respond`, {
        method: "PUT",
        body: JSON.stringify({ action }),
      });
      toast.success(action === "accept" ? "Connection accepted!" : "Request declined.", {
        style: action === "accept" ? { background: "#277458", color: "#fff" } : undefined,
      });
      setIncomingRequests((prev) => prev.filter((r) => r.id !== selectionId));
      if (action === "accept") {
        loadData();
      }
    } catch (e: any) {
      toast.error(e.message || "Could not respond to request.");
    } finally {
      setRespondingId(null);
    }
  };

  const updateAvailability = async (status: string) => {
    setAvailSaving(true);
    try {
      await api("/marketplace/my-profile/availability", { method: "PUT", body: JSON.stringify({ availabilityStatus: status }) });
      setProfile((p: any) => ({ ...p, availabilityStatus: status }));
      toast.success("Availability updated.", { style: { background: "#277458", color: "#fff" } });
    } catch (e: any) {
      toast.error(e.message || "Could not update.");
    } finally {
      setAvailSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-muted-foreground">Loading your dashboard…</div>;

  if (!profile || profile.status !== "verified") {
    const isPending = profile?.status === "pending" || profile?.status === "under_review";
    const isRejected = profile?.status === "rejected";
    return (
      <div className="p-6 lg:p-8 space-y-4">
        <h1 className="text-2xl font-bold text-navy">Provider Dashboard</h1>
        {isPending ? (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-6 flex items-start gap-4">
              <Clock className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-800">Your account is under review</p>
                <p className="text-sm text-amber-700 mt-1">
                  Your application has been submitted and is being reviewed by our team.
                  You will be notified when approved. This usually takes 1–3 business days.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : isRejected ? (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6 flex items-start gap-4">
              <XCircle className="h-6 w-6 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-800">Your application was not approved</p>
                <p className="text-sm text-red-700 mt-1">
                  Unfortunately your application did not meet our current requirements.
                  Please check your messages for details or contact support.
                </p>
                <Link href="/marketplace/join">
                  <Button variant="outline" className="mt-3 border-red-300 text-red-700 hover:bg-red-100">
                    Review application
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-6">
              <p className="font-semibold text-amber-800">Your profile is not yet verified</p>
              <p className="text-sm text-amber-700 mt-1">Complete your application to be listed in the marketplace.</p>
              <Link href="/marketplace/join">
                <Button className="mt-3 bg-[hsl(var(--green))] text-white">Complete application</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  const TABS = [
    { id: "overview",  label: "Overview",            icon: TrendingUp },
    { id: "requests",  label: `Requests${incomingRequests.length > 0 ? ` (${incomingRequests.length})` : ""}`, icon: Bell },
    { id: "patients",  label: `Patients (${patientsData.length})`, icon: Users },
    { id: "reviews",   label: `Reviews (${reviews.length})`,       icon: Star },
    { id: "settings",  label: "Settings",            icon: Settings2 },
  ] as const;

  const noSubscription = !subscription?.subscriptionTier || subscription?.subscriptionStatus === "inactive";
  const paymentFailed = !!subscription?.paymentFailedAt;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Payment failed banner */}
      {paymentFailed && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-lg border border-red-300 bg-red-50">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-red-800">Your payment failed</p>
            <p className="text-xs text-red-700 mt-0.5">Please update your payment method to keep your profile active. You have a 7-day grace period.</p>
          </div>
          <Link href="/billing">
            <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white text-xs shrink-0">Update billing</Button>
          </Link>
        </div>
      )}

      {/* No subscription banner */}
      {noSubscription && !paymentFailed && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-lg border border-[hsl(var(--green))]/40 bg-[hsl(var(--green))]/5">
          <CreditCard className="h-5 w-5 text-[hsl(var(--green))] shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-navy">Choose a subscription plan</p>
            <p className="text-xs text-muted-foreground mt-0.5">Select a plan to stay listed in the marketplace and connect with new patients.</p>
          </div>
          <Link href="/pricing">
            <Button size="sm" className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white text-xs shrink-0">
              <Zap className="h-3 w-3 mr-1" />View plans
            </Button>
          </Link>
        </div>
      )}

      {/* Profile completion banner */}
      {(() => {
        const fields: [boolean, string][] = [
          [!!(profile.bio?.trim()),                    "bio"],
          [!!(profile.headshot),                       "headshot"],
          [!!(profile.specializations?.length > 0),   "specializations"],
          [!!(profile.sessionFormats?.length > 0),     "session formats"],
          [!!(profile.languagesSpoken?.length > 0),    "languages"],
          [!!(profile.feeRange?.trim()),               "fee range"],
          [!!(profile.culturalIdentities?.length > 0), "cultural identity"],
          [!!(profile.whyIDoThis?.trim()),             "why I do this"],
          [!!(profile.culturalApproach?.trim()),       "cultural approach"],
          [!!(profile.yearsInPractice),                "years in practice"],
        ];
        const done  = fields.filter(([v]) => v).length;
        const total = fields.length;
        const pct   = Math.round((done / total) * 100);
        if (pct >= 80) return null;
        const missing = fields.filter(([v]) => !v).map(([, label]) => label);
        return (
          <div className="flex items-start gap-3 px-4 py-3 rounded-lg border border-amber-300 bg-amber-50">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-amber-800">
                Profile {pct}% complete — patients see stronger profiles first
              </p>
              <div className="mt-1.5 h-1.5 rounded-full bg-amber-200 overflow-hidden w-full">
                <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-xs text-amber-700 mt-1.5">
                Still missing: {missing.slice(0, 4).join(", ")}{missing.length > 4 ? ` +${missing.length - 4} more` : ""}.{" "}
                <a href="/marketplace/join/edit" className="underline font-medium">Complete your profile →</a>
              </p>
            </div>
          </div>
        );
      })()}

      {/* Connect onboarding prompt */}
      {subscription?.subscriptionTier && subscription.subscriptionTier !== "basic" && !subscription.connectOnboardingComplete && !paymentFailed && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-lg border border-amber-300 bg-amber-50">
          <Link2 className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-800">Complete your payout setup</p>
            <p className="text-xs text-amber-700 mt-0.5">Connect a bank account to receive payments from patients through the platform.</p>
          </div>
          <Link href="/billing">
            <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white text-xs shrink-0">Set up payouts</Button>
          </Link>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-navy">{profile.displayName}</h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-sm text-[hsl(var(--green))] font-medium">{profile.providerType}</span>
            <VerificationBadge tier={profile.verificationTier ?? "pending"} size="sm" showLabel={true} />
            {subscription?.subscriptionTier && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] capitalize">
                {subscription.plan?.name ?? subscription.subscriptionTier} plan
              </span>
            )}
          </div>
        </div>
        <Link href={`/marketplace/${profile.id}`}>
          <Button variant="outline" size="sm" className="text-xs">View public profile</Button>
        </Link>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Connected patients", value: patientsData.length, icon: Users, color: "text-[hsl(var(--green))]" },
          { label: "Total reviews", value: stats?.reviewCount ?? 0, icon: Star, color: "text-amber-500" },
          { label: "Overall rating", value: stats?.avgRating != null ? `${stats.avgRating.toFixed(1)}★` : "—", icon: Star, color: "text-amber-500" },
          { label: "Cultural rating", value: stats?.avgCulturalRating != null ? `${stats.avgCulturalRating.toFixed(1)}★` : "—", icon: ShieldCheck, color: "text-[hsl(var(--green))]" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${color} shrink-0`} />
                <div>
                  <p className="text-lg font-bold text-navy leading-none">{value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 border-b overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === t.id ? "border-[hsl(var(--green))] text-[hsl(var(--green))]" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {incomingRequests.length > 0 && (
            <div className="lg:col-span-2">
              <button
                onClick={() => setActiveTab("requests")}
                className="w-full text-left flex items-center gap-3 px-4 py-3 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 transition-colors"
              >
                <Bell className="h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    {incomingRequests.length} pending connection request{incomingRequests.length !== 1 ? "s" : ""}
                  </p>
                  <p className="text-xs text-amber-700">Review and respond to patient connection requests</p>
                </div>
                <span className="ml-auto text-xs text-amber-600 font-medium">View →</span>
              </button>
            </div>
          )}
          <Card>
            <CardHeader><CardTitle className="text-sm">Ratings summary</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <StarBar rating={stats?.avgRating ?? null} label="Overall rating" />
              <StarBar rating={stats?.avgCulturalRating ?? null} label="Cultural competency" teal />
              {stats?.reviewCount > 0 && (
                <p className="text-xs text-muted-foreground">{stats.reviewCount} review{stats.reviewCount !== 1 ? "s" : ""} total</p>
              )}
              {(stats?.reviewCount ?? 0) === 0 && (
                <p className="text-xs text-muted-foreground italic">No reviews yet. Reviews appear after patients log visits.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Recent patients</CardTitle></CardHeader>
            <CardContent>
              {patientsData.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">No connected patients yet.</p>
              ) : (
                <div className="space-y-2">
                  {patientsData.slice(0, 4).map((p: any) => (
                    <div key={p.id} className="flex items-center gap-2 text-sm">
                      <div className="h-7 w-7 rounded-full bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] flex items-center justify-center text-xs font-bold shrink-0">
                        {p.name?.[0] ?? "?"}
                      </div>
                      <span className="text-navy font-medium">
                        {p.name?.split(" ")[0]} {p.name?.split(" ").slice(-1)[0]?.[0]}.
                      </span>
                      <span className="text-xs text-muted-foreground ml-auto">
                        {new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  ))}
                  {patientsData.length > 4 && (
                    <button onClick={() => setActiveTab("patients")} className="text-xs text-[hsl(var(--green))] hover:underline">
                      View all {patientsData.length} →
                    </button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Verification status</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <VerificationBadge tier={profile.verificationTier ?? "pending"} size="md" showLabel={true} />
              <p className="text-xs text-muted-foreground mt-1">
                {profile.verificationTier === "fully_verified" && "Your license and identity have been confirmed by the Kel team. You carry our highest verification badge."}
                {profile.verificationTier === "credential_verified" && "Your credential document has been confirmed. Identity verification may still be in progress."}
                {profile.verificationTier === "self_reported" && "Your profile is complete and listed. No credential upload was required for your provider type."}
                {profile.verificationTier === "pending" && "Your application is under review."}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <CreditCard className="h-4 w-4" />Subscription
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {subscription?.subscriptionTier ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-navy capitalize">{subscription.plan?.name ?? subscription.subscriptionTier}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                      subscription.subscriptionStatus === "active" ? "bg-green-100 text-green-700" :
                      subscription.subscriptionStatus === "past_due" ? "bg-red-50 text-red-600" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {subscription.subscriptionStatus}
                    </span>
                  </div>
                  {subscription.currentPeriodEnd && (
                    <p className="text-xs text-muted-foreground">
                      {subscription.cancelAtPeriodEnd ? "Cancels" : "Renews"} {new Date(subscription.currentPeriodEnd).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Link href="/billing">
                      <Button variant="outline" size="sm" className="text-xs">Manage billing</Button>
                    </Link>
                    {(subscription.subscriptionTier === "basic" || subscription.subscriptionTier === "pro") && (
                      <Link href="/pricing">
                        <Button size="sm" className="text-xs bg-[hsl(var(--green))] text-white hover:bg-[hsl(var(--green))]/90">
                          <Zap className="h-3 w-3 mr-1" />Upgrade
                        </Button>
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground">No active plan.</p>
                  <Link href="/pricing">
                    <Button size="sm" className="text-xs bg-[hsl(var(--green))] text-white hover:bg-[hsl(var(--green))]/90">
                      <Zap className="h-3 w-3 mr-1" />View plans
                    </Button>
                  </Link>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Requests tab */}
      {activeTab === "requests" && (
        <div className="space-y-3">
          {incomingRequests.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Bell className="h-10 w-10 text-muted-foreground/30 mx-auto" />
              <p className="text-sm text-muted-foreground">No pending connection requests.</p>
            </div>
          ) : incomingRequests.map((r: any) => (
            <Card key={r.id} className="border-amber-200 bg-amber-50/30">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold shrink-0 text-sm">
                    {r.name?.[0] ?? "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-navy text-sm">
                        {r.name?.split(" ")[0]} {r.name?.split(" ").slice(-1)[0]?.[0]}.
                      </p>
                      <Badge className="bg-amber-100 text-amber-700 text-[10px]">
                        <Clock className="h-2.5 w-2.5 mr-0.5" /> Pending
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Requested {new Date(r.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                    </p>
                    {r.requestMessage && (
                      <p className="text-sm text-muted-foreground italic mt-1 border-l-2 border-amber-300 pl-2">
                        "{r.requestMessage}"
                      </p>
                    )}
                    <div className="flex gap-2 mt-2">
                      <Button
                        size="sm"
                        className="h-7 text-xs bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
                        disabled={respondingId === r.id}
                        onClick={() => respondToRequest(r.id, "accept")}
                      >
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                        disabled={respondingId === r.id}
                        onClick={() => respondToRequest(r.id, "decline")}
                      >
                        <XCircle className="h-3 w-3 mr-1" /> Decline
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Patients tab */}
      {activeTab === "patients" && (
        <div className="space-y-3">
          {patientsData.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Users className="h-10 w-10 text-muted-foreground/30 mx-auto" />
              <p className="text-sm text-muted-foreground">No patients have connected with you yet.</p>
            </div>
          ) : patientsData.map((p: any) => (
            <Card key={p.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] flex items-center justify-center font-bold shrink-0">
                    {p.name?.[0] ?? "?"}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-navy text-sm">
                      {p.name?.split(" ")[0]} {p.name?.split(" ").slice(-1)[0]?.[0]}.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Connected {new Date(p.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                    </p>
                  </div>
                  <Link href="/messages">
                    <Button variant="outline" size="sm" className="h-7 text-xs">
                      <MessageSquare className="h-3 w-3 mr-1" /> Message
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reviews tab */}
      {activeTab === "reviews" && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4 border rounded-lg p-4 bg-muted/20">
            <StarBar rating={stats?.avgRating ?? null} label="Overall rating" />
            <StarBar rating={stats?.avgCulturalRating ?? null} label="Cultural competency" teal />
          </div>
          {reviews.length === 0 ? (
            <div className="py-10 text-center">
              <Star className="h-10 w-10 text-muted-foreground/30 mx-auto" />
              <p className="text-sm text-muted-foreground mt-2">No reviews yet.</p>
            </div>
          ) : reviews.map((r: any) => (
            <Card key={r.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex gap-4">
                    <div>
                      <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Overall</p>
                      <div className="flex">
                        {[1,2,3,4,5].map((i) => <Star key={i} className={`h-3.5 w-3.5 ${i <= r.overallRating ? "fill-amber-400 text-amber-400" : "text-gray-200"}`} />)}
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Cultural</p>
                      <div className="flex">
                        {[1,2,3,4,5].map((i) => <Star key={i} className={`h-3.5 w-3.5 ${i <= r.culturalRating ? "fill-[hsl(var(--green))] text-[hsl(var(--green))]" : "text-gray-200"}`} />)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {r.wouldRecommend
                      ? <Badge className="bg-green-100 text-green-700 text-[10px]"><CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />Would recommend</Badge>
                      : <Badge className="bg-red-50 text-red-600 text-[10px]"><XCircle className="h-2.5 w-2.5 mr-0.5" />Would not recommend</Badge>
                    }
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>
                </div>
                {r.reviewText && <p className="text-sm text-muted-foreground italic">"{r.reviewText}"</p>}
                <p className="text-[10px] text-muted-foreground">{r.isPublic ? "Public review" : "Anonymous review"}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Settings tab */}
      {activeTab === "settings" && (
        <div className="space-y-4 max-w-lg">
          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Settings2 className="h-4 w-4" />Availability</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <p className="text-xs text-muted-foreground">This appears on your public profile and in search results.</p>
              <div className="space-y-2 pt-1">
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    disabled={availSaving}
                    onClick={() => updateAvailability(opt.value)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border text-sm font-medium transition-all ${
                      profile.availabilityStatus === opt.value
                        ? opt.color + " shadow-sm"
                        : "border-muted bg-white text-muted-foreground hover:border-gray-300"
                    }`}
                  >
                    {profile.availabilityStatus === opt.value && <span className="mr-1.5">✓</span>}
                    {opt.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Edit profile</CardTitle></CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-3">Update your bio, services, credentials and public-facing information.</p>
              <Link href="/marketplace/join">
                <Button variant="outline" size="sm" className="text-xs">Edit my profile</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
