import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/sonner";
import {
  ChevronRight, ChevronLeft, CheckCircle, ExternalLink, Lock,
  DollarSign, Users, ShieldCheck, Store, ClipboardList, Brain,
  Heart, Star, TrendingUp, Building2, Zap,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface DemoStep {
  number: number;
  title: string;
  role: "patient" | "provider" | "admin" | "marketplace";
  roleLabel: string;
  roleColor: string;
  description: string;
  keyPoints: string[];
  ctaLabel: string;
  ctaHref: string;
  ctaLogin?: { email: string; password: string };
  icon: React.ReactNode;
}

// ─── Steps definition ─────────────────────────────────────────────────────────
const STEPS: DemoStep[] = [
  {
    number: 1,
    title: "Patient intake & 5-domain assessment",
    role: "patient",
    roleLabel: "Patient Portal",
    roleColor: "bg-teal-100 text-teal-800 border-teal-200",
    description:
      "Maya, a new patient, completes a culturally informed intake. She sets her identity (heritage, faith, family structure) and receives her first 5-domain Holistic Wellness Score across Mind, Body, Nutrition, Spirit, and Community.",
    keyPoints: [
      "Culturally responsive intake with heritage, faith, and community fields",
      "Scores across 5 Averis domains (0–10 scale each)",
      "Wellness Map radar chart showing whole-person health at a glance",
      "Immediate care plan recommendations based on scores",
    ],
    ctaLabel: "View Patient Dashboard",
    ctaHref: "/",
    ctaLogin: { email: "maya@example.com", password: "password" },
    icon: <Heart className="h-5 w-5" />,
  },
  {
    number: 2,
    title: "Provider opens the patient snapshot",
    role: "provider",
    roleLabel: "Provider Portal",
    roleColor: "bg-purple-100 text-purple-800 border-purple-200",
    description:
      "Ferdinand, the licensed provider, opens Maya's patient detail. He sees a real-time snapshot: domain scores, recent mood trends, active Rx, and cultural context — all in one view before the session starts.",
    keyPoints: [
      "6-tab patient detail: Snapshot, Journey, Clinical, App Context, Goals, Care Team",
      "Wellness radar with trend comparison to previous check-in",
      "Cultural lens panel with identity, faith, and match preferences",
      "Access warning: all data access is audit logged",
    ],
    ctaLabel: "View Patient Detail",
    ctaHref: "/patients",
    ctaLogin: { email: "ferdinand@kel.health", password: "password" },
    icon: <ClipboardList className="h-5 w-5" />,
  },
  {
    number: 3,
    title: "AI drafts the Holistic Care Plan",
    role: "provider",
    roleLabel: "Provider Portal",
    roleColor: "bg-purple-100 text-purple-800 border-purple-200",
    description:
      "During the session, the AI generates a draft Holistic Care Plan with domain-specific goals, recommended activities, and cultural affirmations. The provider reviews, edits, and refines before approving.",
    keyPoints: [
      "AI drafts goals across all 5 domains with cultural context",
      "Provider can edit each goal and add clinical notes",
      "Auto-save with draft / in-progress / approved status",
      "Care plan becomes visible to patient only after provider approval",
    ],
    ctaLabel: "Start a Session",
    ctaHref: "/new-session",
    ctaLogin: { email: "ferdinand@kel.health", password: "password" },
    icon: <Brain className="h-5 w-5" />,
  },
  {
    number: 4,
    title: "Provider approves & issues a Wellness Rx",
    role: "provider",
    roleLabel: "Provider Portal",
    roleColor: "bg-purple-100 text-purple-800 border-purple-200",
    description:
      "After reviewing the AI draft, the provider approves the care plan and issues a Wellness Rx — a formal referral recommending a specific wellness service (yoga therapy, nutrition coaching, etc.) for the patient to access through the marketplace.",
    keyPoints: [
      "One-click plan approval with clinical signature",
      "Wellness Rx specifies domain, service type, provider category",
      "Patient receives the Rx and can use it in the marketplace",
      "Full audit trail of who approved and when",
    ],
    ctaLabel: "Issue Wellness Rx",
    ctaHref: "/action-required",
    ctaLogin: { email: "ferdinand@kel.health", password: "password" },
    icon: <CheckCircle className="h-5 w-5" />,
  },
  {
    number: 5,
    title: "Patient views the approved plan",
    role: "patient",
    roleLabel: "Patient Portal",
    roleColor: "bg-teal-100 text-teal-800 border-teal-200",
    description:
      "Maya logs in and sees her approved Holistic Care Plan with domain goals, active Wellness Rx referrals, and her holistic score trends across all 5 pillars. She can journal, log activities, and track her progress.",
    keyPoints: [
      "Holistic Score Trends chart across all 5 pillars",
      "Active Wellness Rx displayed with provider name and rationale",
      "Health Profile with 5-pillar self-tracking tabs",
      "Journal, mood check-ins, step tracker, and meal log",
    ],
    ctaLabel: "View Patient Dashboard",
    ctaHref: "/",
    ctaLogin: { email: "maya@example.com", password: "password" },
    icon: <TrendingUp className="h-5 w-5" />,
  },
  {
    number: 6,
    title: "Patient browses the verified marketplace",
    role: "patient",
    roleLabel: "Patient Portal",
    roleColor: "bg-teal-100 text-teal-800 border-teal-200",
    description:
      "Maya opens the Marketplace and searches for a nutritionist or yoga therapist. She sees verified providers with badges, cultural match scores, star ratings, virtual/in-person availability, and insurance acceptance.",
    keyPoints: [
      "Filter by type, language, specialty, session format, Wellness Rx acceptance",
      "Cultural match score shows provider alignment with patient identity",
      "4-tier verification badges: Fully Verified → Credential Verified → Self-Reported → Pending",
      "Real availability status: Accepting / Waitlist / Not Accepting",
    ],
    ctaLabel: "Browse Marketplace",
    ctaHref: "/marketplace",
    ctaLogin: { email: "maya@example.com", password: "password" },
    icon: <Store className="h-5 w-5" />,
  },
  {
    number: 7,
    title: "Patient selects a verified provider",
    role: "patient",
    roleLabel: "Patient Portal",
    roleColor: "bg-teal-100 text-teal-800 border-teal-200",
    description:
      "Maya views a provider's full profile — credentials, bio, cultural approach, reviews, and availability. She decides to connect. Before doing so, the platform asks exactly what she'd like to share.",
    keyPoints: [
      "Full provider profile: credentials, bio, cultural approach, ratings",
      "Dual rating system: Overall rating + Cultural competency rating",
      "Insurance accepted, virtual/in-person, languages spoken",
      "Patient reviews and testimonials from connected patients",
    ],
    ctaLabel: "View a Provider Profile",
    ctaHref: "/marketplace",
    ctaLogin: { email: "maya@example.com", password: "password" },
    icon: <Users className="h-5 w-5" />,
  },
  {
    number: 8,
    title: "Patient chooses exactly what to share",
    role: "patient",
    roleLabel: "Patient Portal",
    roleColor: "bg-teal-100 text-teal-800 border-teal-200",
    description:
      "When Maya clicks 'Request to Connect,' a permission screen appears. She chooses exactly what the provider can see — from no health information at all, up to a limited care plan summary. Clinical notes are never shared with wellness providers.",
    keyPoints: [
      "5 data-sharing levels: None / Goals / Activities / Care Plan / Clinical",
      "Clinical access shows a scope-of-practice safety warning",
      "Patient can revoke access at any time from My Care Team",
      "Selection is stored and enforced on every provider API call",
    ],
    ctaLabel: "Try the Permission Screen",
    ctaHref: "/marketplace",
    ctaLogin: { email: "maya@example.com", password: "password" },
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    number: 9,
    title: "Marketplace provider sees only approved data",
    role: "marketplace",
    roleLabel: "Marketplace Provider",
    roleColor: "bg-amber-100 text-amber-800 border-amber-200",
    description:
      "Marcus, a marketplace provider (LCSW), logs into his dashboard. He can see Maya's connection request — but only the information she approved. No diagnosis, medications, or clinical notes are visible to wellness-category providers.",
    keyPoints: [
      "Provider dashboard: patients, reviews, referrals, analytics",
      "Only sees patient first name, referral goal, wellness domain, and approved activities",
      "Diagnosis, medications, psychiatric notes never shown to wellness partners",
      "Access limited to patients who chose them or were referred via Wellness Rx",
    ],
    ctaLabel: "View Marketplace Dashboard",
    ctaHref: "/",
    ctaLogin: { email: "marcus@demo.provider", password: "password" },
    icon: <Lock className="h-5 w-5" />,
  },
  {
    number: 10,
    title: "Provider care team — access control view",
    role: "provider",
    roleLabel: "Provider Portal",
    roleColor: "bg-purple-100 text-purple-800 border-purple-200",
    description:
      "Ferdinand opens the Care Team tab in Maya's patient detail. He can see every marketplace provider connected to Maya, what data level each can see (patient-approved), and the clinical vs. wellness classification of each provider.",
    keyPoints: [
      "6th tab in PatientDetail: Care Team",
      "Shows each provider's patient-approved access level",
      "Clinical vs. Wellness badge on every team member",
      "Provider access warning banner on all patient pages",
    ],
    ctaLabel: "View Care Team Tab",
    ctaHref: "/patients",
    ctaLogin: { email: "ferdinand@kel.health", password: "password" },
    icon: <Users className="h-5 w-5" />,
  },
  {
    number: 11,
    title: "Admin: verification, subscriptions, audit logs",
    role: "admin",
    roleLabel: "Admin Console",
    roleColor: "bg-red-100 text-red-800 border-red-200",
    description:
      "The admin views the full trust and safety picture: provider verification status, subscription tier and payment status, and every data access event audit logged. Suspicious activity is flagged automatically.",
    keyPoints: [
      "Marketplace Admin Queue: applications, credentials, NPI validation, document uploads",
      "Subscription management: plan tier, payment status, renewal date, hidden profiles",
      "Trust & Safety: audit log of all provider access events",
      "Anomaly detection: flags unusual access patterns for review",
    ],
    ctaLabel: "View Admin Console",
    ctaHref: "/trust-safety",
    ctaLogin: { email: "admin@kel.health", password: "password" },
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    number: 12,
    title: "Provider subscription tiers",
    role: "marketplace",
    roleLabel: "Marketplace Provider",
    roleColor: "bg-amber-100 text-amber-800 border-amber-200",
    description:
      "Marketplace providers subscribe monthly to maintain visibility, receive referrals, and access platform tools. Kel charges a retainer — it does not take commission from provider services.",
    keyPoints: [
      "Starter $49.99/mo — verified listing, basic badge, 5 Wellness Rx/mo",
      "Growth $99.99/mo — priority placement, 25 Rx/mo, photo/video upload",
      "Professional $199/mo — unlimited Rx, featured placement, advanced analytics",
      "Elite Partner $299/mo — org profile, team dashboard, event listings",
    ],
    ctaLabel: "View Subscription Plans",
    ctaHref: "/pricing",
    ctaLogin: { email: "marcus@demo.provider", password: "password" },
    icon: <DollarSign className="h-5 w-5" />,
  },
  {
    number: 13,
    title: "The investor takeaway",
    role: "admin",
    roleLabel: "Business Model",
    roleColor: "bg-navy/10 text-navy border-navy/20",
    description:
      "Kel is a holistic mental healthcare operating system plus a verified provider network. The platform monetizes through three recurring revenue streams without interfering with how providers bill insurance or cash-pay services.",
    keyPoints: [
      "SaaS licensing — clinics and practices pay for the Kel platform",
      "Patient subscriptions — individuals access premium wellness features",
      "Provider marketplace retainers — $49.99 to $299/mo per marketplace provider",
      "No commission taken from provider services in MVP",
    ],
    ctaLabel: "See Full Pricing",
    ctaHref: "/pricing",
    icon: <Building2 className="h-5 w-5" />,
  },
];

// ─── Role color helper ─────────────────────────────────────────────────────────
const ROLE_PILL: Record<string, string> = {
  patient:     "bg-teal-100 text-teal-800 border-teal-200",
  provider:    "bg-purple-100 text-purple-800 border-purple-200",
  admin:       "bg-red-100 text-red-800 border-red-200",
  marketplace: "bg-amber-100 text-amber-800 border-amber-200",
};

// ─── Subscription tiers card ──────────────────────────────────────────────────
const TIERS = [
  { name: "Starter",       price: "$49.99", best: "Solo wellness providers",   color: "border-gray-300",   badge: "bg-gray-100 text-gray-700"   },
  { name: "Growth",        price: "$99.99", best: "Growing providers",          color: "border-teal-300",   badge: "bg-teal-100 text-teal-800"   },
  { name: "Professional",  price: "$199",   best: "Licensed clinicians",        color: "border-purple-300", badge: "bg-purple-100 text-purple-800" },
  { name: "Elite Partner", price: "$299",   best: "Clinics, gyms & studios",   color: "border-amber-400",  badge: "bg-amber-100 text-amber-800"  },
];

// ─── Main component ───────────────────────────────────────────────────────────
export default function InvestorDemo() {
  const [active, setActive] = useState(0);
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const step = STEPS[active];
  const isLast = active === STEPS.length - 1;

  const loginAndNavigate = async (step: DemoStep) => {
    if (!step.ctaLogin || user) {
      navigate(step.ctaHref);
      return;
    }
    setLoading(true);
    try {
      await api("/auth/login", {
        method: "POST",
        body: JSON.stringify(step.ctaLogin),
      });
      window.location.href = step.ctaHref;
    } catch {
      toast.error("Could not auto-login. Use the login page.");
      navigate("/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A1628]">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="border-b border-white/10 bg-[#0A1628]/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-[#277458] flex items-center justify-center text-white font-bold text-sm italic">A</div>
            <div>
              <span className="text-white font-bold tracking-tight italic">averis</span>
              <span className="ml-3 text-xs text-[#277458] font-semibold uppercase tracking-widest">Investor Demo</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white/50 text-sm">Step {active + 1} of {STEPS.length}</span>
            <Link href="/login">
              <Button size="sm" variant="outline" className="text-white border-white/20 bg-white/5 hover:bg-white/10 h-8 text-xs">
                <ExternalLink className="h-3 w-3 mr-1.5" /> Open App
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10 flex gap-8">
        {/* ── Step sidebar ──────────────────────────────────────────────────── */}
        <div className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-24 space-y-1">
            {STEPS.map((s, i) => (
              <button
                key={i}
                onClick={() => setActive(i)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all text-sm ${
                  i === active
                    ? "bg-[#277458]/20 text-[#277458] font-semibold"
                    : i < active
                    ? "text-white/50 hover:text-white/70 hover:bg-white/5"
                    : "text-white/40 hover:text-white/60 hover:bg-white/5"
                }`}
              >
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  i < active ? "bg-[#277458] text-white" : i === active ? "bg-[#277458] text-white" : "bg-white/10 text-white/40"
                }`}>
                  {i < active ? <CheckCircle className="h-3.5 w-3.5" /> : i + 1}
                </div>
                <span className="truncate">{s.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Main content ──────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Step card */}
          <Card className="bg-white/5 border-white/10 text-white">
            <CardHeader className="pb-4">
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-xl bg-[#277458]/20 border border-[#277458]/30 flex items-center justify-center text-[#277458] shrink-0">
                  {step.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge variant="outline" className={`text-xs border ${ROLE_PILL[step.role]}`}>
                      {step.roleLabel}
                    </Badge>
                    <span className="text-white/30 text-xs">Step {step.number} of {STEPS.length}</span>
                  </div>
                  <CardTitle className="text-xl font-bold text-white leading-snug">{step.title}</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-white/70 leading-relaxed">{step.description}</p>

              <div className="grid sm:grid-cols-2 gap-2">
                {step.keyPoints.map((pt, i) => (
                  <div key={i} className="flex items-start gap-2.5 bg-white/5 rounded-lg px-3 py-2.5">
                    <CheckCircle className="h-4 w-4 text-[#277458] shrink-0 mt-0.5" />
                    <span className="text-sm text-white/80">{pt}</span>
                  </div>
                ))}
              </div>

              {/* Subscription tiers card (step 12) */}
              {step.number === 12 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
                  {TIERS.map((t) => (
                    <div key={t.name} className={`rounded-xl border-2 ${t.color} bg-white/5 p-4 text-center`}>
                      <p className="text-2xl font-bold text-white">{t.price}</p>
                      <p className="text-xs text-white/50 mt-0.5">per month</p>
                      <div className={`text-xs font-semibold mt-2 px-2 py-0.5 rounded-full ${t.badge} mx-auto inline-block`}>{t.name}</div>
                      <p className="text-xs text-white/40 mt-1.5">{t.best}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Investor takeaway (step 13) */}
              {isLast && (
                <div className="rounded-xl border border-[#277458]/30 bg-[#277458]/10 p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-[#277458]" />
                    <h3 className="font-bold text-white text-base">Investor Takeaway</h3>
                  </div>
                  <p className="text-white/70 text-sm leading-relaxed">
                    Kel is a <strong className="text-white">holistic mental healthcare operating system</strong> combined with a <strong className="text-white">verified provider network</strong>. The platform generates recurring revenue through three streams without competing with or taking commission from provider services.
                  </p>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {[
                      { label: "SaaS Licensing", desc: "Clinics & practices pay for the platform", icon: "🏥" },
                      { label: "Patient Subscriptions", desc: "Individuals pay for premium wellness access", icon: "👤" },
                      { label: "Provider Retainers", desc: "$49.99–$299/mo per marketplace provider", icon: "🏪" },
                    ].map((r) => (
                      <div key={r.label} className="bg-white/5 rounded-lg p-3 text-center">
                        <div className="text-2xl mb-1">{r.icon}</div>
                        <p className="text-xs font-bold text-white">{r.label}</p>
                        <p className="text-xs text-white/50 mt-0.5">{r.desc}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-white/40 text-center italic">
                    "Different Voices. One Standard of Care."
                  </p>
                </div>
              )}

              {/* CTA + nav */}
              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <Button
                  variant="ghost"
                  className="text-white/60 hover:text-white hover:bg-white/5 gap-1.5"
                  disabled={active === 0}
                  onClick={() => setActive((a) => a - 1)}
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    className="bg-[#277458] hover:bg-[#277458]/90 text-white gap-1.5"
                    disabled={loading}
                    onClick={() => loginAndNavigate(step)}
                  >
                    <ExternalLink className="h-4 w-4" />
                    {step.ctaLabel}
                  </Button>

                  {!isLast && (
                    <Button
                      variant="outline"
                      className="text-white border-white/20 bg-white/5 hover:bg-white/10 gap-1.5"
                      onClick={() => setActive((a) => a + 1)}
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Progress dots */}
          <div className="flex justify-center gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => setActive(i)}
                className={`rounded-full transition-all ${
                  i === active ? "w-6 h-2 bg-[#277458]" : i < active ? "w-2 h-2 bg-[#277458]/50" : "w-2 h-2 bg-white/15"
                }`}
              />
            ))}
          </div>

          {/* Quick-jump role grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { role: "patient",     label: "Patient Portal",    emoji: "👤", step: 0, login: { email: "maya@example.com",        password: "password" } },
              { role: "provider",    label: "Provider Portal",   emoji: "🩺", step: 1, login: { email: "ferdinand@kel.health",    password: "password" } },
              { role: "marketplace", label: "Marketplace Pro",   emoji: "🏪", step: 8, login: { email: "marcus@demo.provider",    password: "password" } },
              { role: "admin",       label: "Admin Console",     emoji: "🛡️", step: 10, login: { email: "admin@kel.health",       password: "password" } },
            ].map((r) => (
              <button
                key={r.role}
                onClick={() => setActive(r.step)}
                className={`rounded-xl border p-3 text-left transition-all hover:scale-[1.02] ${
                  step.role === r.role ? "border-[#277458]/60 bg-[#277458]/10" : "border-white/10 bg-white/3 hover:bg-white/8"
                }`}
              >
                <div className="text-xl mb-1">{r.emoji}</div>
                <p className="text-xs font-semibold text-white">{r.label}</p>
                <p className="text-xs text-white/40 mt-0.5">Jump to step {r.step + 1}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
