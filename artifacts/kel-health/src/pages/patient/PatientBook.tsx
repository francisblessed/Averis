import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import { VerificationBadge } from "@/components/VerificationBadge";
import {
  Search, Loader2, Star, Globe, Video, MapPin, CheckCircle2,
  Calendar, Clock, X, Heart, ChevronRight, Stethoscope, Send,
  Filter, Users, Sparkles, ShieldCheck,
} from "lucide-react";
import { IntakeFlow } from "./IntakeFlow";
import { PatientHistoryForm } from "./PatientHistoryForm";

// ─── Brand colours ────────────────────────────────────────────────────────────
const TEAL = "hsl(var(--green))";
const NAVY = "#0A1628";

const SESSION_FORMAT_COLORS: Record<string, string> = {
  Telehealth: "bg-sky-100 text-sky-700 border-sky-200",
  "In-person": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "Group":     "bg-violet-100 text-violet-700 border-violet-200",
};

const AVAIL_LABEL: Record<string, { label: string; color: string }> = {
  accepting:     { label: "Accepting clients",  color: "bg-green-100 text-green-700" },
  waitlist:      { label: "Waitlist only",       color: "bg-amber-100 text-amber-700" },
  not_accepting: { label: "Not accepting",       color: "bg-gray-100 text-gray-500"  },
};

// ─── Cultural match bar ───────────────────────────────────────────────────────
function CulturalMatchBar({ score }: { score: number }) {
  if (score === 0) return null;
  const pct = Math.round(score * 100);
  const color = pct >= 75 ? TEAL : pct >= 50 ? "#BA7517" : "#9CA3AF";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground flex items-center gap-1">
          <Sparkles className="h-3 w-3" />
          Cultural match
        </span>
        <span className="font-semibold" style={{ color }}>{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

// ─── Initials avatar ──────────────────────────────────────────────────────────
function Avatar({ name, size = 56 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div
      className="rounded-full flex items-center justify-center font-bold text-white shrink-0"
      style={{ width: size, height: size, background: TEAL, fontSize: size * 0.32 }}
    >
      {initials || <Stethoscope className="h-5 w-5" />}
    </div>
  );
}

// ─── Provider Card ────────────────────────────────────────────────────────────
function ProviderCard({ provider, onBook }: { provider: any; onBook: (p: any) => void }) {
  const avail = AVAIL_LABEL[provider.availabilityStatus] ?? AVAIL_LABEL.accepting;
  const rating = provider.avgRating != null ? Number(provider.avgRating).toFixed(1) : null;
  const isOpen = provider.availabilityStatus !== "not_accepting";

  return (
    <Card className="hover:shadow-md transition-shadow border-gray-200">
      <CardContent className="p-5">
        <div className="flex gap-4">
          {/* Avatar */}
          <Avatar name={provider.displayName} size={60} />

          {/* Main info */}
          <div className="flex-1 min-w-0 space-y-2">
            {/* Header row */}
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-bold text-navy text-base leading-snug">{provider.displayName}</h3>
                <p className="text-sm text-[hsl(var(--green))] font-medium">{provider.providerType}</p>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${avail.color}`}>
                {avail.label}
              </span>
            </div>

            {/* Verification */}
            <div className="flex items-center gap-2 flex-wrap">
              <VerificationBadge tier={provider.verificationTier ?? "pending"} size="sm" showLabel />
              {provider.acceptsWellnessRx && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                  Wellness Rx ✓
                </span>
              )}
              {rating && (
                <span className="text-[11px] flex items-center gap-0.5 text-amber-600 font-semibold">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {rating} ({provider.reviewCount ?? 0})
                </span>
              )}
            </div>

            {/* Session formats */}
            {provider.sessionFormats?.length > 0 && (
              <div className="flex gap-1.5 flex-wrap">
                {provider.sessionFormats.map((fmt: string) => (
                  <span
                    key={fmt}
                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${SESSION_FORMAT_COLORS[fmt] ?? "bg-gray-100 text-gray-600 border-gray-200"}`}
                  >
                    {fmt === "Telehealth" ? <Video className="h-2.5 w-2.5" /> : <MapPin className="h-2.5 w-2.5" />}
                    {fmt}
                  </span>
                ))}
              </div>
            )}

            {/* Languages */}
            {provider.languagesSpoken?.length > 0 && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Globe className="h-3 w-3" />
                {provider.languagesSpoken.join(" · ")}
              </p>
            )}

            {/* Specializations */}
            {provider.specializations?.length > 0 && (
              <div className="flex gap-1 flex-wrap">
                {provider.specializations.slice(0, 3).map((s: string) => (
                  <Badge key={s} variant="secondary" className="text-[10px] px-1.5 py-0">{s}</Badge>
                ))}
                {provider.specializations.length > 3 && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                    +{provider.specializations.length - 3} more
                  </Badge>
                )}
              </div>
            )}

            {/* Bio excerpt */}
            {provider.bio && (
              <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{provider.bio}</p>
            )}

            {/* Cultural match + fee row */}
            <div className="pt-1 space-y-2">
              <CulturalMatchBar score={provider.culturalMatchScore ?? 0} />
              <div className="flex items-center justify-between gap-4">
                {provider.feeRange && (
                  <p className="text-xs font-medium text-navy">{provider.feeRange}</p>
                )}
                <Button
                  size="sm"
                  disabled={!isOpen}
                  onClick={() => onBook(provider)}
                  className="ml-auto text-xs h-8 bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
                >
                  {isOpen ? "Request appointment" : "Waitlist full"}
                  {isOpen && <ChevronRight className="h-3 w-3 ml-0.5" />}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Booking Modal ────────────────────────────────────────────────────────────
function BookingModal({ provider, onClose, onSuccess }: {
  provider: any; onClose: () => void; onSuccess: (bookingRequestId?: string) => void;
}) {
  const [form, setForm] = useState({
    reason: "",
    preferredDate: "",
    preferredTime: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!form.reason.trim()) { toast.error("Please describe your reason for visiting."); return; }
    setSubmitting(true);
    try {
      const res = await api("/booking-requests", {
        method: "POST",
        body: JSON.stringify({
          marketplaceProviderId: provider.id,
          reason: form.reason,
          preferredDate: form.preferredDate || undefined,
          preferredTime: form.preferredTime || undefined,
          message: form.message || undefined,
        }),
      });
      toast.success(`Request sent to ${provider.displayName}!`, {
        style: { background: TEAL, color: "#fff" },
      });
      onSuccess(res?.id);
      onClose();
    } catch (e: any) {
      toast.error(e.message ?? "Could not send request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <Card className="w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
          <div>
            <CardTitle className="text-navy text-lg leading-snug">Request appointment</CardTitle>
            <p className="text-sm text-[hsl(var(--green))] mt-0.5 font-medium">{provider.displayName}</p>
          </div>
          <Button variant="ghost" size="icon" className="shrink-0" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Reason for visit <span className="text-red-500">*</span></Label>
            <Textarea
              placeholder="What would you like to address in your sessions? (e.g., anxiety, grief, stress management)"
              rows={3}
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Preferred date
              </Label>
              <Input
                type="text"
                placeholder={`e.g. ${new Date().toISOString().slice(0, 10)}`}
                value={form.preferredDate}
                onChange={(e) => setForm((f) => ({ ...f, preferredDate: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Preferred time
              </Label>
              <Select value={form.preferredTime} onValueChange={(v) => setForm((f) => ({ ...f, preferredTime: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Any time" />
                </SelectTrigger>
                <SelectContent>
                  {["Morning (8am–12pm)", "Afternoon (12pm–5pm)", "Evening (5pm–8pm)", "Flexible"].map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Additional message <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Textarea
              placeholder="Any other context you'd like the provider to know before reaching out…"
              rows={2}
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
            />
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
              onClick={submit}
              disabled={submitting}
            >
              {submitting
                ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" />Sending…</>
                : <><Send className="h-4 w-4 mr-1.5" />Send request</>}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── My Requests ─────────────────────────────────────────────────────────────
function MyRequests({ requests }: { requests: any[] }) {
  if (requests.length === 0) return null;

  const STATUS_STYLE: Record<string, string> = {
    pending:  "bg-amber-100 text-amber-700",
    accepted: "bg-green-100 text-green-700",
    declined: "bg-red-100 text-red-600",
  };

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-navy">My Booking Requests</h2>
      {requests.map((r) => (
        <Card key={r.id} className="border-gray-200">
          <CardContent className="p-4 flex items-start gap-3">
            <CheckCircle2 className={`h-5 w-5 mt-0.5 shrink-0 ${r.status === "accepted" ? "text-green-600" : r.status === "declined" ? "text-red-500" : "text-amber-500"}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-navy">{r.provider?.displayName ?? "Provider"}</p>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full capitalize shrink-0 ${STATUS_STYLE[r.status] ?? "bg-gray-100 text-gray-600"}`}>
                  {r.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{r.reason}</p>
              {r.preferredDate && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Requested: {r.preferredDate}{r.preferredTime ? ` · ${r.preferredTime}` : ""}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function PatientBook() {
  const [providers, setProviders]     = useState<any[]>([]);
  const [requests, setRequests]       = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [formatFilter, setFormatFilter] = useState<string>("all");
  const [langFilter, setLangFilter]   = useState<string>("all");
  const [rxFilter, setRxFilter]       = useState(false);
  const [bookingProvider, setBookingProvider] = useState<any>(null);
  const [intakeProvider, setIntakeProvider] = useState<any>(null);
  const [checkingIntake, setCheckingIntake] = useState(false);
  const [showHistoryPrompt, setShowHistoryPrompt] = useState(false);
  const [showHistoryForm, setShowHistoryForm] = useState(false);
  const [lastBookingRequestId, setLastBookingRequestId] = useState<string | undefined>();
  const [showFilters, setShowFilters] = useState(false);

  const handleBookRequest = useCallback(async (provider: any) => {
    setCheckingIntake(true);
    try {
      const status = await api<any>("/intake/status");
      if (status.needsIntake) {
        setIntakeProvider(provider);
      } else {
        setBookingProvider(provider);
      }
    } catch {
      setBookingProvider(provider);
    } finally {
      setCheckingIntake(false);
    }
  }, []);

  const load = async () => {
    try {
      const [prov, reqs] = await Promise.all([
        api<any[]>("/marketplace/providers"),
        api<any[]>("/booking-requests").catch(() => [] as any[]),
      ]);
      setProviders(prov ?? []);
      setRequests(reqs ?? []);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── Filter logic ─────────────────────────────────────────────────────────
  const filtered = providers.filter((p) => {
    if (p.availabilityStatus === "not_accepting") return false;
    if (rxFilter && !p.acceptsWellnessRx) return false;
    if (formatFilter !== "all" && !p.sessionFormats?.includes(formatFilter)) return false;
    if (langFilter !== "all" && !p.languagesSpoken?.includes(langFilter)) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !p.displayName.toLowerCase().includes(q) &&
        !(p.bio ?? "").toLowerCase().includes(q) &&
        !(p.providerType ?? "").toLowerCase().includes(q) &&
        !p.specializations?.some((s: string) => s.toLowerCase().includes(q))
      ) return false;
    }
    return true;
  });

  // Build dynamic language list
  const allLanguages = Array.from(new Set(providers.flatMap((p) => p.languagesSpoken ?? []))).sort();

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading providers…
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-3xl font-bold text-navy">Find a Provider</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Browse culturally-matched, verified providers and request an appointment.
        </p>
      </div>

      {/* Search + filter bar */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, specialty, or keyword…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowFilters((f) => !f)}
            className={showFilters ? "border-[hsl(var(--green))] text-[hsl(var(--green))]" : ""}
          >
            <Filter className="h-4 w-4" />
          </Button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl border border-gray-200 bg-gray-50">
            <div className="space-y-1">
              <Label className="text-xs">Session format</Label>
              <Select value={formatFilter} onValueChange={setFormatFilter}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All formats</SelectItem>
                  <SelectItem value="Telehealth">Telehealth</SelectItem>
                  <SelectItem value="In-person">In-person</SelectItem>
                  <SelectItem value="Group">Group</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Language</Label>
              <Select value={langFilter} onValueChange={setLangFilter}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All languages</SelectItem>
                  {allLanguages.map((l) => (
                    <SelectItem key={l} value={l}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Wellness Rx</Label>
              <button
                role="switch"
                aria-checked={rxFilter}
                onClick={() => setRxFilter((v) => !v)}
                className={`mt-1 relative inline-flex h-8 w-full items-center justify-center rounded-md border text-xs font-medium transition-colors ${rxFilter ? "bg-purple-100 border-purple-300 text-purple-700" : "bg-white border-gray-200 text-gray-500"}`}
              >
                {rxFilter ? "Wellness Rx only ✓" : "Include all providers"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Users className="h-4 w-4" />
        <span>
          {filtered.length} provider{filtered.length !== 1 ? "s" : ""} accepting new clients
          {providers.length !== filtered.length && ` (of ${providers.length} total)`}
        </span>
      </div>

      {/* Provider list */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <Heart className="h-10 w-10 mx-auto text-gray-300" />
            <p className="text-sm font-medium text-navy">No providers match your filters</p>
            <p className="text-xs text-muted-foreground">Try adjusting your search or clearing the filters.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => { setSearch(""); setFormatFilter("all"); setLangFilter("all"); setRxFilter(false); }}>
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => (
            <ProviderCard key={p.id} provider={p} onBook={handleBookRequest} />
          ))}
        </div>
      )}

      {/* My past booking requests */}
      <MyRequests requests={requests} />

      {/* Intake flow — intercepts first booking */}
      {intakeProvider && (
        <IntakeFlow
          providerName={intakeProvider.displayName ?? intakeProvider.name ?? "Your Provider"}
          providerId={intakeProvider.userId ?? intakeProvider.id}
          onComplete={() => {
            setIntakeProvider(null);
            setBookingProvider(intakeProvider);
          }}
        />
      )}

      {/* Checking intake overlay */}
      {checkingIntake && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl px-8 py-6 flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-[#277458]" />
            <p className="text-sm font-medium text-[#0A1628]">Checking intake requirements…</p>
          </div>
        </div>
      )}

      {/* Booking modal */}
      {bookingProvider && (
        <BookingModal
          provider={bookingProvider}
          onClose={() => setBookingProvider(null)}
          onSuccess={(bookingRequestId) => {
            load();
            setLastBookingRequestId(bookingRequestId);
            setShowHistoryPrompt(true);
          }}
        />
      )}

      {/* Post-booking history form prompt */}
      {showHistoryPrompt && !showHistoryForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-[#FAFAF8] rounded-2xl shadow-2xl p-6 space-y-5">
            {/* Icon */}
            <div className="flex items-center justify-center">
              <div className="h-16 w-16 rounded-2xl bg-[#277458]/10 flex items-center justify-center">
                <svg className="h-8 w-8 text-[#277458]" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V19.5a2.25 2.25 0 002.25 2.25h.75" />
                </svg>
              </div>
            </div>
            {/* Content */}
            <div className="text-center space-y-2">
              <h2 className="text-xl font-bold text-[#0A1628]">One more step before your appointment</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Please complete your <strong>Patient History Form</strong>. This helps your provider prepare
                and makes your first session more effective.
              </p>
              <div className="flex items-center justify-center gap-4 py-1">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <svg className="h-3.5 w-3.5 text-[#277458]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  8–12 minutes
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <svg className="h-3.5 w-3.5 text-[#277458]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                  Confidential
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <svg className="h-3.5 w-3.5 text-[#277458]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  Auto-saved
                </div>
              </div>
            </div>
            {/* Actions */}
            <div className="space-y-2">
              <button
                className="w-full py-3 rounded-xl bg-[#277458] text-white font-semibold text-sm hover:bg-[#277458]/90 transition-colors"
                onClick={() => { setShowHistoryPrompt(false); setShowHistoryForm(true); }}
              >
                Start Patient History Form
              </button>
              <button
                className="w-full py-2.5 rounded-xl border text-sm text-muted-foreground hover:bg-muted/50 transition-colors"
                onClick={() => setShowHistoryPrompt(false)}
              >
                I'll do this later
              </button>
            </div>
            <p className="text-[10px] text-center text-muted-foreground leading-relaxed">
              Please complete this form at least 24 hours before your appointment.
              You'll receive a reminder if it's not yet complete.
            </p>
          </div>
        </div>
      )}

      {/* Full patient history form */}
      {showHistoryForm && (
        <PatientHistoryForm
          bookingRequestId={lastBookingRequestId}
          onComplete={() => { setShowHistoryForm(false); }}
          onClose={() => setShowHistoryForm(false)}
        />
      )}
    </div>
  );
}
