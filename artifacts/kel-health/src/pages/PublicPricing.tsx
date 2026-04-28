import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, X, ChevronDown, ChevronUp, Mail } from "lucide-react";

const PLANS = [
  {
    id: "basic",
    name: "Basic Listing",
    monthly: 49,
    annual: 41,
    badge: null,
    highlight: false,
    description: "Solo wellness providers ready to be discovered.",
    features: [
      "Verified provider badge",
      "Listed in patient search",
      "Receive connection requests",
      "Basic messaging",
      "Wellness Rx recipient",
      "Profile analytics",
    ],
  },
  {
    id: "pro",
    name: "Pro Provider",
    monthly: 124,
    annual: 103,
    badge: "Most Popular",
    highlight: true,
    description: "Established studios and wellness practices.",
    features: [
      "Everything in Basic",
      "Priority search placement",
      "Build Wellness Packages",
      "Detailed analytics dashboard",
      "Priority Wellness Rx routing",
      "Monthly 'Recommended' feature",
      "Up to 3 team profiles",
      "Studio photos (up to 10)",
    ],
  },
  {
    id: "clinical",
    name: "Pro + Clinical",
    monthly: 174,
    annual: 145,
    badge: null,
    highlight: false,
    description: "Licensed clinicians from external practices.",
    features: [
      "Everything in Pro",
      "Kel 5-Domain Check-In tool",
      "Build & update Care Plans",
      "Issue Wellness Rx",
      "Collaborative Care messaging",
      "Clinical outcome reports",
      "Two-way Wellness Rx referrals",
      "Up to 5 team profiles",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise Partner",
    monthly: 299,
    annual: 249,
    badge: "Partner",
    highlight: false,
    description: "Group practices, wellness centers, large orgs.",
    features: [
      "Everything in Clinical",
      "Unlimited team profiles",
      "Custom practice branding",
      "Dedicated account support",
      "Co-marketing with Kel Health",
      "Early access to new features",
      "Verified Partner badge",
      "Custom analytics CSV exports",
    ],
  },
];

const FEATURE_COMPARISON = [
  { label: "Verified provider badge", basic: true, pro: true, clinical: true, enterprise: true },
  { label: "Listed in patient search", basic: true, pro: true, clinical: true, enterprise: true },
  { label: "Basic messaging", basic: true, pro: true, clinical: true, enterprise: true },
  { label: "Wellness Rx recipient", basic: true, pro: true, clinical: true, enterprise: true },
  { label: "Priority search placement", basic: false, pro: true, clinical: true, enterprise: true },
  { label: "Build Wellness Packages", basic: false, pro: true, clinical: true, enterprise: true },
  { label: "Detailed analytics", basic: false, pro: true, clinical: true, enterprise: true },
  { label: "Studio photos", basic: false, pro: true, clinical: true, enterprise: true },
  { label: "Kel 5-Domain Check-In tool", basic: false, pro: false, clinical: true, enterprise: true },
  { label: "Build & update Care Plans", basic: false, pro: false, clinical: true, enterprise: true },
  { label: "Issue Wellness Rx", basic: false, pro: false, clinical: true, enterprise: true },
  { label: "Two-way referrals", basic: false, pro: false, clinical: true, enterprise: true },
  { label: "Unlimited team profiles", basic: false, pro: false, clinical: false, enterprise: true },
  { label: "Custom branding", basic: false, pro: false, clinical: false, enterprise: true },
  { label: "Dedicated account support", basic: false, pro: false, clinical: false, enterprise: true },
  { label: "Co-marketing campaigns", basic: false, pro: false, clinical: false, enterprise: true },
];

const FAQS = [
  {
    q: "What happens if I cancel?",
    a: "Your subscription remains active through the end of your current billing period. After that, your profile is removed from patient search and your marketplace access ends. You can reactivate at any time.",
  },
  {
    q: "Can I switch plans?",
    a: "Yes. You can upgrade or downgrade at any time through your billing dashboard. Upgrades take effect immediately; downgrades take effect at the next billing period.",
  },
  {
    q: "Do you take a percentage of my sessions?",
    a: "No. Kel Health charges a flat monthly subscription — we do not take a percentage of your direct session bookings. For Wellness Packages built through the platform, a 12% coordination fee applies to the wellness components only. Clinical sessions billed to insurance are handled entirely separately.",
  },
  {
    q: "What is a Wellness Rx and how do I receive one?",
    a: "A Wellness Rx is a clinician-issued prescription recommending specific wellness services — like yoga, nutrition counseling, or somatic therapy. When a Kel Health clinical provider prescribes a service in your specialty, you receive it in your Wellness Rx inbox. You can then accept the patient, schedule sessions, and coordinate care directly through the platform.",
  },
  {
    q: "How does verification work?",
    a: "All providers go through a multi-step verification process: application review, credential document upload (license, insurance), NPI validation, and identity verification. Providers earn one of three badges — Self-Reported, Credential Verified, or Fully Verified — based on what's been confirmed. The Kel team reviews and approves each application.",
  },
];

function CheckMark({ val }: { val: boolean }) {
  return val
    ? <Check className="h-4 w-4 text-[hsl(var(--green))] mx-auto" />
    : <X className="h-4 w-4 text-gray-200 mx-auto" />;
}

export default function PublicPricing() {
  const [, navigate] = useLocation();
  const [interval, setInterval] = useState<"monthly" | "annual">("monthly");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="bg-[#0A1628] px-6 py-4 flex items-center justify-between">
        <button onClick={() => navigate("/")} className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-[hsl(var(--green))] flex items-center justify-center text-white font-bold text-sm">K</div>
          <span className="text-white font-bold text-lg tracking-tight">Kel Health</span>
        </button>
        <div className="flex items-center gap-3">
          <Button variant="ghost" className="text-white hover:text-white hover:bg-white/10 text-sm" onClick={() => navigate("/login")}>Sign in</Button>
          <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white text-sm" onClick={() => navigate("/marketplace/join")}>Join as Provider</Button>
        </div>
      </header>

      {/* Hero */}
      <div className="bg-[#0A1628] pb-16 pt-12 px-6 text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">Provider Pricing</h1>
        <p className="mt-3 text-lg text-white/70 max-w-xl mx-auto">Simple, transparent plans. No hidden fees. No session commissions.</p>

        {/* Toggle */}
        <div className="mt-8 inline-flex items-center gap-1 bg-white/10 rounded-full p-1">
          <button
            onClick={() => setInterval("monthly")}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${interval === "monthly" ? "bg-white text-[#0A1628]" : "text-white/80 hover:text-white"}`}
          >Monthly</button>
          <button
            onClick={() => setInterval("annual")}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${interval === "annual" ? "bg-white text-[#0A1628]" : "text-white/80 hover:text-white"}`}
          >Annual <span className="text-[hsl(var(--green))] font-semibold ml-1">Save ~17%</span></button>
        </div>
      </div>

      {/* Plan cards */}
      <div className="max-w-6xl mx-auto px-4 -mt-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl p-6 flex flex-col shadow-sm border-2 transition-all ${
                plan.highlight ? "border-[hsl(var(--green))] shadow-lg" : "border-gray-100"
              }`}
            >
              {plan.badge ? (
                <div className="mb-3">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                    plan.highlight ? "bg-[hsl(var(--green))]/10 text-[hsl(var(--green))]" : "bg-[#0A1628]/10 text-[#0A1628]"
                  }`}>{plan.badge}</span>
                </div>
              ) : <div className="mb-3 h-6" />}

              <h3 className="text-lg font-bold text-[#0A1628]">{plan.name}</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">{plan.description}</p>

              <div className="mt-4 mb-6">
                <span className="text-4xl font-bold text-[#0A1628]">${interval === "monthly" ? plan.monthly : plan.annual}</span>
                <span className="text-sm text-gray-400 ml-1">/mo</span>
                {interval === "annual" && <div className="text-xs text-[hsl(var(--green))] mt-0.5">Billed annually</div>}
              </div>

              <ul className="space-y-2 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-gray-700">
                    <Check className="h-3.5 w-3.5 text-[hsl(var(--green))] shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button
                className={`mt-6 w-full text-sm ${plan.highlight ? "bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white" : "bg-[#0A1628] hover:bg-[#0A1628]/90 text-white"}`}
                onClick={() => navigate("/marketplace/join")}
              >
                Get started
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Comparison table */}
      <div className="max-w-5xl mx-auto px-4 mt-20">
        <h2 className="text-2xl font-bold text-[#0A1628] text-center mb-8">Full feature comparison</h2>
        <div className="overflow-x-auto rounded-xl border border-gray-100 shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 font-semibold text-gray-500 w-1/2">Feature</th>
                {PLANS.map((p) => (
                  <th key={p.id} className={`py-3 px-4 font-semibold text-center ${p.highlight ? "text-[hsl(var(--green))]" : "text-[#0A1628]"}`}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEATURE_COMPARISON.map((row, i) => (
                <tr key={row.label} className={i % 2 === 0 ? "bg-gray-50/50" : "bg-white"}>
                  <td className="py-2.5 px-4 text-gray-700">{row.label}</td>
                  <td className="py-2.5 px-4"><CheckMark val={row.basic} /></td>
                  <td className="py-2.5 px-4"><CheckMark val={row.pro} /></td>
                  <td className="py-2.5 px-4"><CheckMark val={row.clinical} /></td>
                  <td className="py-2.5 px-4"><CheckMark val={row.enterprise} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ */}
      <div className="max-w-3xl mx-auto px-4 mt-20">
        <h2 className="text-2xl font-bold text-[#0A1628] text-center mb-8">Frequently asked questions</h2>
        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <div key={i} className="border border-gray-100 rounded-xl overflow-hidden">
              <button
                className="w-full flex items-center justify-between px-5 py-4 text-left"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                <span className="font-semibold text-[#0A1628] text-sm">{faq.q}</span>
                {openFaq === i
                  ? <ChevronUp className="h-4 w-4 text-gray-400 shrink-0" />
                  : <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />}
              </button>
              {openFaq === i && (
                <div className="px-5 pb-4 text-sm text-gray-600 leading-relaxed border-t border-gray-50 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Contact */}
      <div className="mt-20 bg-[#0A1628] py-14 px-6 text-center">
        <h2 className="text-2xl font-bold text-white">Questions? We're here.</h2>
        <p className="text-white/70 mt-2 text-sm">Not sure which plan is right for you? Reach out and we'll help you find the best fit.</p>
        <a
          href="mailto:providers@kel.health"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white font-semibold rounded-lg text-sm transition-colors"
        >
          <Mail className="h-4 w-4" />
          Contact us at providers@kel.health
        </a>
        <div className="mt-4 text-white/40 text-xs">© {new Date().getFullYear()} Kel Health & Wellness</div>
      </div>
    </div>
  );
}
