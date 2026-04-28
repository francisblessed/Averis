import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { VerificationBadge } from "@/components/VerificationBadge";
import { Eye, ShieldCheck, Clock, XCircle, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";

const TIER_OPTIONS = [
  { value: "fully_verified",      label: "🟢 Fully Verified — license + ID + admin reviewed" },
  { value: "credential_verified", label: "🔵 Credential Verified — credential doc confirmed, manual review pending" },
  { value: "self_reported",       label: "🟡 Self-Reported — profile complete, no credential upload required" },
];

function AutoCheckResults({ results }: { results: any }) {
  if (!results) return <p className="text-xs text-muted-foreground italic">Auto-checks not yet run.</p>;

  const checks = [
    { key: "npiValid",          label: "NPI Registry",        detail: results.npiData ? `Found: ${results.npiData.name?.first_name ?? ""} ${results.npiData.name?.last_name ?? ""} (${results.npiData.type ?? ""})` : "Not found or not applicable" },
    { key: "licenseFormatValid",label: "License format",      detail: "Format check against known patterns" },
    { key: "duplicateFree",     label: "No duplicate account",detail: "No other account with same NPI/license" },
    { key: "headshotPresent",   label: "Headshot uploaded",   detail: "Required for verified badge" },
    { key: "allFieldsComplete", label: "Required fields",     detail: "Display name, type, languages, bio, agreements" },
  ];

  return (
    <div className="space-y-1.5">
      {checks.map(({ key, label, detail }) => {
        const pass = results[key as keyof typeof results];
        return (
          <div key={key} className={`flex items-start gap-2 p-2 rounded text-xs ${pass ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
            {pass
              ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-green-600" />
              : <AlertCircle  className="h-3.5 w-3.5 shrink-0 mt-0.5 text-red-500" />}
            <div>
              <span className="font-semibold">{label}</span>
              {!pass && <span className="ml-1 text-red-600">— {detail}</span>}
              {pass && key === "npiValid" && results.npiData && (
                <span className="ml-1 text-green-700"> — {results.npiData.name?.first_name} {results.npiData.name?.last_name} ({results.npiData.type})</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function MarketplaceAdminQueue() {
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [tiers, setTiers] = useState<Record<string, string>>({});
  const [actioning, setActioning] = useState<string | null>(null);
  const [rerunning, setRerunning] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const load = () => {
    setLoading(true);
    api("/marketplace/admin/queue").then(setQueue).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const action = async (id: string, status: string) => {
    setActioning(id);
    try {
      await api(`/marketplace/admin/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status, verificationNotes: notes[id], verificationTier: tiers[id] }),
      });
      toast.success(
        status === "verified" ? "Provider verified and listed in marketplace." :
        status === "rejected" ? "Application rejected." : "Marked for further review.",
        { style: { background: "#277458", color: "#fff" } },
      );
      load();
    } catch (e: any) {
      toast.error(e.message || "Action failed.");
    } finally {
      setActioning(null);
    }
  };

  const rerunChecks = async (id: string) => {
    setRerunning(id);
    try {
      const result = await api(`/marketplace/admin/${id}/rerun-checks`, { method: "POST" });
      setQueue((q) => q.map((p) => p.id === id ? { ...p, autoCheckResults: (result as any).autoCheckResults } : p));
      toast.success("Automated checks re-run.", { style: { background: "#277458", color: "#fff" } });
    } catch (e: any) {
      toast.error(e.message || "Could not re-run checks.");
    } finally {
      setRerunning(null);
    }
  };

  if (loading) return <div className="p-8 text-muted-foreground">Loading queue…</div>;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Marketplace Verification Queue</h1>
        <p className="text-muted-foreground mt-1">{queue.length} pending application{queue.length !== 1 ? "s" : ""}</p>
      </div>

      {/* Tier legend */}
      <div className="border rounded-lg p-4 bg-white">
        <p className="text-xs font-semibold text-navy mb-3">Verification Badge Tiers</p>
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { tier: "fully_verified",       desc: "License/certification confirmed, ID verified, headshot approved, all documents reviewed." },
            { tier: "credential_verified",  desc: "Credential document confirmed. Manual review not yet complete." },
            { tier: "self_reported",        desc: "Profile complete. Credential upload not required for this provider type (e.g. community facilitators)." },
          ].map(({ tier, desc }) => (
            <div key={tier} className="space-y-1">
              <VerificationBadge tier={tier} size="md" showLabel={true} />
              <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <ShieldCheck className="h-12 w-12 text-[hsl(var(--green))] mx-auto opacity-40" />
          <p className="font-medium text-navy">All caught up</p>
          <p className="text-sm text-muted-foreground">No pending applications to review.</p>
        </div>
      ) : (
        queue.map((p) => (
          <div key={p.id} className="border rounded-xl bg-white shadow-sm overflow-hidden">
            {/* Header */}
            <div className="p-5 flex items-start justify-between gap-3 flex-wrap border-b bg-muted/30">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-bold text-navy text-lg">{p.displayName || p.legalName || "Unnamed"}</h2>
                  <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-700">
                    <Clock className="h-3 w-3 mr-1" /> Pending
                  </Badge>
                </div>
                <p className="text-sm text-[hsl(var(--green))] font-medium">{p.providerType}</p>
                <p className="text-sm text-muted-foreground">{p.email} · {p.practiceLocation}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  Submitted {p.submittedAt ? new Date(p.submittedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—"}
                </span>
                <button
                  onClick={() => setExpanded((e) => ({ ...e, [p.id]: !e[p.id] }))}
                  className="text-xs text-[hsl(var(--green))] font-semibold hover:underline"
                >
                  {expanded[p.id] ? "Collapse" : "Expand all"}
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Auto-check results */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Automated checks</p>
                  <button
                    onClick={() => rerunChecks(p.id)}
                    disabled={rerunning === p.id}
                    className="text-xs text-[hsl(var(--green))] flex items-center gap-1 hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${rerunning === p.id ? "animate-spin" : ""}`} />
                    Re-run checks
                  </button>
                </div>
                <AutoCheckResults results={p.autoCheckResults} />
              </div>

              {/* Provider details */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm border-t pt-3">
                {p.licenseNumber && (
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">License #</p>
                    <p>{p.licenseNumber}</p>
                    {p.issuingOrganization && <p className="text-xs text-muted-foreground">{p.issuingOrganization}</p>}
                  </div>
                )}
                {p.npiNumber && (
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">NPI</p>
                    <p>{p.npiNumber}</p>
                  </div>
                )}
                {p.statesOfPractice?.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">States</p>
                    <p>{p.statesOfPractice.join(", ")}</p>
                  </div>
                )}
                {p.yearsInPractice && (
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Experience</p>
                    <p>{p.yearsInPractice} years</p>
                  </div>
                )}
                {p.languagesSpoken?.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Languages</p>
                    <p>{p.languagesSpoken.join(", ")}</p>
                  </div>
                )}
                {p.accountType && (
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Account type</p>
                    <p className="capitalize">{p.accountType}</p>
                  </div>
                )}
              </div>

              {/* Documents uploaded */}
              {(p.credentialDocUrl || p.idDocUrl || p.liabilityInsuranceUrl) && (
                <div className="border rounded-lg p-3 space-y-2 bg-blue-50/50">
                  <p className="text-xs font-semibold text-navy uppercase tracking-wider">Uploaded documents</p>
                  <div className="space-y-1">
                    {p.credentialDocUrl && (
                      <a href={p.credentialDocUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-blue-700 hover:underline">
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        Primary credential ({p.credentialDocType || "document"})
                      </a>
                    )}
                    {p.liabilityInsuranceUrl && (
                      <a href={p.liabilityInsuranceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-blue-700 hover:underline">
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        Liability insurance certificate
                      </a>
                    )}
                    {p.idDocUrl && (
                      <a href={p.idDocUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-blue-700 hover:underline">
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        Government-issued ID ({p.idDocType || "document"}) — <span className="text-amber-700 font-semibold">confidential</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* References */}
              {expanded[p.id] && p.providerReferences?.length > 0 && (
                <div className="border rounded-lg p-3 space-y-2">
                  <p className="text-xs font-semibold text-navy uppercase tracking-wider">Professional references ({p.providerReferences.length})</p>
                  {p.providerReferences.map((ref: any, i: number) => (
                    <div key={i} className="text-sm">
                      <span className="font-medium">{ref.name}</span>
                      {ref.relationship && <span className="text-muted-foreground"> · {ref.relationship}</span>}
                      {ref.email && <span className="text-blue-600 ml-2">{ref.email}</span>}
                    </div>
                  ))}
                </div>
              )}

              {/* Public links */}
              {expanded[p.id] && p.publicProfileLinks && Object.values(p.publicProfileLinks).some(Boolean) && (
                <div className="border rounded-lg p-3 space-y-2">
                  <p className="text-xs font-semibold text-navy uppercase tracking-wider">Public profiles</p>
                  <div className="flex flex-wrap gap-3">
                    {Object.entries(p.publicProfileLinks as Record<string, string>).filter(([, v]) => v).map(([platform, url]) => (
                      <a key={platform} href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline capitalize flex items-center gap-0.5">
                        {platform} <span className="text-[10px]">↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Bio excerpt */}
              {p.bio && (
                <div className="border-t pt-3">
                  <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">Bio</p>
                  <p className={`text-sm text-muted-foreground ${expanded[p.id] ? "" : "line-clamp-3"}`}>{p.bio}</p>
                </div>
              )}

              {/* Communities */}
              {p.communitiesServed?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">Communities served</p>
                  <div className="flex flex-wrap gap-1">
                    {p.communitiesServed.map((c: string) => <Badge key={c} variant="outline" className="text-xs">{c}</Badge>)}
                  </div>
                </div>
              )}

              {/* Agreements */}
              {expanded[p.id] && (
                <div className="border rounded-lg p-3 bg-muted/30 space-y-1">
                  <p className="text-xs font-semibold text-navy uppercase tracking-wider">Signed agreements</p>
                  {[
                    { key: "agreementConductSigned",   label: "Code of Conduct" },
                    { key: "agreementCulturalSigned",  label: "Cultural Competency Commitment" },
                    { key: "agreementWellnessRxSigned",label: "Wellness Rx Protocol" },
                    { key: "agreementTosSigned",       label: "Terms of Service" },
                    { key: "agreementPrivacySigned",   label: "Privacy Policy" },
                  ].map(({ key, label }) => (
                    <div key={key} className={`flex items-center gap-2 text-xs ${(p as any)[key] ? "text-green-700" : "text-red-600"}`}>
                      {(p as any)[key] ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                      {label}
                    </div>
                  ))}
                </div>
              )}

              {/* Admin actions */}
              <div className="border-t pt-4 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Assign verification tier
                  </label>
                  <select
                    className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={tiers[p.id] ?? ""}
                    onChange={(e) => setTiers((t) => ({ ...t, [p.id]: e.target.value }))}
                  >
                    <option value="">Auto-detect from documents uploaded</option>
                    {TIER_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Reviewer notes (shown to provider if rejected or requesting more info)
                  </label>
                  <Textarea
                    className="mt-1"
                    rows={2}
                    placeholder="Optional notes…"
                    value={notes[p.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [p.id]: e.target.value }))}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={actioning === p.id}
                    onClick={() => action(p.id, "verified")}
                    className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
                  >
                    <ShieldCheck className="h-4 w-4 mr-1.5" /> Verify & Publish
                  </Button>
                  <Button
                    disabled={actioning === p.id}
                    variant="outline"
                    className="border-amber-400 text-amber-700 hover:bg-amber-50"
                    onClick={() => action(p.id, "under_review")}
                  >
                    <Clock className="h-4 w-4 mr-1.5" /> Request more info
                  </Button>
                  <Button
                    disabled={actioning === p.id}
                    variant="outline"
                    className="border-red-300 text-red-600 hover:bg-red-50"
                    onClick={() => action(p.id, "rejected")}
                  >
                    <XCircle className="h-4 w-4 mr-1.5" /> Reject
                  </Button>
                  <Link href={`/marketplace/${p.id}`}>
                    <Button variant="ghost" size="sm" className="text-muted-foreground">
                      <Eye className="h-4 w-4 mr-1.5" /> Preview profile
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
