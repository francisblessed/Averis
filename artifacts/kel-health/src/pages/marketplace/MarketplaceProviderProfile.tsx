import { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import {
  MapPin, Globe, Heart, HeartOff, ArrowLeft, Clock, Loader2, ExternalLink, Star, CheckCircle2, XCircle, ShieldCheck, Lock,
} from "lucide-react";
import { VerificationBadge, VerificationTierLegend } from "@/components/VerificationBadge";

const SESSION_FORMAT_ICONS: Record<string, string> = {
  "In-person": "🏢", "Telehealth": "💻", "Hybrid (both)": "🔄",
  "Home visits": "🏠", "Group sessions": "👥",
};

const AVAILABILITY_CONFIG: Record<string, { label: string; dot: string; color: string; bg: string }> = {
  accepting:     { label: "Accepting new clients", dot: "bg-green-500",  color: "text-green-700", bg: "bg-green-50 border-green-200"  },
  waitlist:      { label: "Waitlist",               dot: "bg-amber-400",  color: "text-amber-700", bg: "bg-amber-50 border-amber-200"  },
  not_accepting: { label: "Not accepting new clients", dot: "bg-gray-400", color: "text-gray-600", bg: "bg-gray-50 border-gray-200"   },
};

function StarRow({ value, label, teal }: { value: number; label: string; teal?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground w-28 shrink-0">{label}</span>
      <div className="flex gap-0.5">
        {[1,2,3,4,5].map((i) => (
          <Star key={i} className={`h-4 w-4 ${i <= Math.round(value) ? (teal ? "fill-[hsl(var(--green))] text-[hsl(var(--green))]" : "fill-amber-400 text-amber-400") : "text-gray-200"}`} />
        ))}
      </div>
      <span className="text-sm font-semibold text-navy">{value.toFixed(1)}</span>
    </div>
  );
}

export default function MarketplaceProviderProfile() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [provider, setProvider] = useState<any | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewStats, setReviewStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [dataAccessLevel, setDataAccessLevel] = useState("goals_only");

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewForm, setReviewForm] = useState({ overallRating: 5, culturalRating: 5, wouldRecommend: true, whatWentWell: "", suggestions: "", isPublic: false });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api(`/marketplace/providers/${id}`).then(setProvider).catch(() => setProvider(null)),
      api(`/marketplace/providers/${id}/reviews`).then((r: any) => { setReviews(r.reviews ?? []); setReviewStats(r.stats); }).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [id]);

  const toggle = async () => {
    if (!provider) return;
    if (!provider.isSelected) {
      setShowPermissionDialog(true);
      return;
    }
    setToggling(true);
    try {
      await api(`/marketplace/select/${provider.id}`, { method: "DELETE" });
      toast.success("Disconnected from provider.");
      setProvider((p: any) => ({ ...p, isSelected: false }));
    } catch (e: any) {
      toast.error(e.message || "Could not update connection.");
    } finally {
      setToggling(false);
    }
  };

  const confirmConnect = async () => {
    if (!provider) return;
    setToggling(true);
    setShowPermissionDialog(false);
    try {
      await api(`/marketplace/select/${provider.id}`, { method: "POST", body: JSON.stringify({ dataAccessLevel }) });
      toast.success("Request sent! The provider will be notified.", { style: { background: "#277458", color: "#fff" } });
      setProvider((p: any) => ({ ...p, isSelected: true }));
    } catch (e: any) {
      toast.error(e.message || "Could not send request.");
    } finally {
      setToggling(false);
    }
  };

  const submitReview = async () => {
    setSubmittingReview(true);
    try {
      const newReview = await api(`/provider-reviews`, {
        method: "POST",
        body: JSON.stringify({ ...reviewForm, marketplaceProviderId: id }),
      });
      setReviews((prev) => [newReview, ...prev]);
      toast.success("Review submitted — thank you!", { style: { background: "#277458", color: "#fff" } });
      setShowReviewForm(false);
      setReviewForm({ overallRating: 5, culturalRating: 5, wouldRecommend: true, whatWentWell: "", suggestions: "", isPublic: false });
    } catch (e: any) {
      toast.error(e.message || "Could not submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <div className="p-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading profile…</div>;
  if (!provider) return <div className="p-8"><p className="text-muted-foreground">Provider not found.</p><Link href="/marketplace"><Button variant="outline" className="mt-4">Back to Marketplace</Button></Link></div>;

  const avail = AVAILABILITY_CONFIG[provider.availabilityStatus ?? "accepting"];

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-4xl">
      <Link href="/marketplace" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      {/* Header */}
      <div className="flex gap-5 flex-wrap">
        {provider.headshot ? (
          <img src={provider.headshot} alt={provider.displayName} className="h-24 w-24 rounded-full object-cover shrink-0 border-2 border-[hsl(var(--green))]/30" onError={(e) => { e.currentTarget.style.display = "none"; }} />
        ) : (
          <div className="h-24 w-24 rounded-full bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] flex items-center justify-center text-4xl font-bold shrink-0">
            {provider.displayName?.[0] ?? "?"}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h1 className="text-2xl font-bold text-navy">{provider.displayName}</h1>
              <div className="flex items-center gap-2 flex-wrap mt-0.5">
                <p className="text-[hsl(var(--green))] font-semibold">{provider.providerType}</p>
                <VerificationBadge tier={provider.verificationTier ?? "pending"} size="md" showLabel={true} />
              </div>
            </div>
            {user?.role === "patient" && (
              <Button
                onClick={toggle}
                disabled={toggling}
                className={provider.isSelected
                  ? "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                  : "bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"}
              >
                {toggling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : provider.isSelected ? <HeartOff className="h-4 w-4 mr-2" /> : <Heart className="h-4 w-4 mr-2" />}
                {provider.isSelected ? "Disconnect" : "Request to Connect"}
              </Button>
            )}
          </div>

          {/* Availability badge */}
          <div className={`inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full border text-xs font-semibold ${avail.bg} ${avail.color}`}>
            <span className={`h-2 w-2 rounded-full ${avail.dot}`} />
            {avail.label}
          </div>

          <div className="flex flex-wrap gap-3 mt-2 text-sm text-muted-foreground">
            {provider.practiceLocation && (
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {provider.practiceLocation}</span>
            )}
            {provider.yearsInPractice && (
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {provider.yearsInPractice} years experience</span>
            )}
            {provider.languagesSpoken?.length > 0 && (
              <span className="flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> {provider.languagesSpoken.join(", ")}</span>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mt-2">
            {provider.sessionFormats?.map((f: string) => (
              <Badge key={f} variant="outline" className="text-xs">{SESSION_FORMAT_ICONS[f] ?? ""} {f}</Badge>
            ))}
            {provider.acceptsWellnessRx && (
              <Badge className="bg-navy text-white text-xs">Accepts Wellness Rx</Badge>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {provider.bio && (
            <Card>
              <CardHeader><CardTitle className="text-base">About</CardTitle></CardHeader>
              <CardContent><p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{provider.bio}</p></CardContent>
            </Card>
          )}
          {provider.whyIDoThis && (
            <Card>
              <CardHeader><CardTitle className="text-base">Why I do this work</CardTitle></CardHeader>
              <CardContent><p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{provider.whyIDoThis}</p></CardContent>
            </Card>
          )}
          {provider.culturalApproach && (
            <Card className="border-[hsl(var(--green))]/20 bg-[hsl(var(--green))]/3">
              <CardHeader><CardTitle className="text-base">Cultural approach to care</CardTitle></CardHeader>
              <CardContent><p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{provider.culturalApproach}</p></CardContent>
            </Card>
          )}

          {/* Ratings summary */}
          {reviewStats && reviewStats.reviewCount > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-400" />
                  Ratings & Reviews
                  <span className="text-sm font-normal text-muted-foreground">({reviewStats.reviewCount} review{reviewStats.reviewCount !== 1 ? "s" : ""})</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {reviewStats.avgRating != null && <StarRow value={reviewStats.avgRating} label="Overall rating" />}
                {reviewStats.avgCulturalRating != null && <StarRow value={reviewStats.avgCulturalRating} label="Cultural competency" teal />}
                {reviewStats.pctRecommend != null && (
                  <div className="flex items-center gap-2 pt-1 border-t">
                    <span className="text-xs text-muted-foreground w-28 shrink-0">Would recommend</span>
                    <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full rounded-full bg-[hsl(var(--green))]" style={{ width: `${reviewStats.pctRecommend}%` }} />
                    </div>
                    <span className="text-sm font-semibold text-navy">{reviewStats.pctRecommend}%</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Review submission form */}
          {user?.role === "patient" && provider.isSelected && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Leave a review</CardTitle>
                  {!showReviewForm && (
                    <Button size="sm" variant="outline" onClick={() => setShowReviewForm(true)} className="text-xs">Write a review</Button>
                  )}
                </div>
              </CardHeader>
              {showReviewForm && (
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1.5">Overall rating</p>
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map((i) => (
                        <button key={i} onClick={() => setReviewForm((f) => ({ ...f, overallRating: i }))}>
                          <Star className={`h-6 w-6 transition-colors ${i <= reviewForm.overallRating ? "fill-amber-400 text-amber-400" : "text-gray-200 hover:text-amber-200"}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1.5">Cultural competency rating</p>
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map((i) => (
                        <button key={i} onClick={() => setReviewForm((f) => ({ ...f, culturalRating: i }))}>
                          <Star className={`h-6 w-6 transition-colors ${i <= reviewForm.culturalRating ? "fill-[hsl(var(--green))] text-[hsl(var(--green))]" : "text-gray-200 hover:text-[hsl(var(--green))]/30"}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1.5">Would you recommend this provider?</p>
                    <div className="flex gap-2">
                      <Button size="sm" variant={reviewForm.wouldRecommend ? "default" : "outline"}
                        className={reviewForm.wouldRecommend ? "bg-green-600 hover:bg-green-700 text-white h-7 text-xs" : "h-7 text-xs"}
                        onClick={() => setReviewForm((f) => ({ ...f, wouldRecommend: true }))}>Yes</Button>
                      <Button size="sm" variant={!reviewForm.wouldRecommend ? "default" : "outline"}
                        className={!reviewForm.wouldRecommend ? "bg-red-600 hover:bg-red-700 text-white h-7 text-xs" : "h-7 text-xs"}
                        onClick={() => setReviewForm((f) => ({ ...f, wouldRecommend: false }))}>No</Button>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1.5">What went well? (optional)</p>
                    <Textarea
                      placeholder="e.g. Very culturally affirming, listened without judgment…"
                      value={reviewForm.whatWentWell}
                      onChange={(e) => setReviewForm((f) => ({ ...f, whatWentWell: e.target.value }))}
                      rows={2}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1.5">Suggestions for improvement? (optional)</p>
                    <Textarea
                      placeholder="Anything you'd like to see improved…"
                      value={reviewForm.suggestions}
                      onChange={(e) => setReviewForm((f) => ({ ...f, suggestions: e.target.value }))}
                      rows={2}
                      className="text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="isPublic" checked={reviewForm.isPublic} onChange={(e) => setReviewForm((f) => ({ ...f, isPublic: e.target.checked }))} className="h-3.5 w-3.5" />
                    <label htmlFor="isPublic" className="text-xs text-muted-foreground cursor-pointer">
                      Show my name with this review (unchecked = anonymous)
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="bg-[hsl(var(--green))] text-white hover:bg-[hsl(var(--green))]/90 text-xs" disabled={submittingReview} onClick={submitReview}>
                      {submittingReview ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                      Submit review
                    </Button>
                    <Button size="sm" variant="ghost" className="text-xs" onClick={() => setShowReviewForm(false)}>Cancel</Button>
                  </div>
                </CardContent>
              )}
            </Card>
          )}

          {/* Reviews list */}
          {reviews.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold text-navy text-sm">What patients say</h3>
              {reviews.map((r: any) => (
                <Card key={r.id}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex gap-3">
                        <div>
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Overall</p>
                          <div className="flex gap-0.5">
                            {[1,2,3,4,5].map((i) => <Star key={i} className={`h-3.5 w-3.5 ${i <= r.overallRating ? "fill-amber-400 text-amber-400" : "text-gray-200"}`} />)}
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Cultural</p>
                          <div className="flex gap-0.5">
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
                          {new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                        </span>
                      </div>
                    </div>
                    {r.whatWentWell && (
                      <div>
                        <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">What went well</p>
                        <p className="text-sm text-muted-foreground italic">"{r.whatWentWell}"</p>
                      </div>
                    )}
                    {r.suggestions && (
                      <div>
                        <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">Suggestions</p>
                        <p className="text-sm text-muted-foreground italic">"{r.suggestions}"</p>
                      </div>
                    )}
                    {r.providerResponse && (
                      <div className="rounded-lg bg-[hsl(var(--green))]/5 border border-[hsl(var(--green))]/20 px-3 py-2">
                        <p className="text-[10px] text-[hsl(var(--green))] font-semibold uppercase tracking-wider mb-0.5">Provider response</p>
                        <p className="text-xs text-muted-foreground">{r.providerResponse}</p>
                      </div>
                    )}
                    {r.reviewerName && !r.isAnonymous && <p className="text-[10px] text-muted-foreground">— {r.reviewerName}</p>}
                    {(r.isAnonymous || !r.reviewerName) && <p className="text-[10px] text-muted-foreground">Anonymous patient</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {provider.specializations?.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-sm">Specializations</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {provider.specializations.map((s: string) => (
                    <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {provider.servicesOffered?.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-sm">Services offered</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-1">
                  {provider.servicesOffered.map((s: string) => (
                    <li key={s} className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full bg-[hsl(var(--green))] shrink-0" /> {s}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-sm">Practical info</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {provider.ageGroupsServed?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Age groups</p>
                  <p className="mt-0.5">{provider.ageGroupsServed.join(", ")}</p>
                </div>
              )}
              {provider.feeRange && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Fees</p>
                  <p className="mt-0.5">{provider.feeRange}</p>
                </div>
              )}
              {provider.avgSessionLength && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Session length</p>
                  <p className="mt-0.5">{provider.avgSessionLength}</p>
                </div>
              )}
              {provider.insuranceAccepted?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Insurance / payment</p>
                  <p className="mt-0.5">{provider.insuranceAccepted.join(", ")}</p>
                </div>
              )}
              {provider.communitiesServed?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Communities served</p>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {provider.communitiesServed.map((c: string) => (
                      <Badge key={c} variant="outline" className="text-[10px]">{c}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {provider.faithTraditions?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Faith traditions</p>
                  <p className="mt-0.5 text-xs">{provider.faithTraditions.join(", ")}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {provider.culturalCompetencyTraining && (
            <Card>
              <CardHeader><CardTitle className="text-sm">Cultural competency training</CardTitle></CardHeader>
              <CardContent><p className="text-xs text-muted-foreground">{provider.culturalCompetencyTraining}</p></CardContent>
            </Card>
          )}

          {provider.publicProfileLinks && Object.values(provider.publicProfileLinks).some(Boolean) && (
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-1.5"><ExternalLink className="h-3.5 w-3.5 text-[hsl(var(--green))]" />Find me elsewhere</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-1.5">
                  {Object.entries(provider.publicProfileLinks as Record<string, string>).filter(([, v]) => v).map(([platform, url]) => (
                    <a key={platform} href={url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 text-xs text-blue-600 hover:underline capitalize">
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      {platform === "psychologyToday" ? "Psychology Today" :
                       platform === "googleBusiness" ? "Google Business" :
                       platform.charAt(0).toUpperCase() + platform.slice(1)}
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="border-muted/40 bg-muted/20">
            <CardContent className="p-4">
              <VerificationTierLegend />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Patient data-sharing permission dialog ────────────────────────── */}
      <Dialog open={showPermissionDialog} onOpenChange={setShowPermissionDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-navy">
              <ShieldCheck className="h-5 w-5 text-[hsl(var(--green))]" />
              Choose what to share
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <p className="text-sm text-muted-foreground">
              <strong className="text-navy">{provider?.displayName}</strong> will only see the information you choose. You can change or revoke access at any time from My Care Team.
            </p>

            <div className="space-y-2">
              {[
                { value: "no_info",       label: "No health information",     desc: "Connection request only — provider sees your name and that you reached out." },
                { value: "goals_only",    label: "Goals only",                desc: "Your wellness goals in each pillar (Mind, Body, Nutrition, Spirit, Community)." },
                { value: "activities",    label: "Wellness activities only",   desc: "Your logged activities, steps, meals, and mood check-ins." },
                { value: "care_plan",     label: "Limited care plan summary",  desc: "Your active care plan goals and domain focus areas — no clinical notes." },
                { value: "clinical",      label: "Clinical summary",           desc: "Broader access for licensed clinical providers when clinically appropriate." },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${dataAccessLevel === opt.value ? "border-[hsl(var(--green))] bg-[hsl(var(--green))]/5" : "border-border hover:border-[hsl(var(--green))]/40"}`}
                >
                  <input
                    type="radio"
                    name="dataAccess"
                    value={opt.value}
                    checked={dataAccessLevel === opt.value}
                    onChange={() => setDataAccessLevel(opt.value)}
                    className="mt-0.5 accent-[hsl(var(--green))]"
                  />
                  <div>
                    <p className="text-sm font-medium text-navy">{opt.label}</p>
                    <p className="text-xs text-muted-foreground">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>

            {dataAccessLevel === "clinical" && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 flex gap-2 text-xs text-amber-800">
                <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                Clinical summaries are only appropriate for licensed providers on your care team. Diagnosis, medications, and psychiatric notes are never shared with wellness providers.
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => setShowPermissionDialog(false)}>Cancel</Button>
              <Button
                className="flex-1 bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
                onClick={confirmConnect}
                disabled={toggling}
              >
                {toggling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Heart className="h-4 w-4 mr-2" />}
                Send Request
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
