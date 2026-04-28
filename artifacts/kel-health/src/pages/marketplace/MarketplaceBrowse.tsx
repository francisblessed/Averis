import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { Search, MapPin, Globe, Heart, HeartOff, Filter, X, Star } from "lucide-react";
import { VerificationBadge } from "@/components/VerificationBadge";

const AVAILABILITY_CONFIG: Record<string, { label: string; dot: string; color: string }> = {
  accepting:     { label: "Accepting new clients", dot: "bg-green-500",  color: "text-green-700" },
  waitlist:      { label: "Waitlist",               dot: "bg-amber-400",  color: "text-amber-700" },
  not_accepting: { label: "Not accepting",          dot: "bg-gray-400",   color: "text-gray-500"  },
};

const SESSION_FORMAT_ICONS: Record<string, string> = {
  "In-person": "🏢", "Telehealth": "💻", "Hybrid (both)": "🔄",
  "Home visits": "🏠", "Group sessions": "👥",
};

const ALL_TYPES = [
  "Psychiatrist (MD / DO)", "Licensed Clinical Social Worker (LCSW)",
  "Licensed Marriage and Family Therapist (LMFT)", "Licensed Professional Counselor (LPC)",
  "Licensed Clinical Psychologist (PhD / PsyD)", "Registered Dietitian / Nutritionist (RD / RDN)",
  "Personal Trainer (NASM / ACE / ISSA)", "Yoga Instructor (RYT-200 / RYT-500)",
  "Mindfulness / Meditation Coach", "Life Coach (ICF certified)", "Spiritual Director / Chaplain",
  "Faith-based Counselor", "Recovery Coach (CARC / CCAR)", "Somatic Therapist",
  "Cultural Wellness Practitioner", "Other",
];

const LANGUAGES = ["English","Spanish","French","Portuguese","Arabic","Mandarin","Haitian Creole","Tagalog","Korean","Vietnamese","Amharic","Yoruba"];
const FORMATS = ["In-person","Telehealth","Hybrid (both)","Home visits","Group sessions"];
const SPECIALIZATIONS = ["Anxiety","Depression","ADHD / ADD","Trauma / PTSD","Grief & loss","Relationship issues","Addiction / Substance use","Eating disorders","Chronic pain","Spiritual crisis","Burnout","Cultural identity"];

function ProviderCard({ p, onConnect }: { p: any; onConnect: (id: string, connect: boolean) => void }) {
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      if (p.isSelected) {
        await api(`/marketplace/select/${p.id}`, { method: "DELETE" });
        toast.success("Disconnected from provider.");
      } else {
        await api(`/marketplace/select/${p.id}`, { method: "POST" });
        toast.success("Connected! This provider can now see your profile.", { style: { background: "#277458", color: "#fff" } });
      }
      onConnect(p.id, !p.isSelected);
    } catch (e: any) {
      toast.error(e.message || "Could not update connection.");
    } finally {
      setBusy(false);
    }
  };

  const avail = AVAILABILITY_CONFIG[p.availabilityStatus ?? "accepting"];

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex gap-4">
          {p.headshot ? (
            <img src={p.headshot} alt={p.displayName} className="h-16 w-16 rounded-full object-cover shrink-0 border-2 border-[hsl(var(--green))]/20" onError={(e) => { e.currentTarget.style.display = "none"; }} />
          ) : (
            <div className="h-16 w-16 rounded-full bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] flex items-center justify-center text-2xl font-bold shrink-0">
              {p.displayName?.[0] ?? "?"}
            </div>
          )}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-navy">{p.displayName}</div>
                <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                  <p className="text-xs text-[hsl(var(--green))] font-medium">{p.providerType}</p>
                  <VerificationBadge tier={p.verificationTier ?? "pending"} size="sm" showLabel={true} />
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                {p.acceptsWellnessRx && (
                  <Badge className="bg-navy/10 text-navy text-[10px] shrink-0">Wellness Rx</Badge>
                )}
                <div className="flex items-center gap-1">
                  <span className={`h-2 w-2 rounded-full shrink-0 ${avail.dot}`} />
                  <span className={`text-[10px] font-medium ${avail.color} whitespace-nowrap`}>{avail.label}</span>
                </div>
              </div>
            </div>

            {/* Star rating */}
            {p.avgRating != null && (
              <div className="flex items-center gap-1.5">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className={`h-3 w-3 ${i <= Math.round(p.avgRating) ? "fill-amber-400 text-amber-400" : "text-gray-200"}`} />
                  ))}
                </div>
                <span className="text-[10px] text-muted-foreground">{p.avgRating.toFixed(1)} ({p.reviewCount})</span>
              </div>
            )}

            {/* Cultural match bar */}
            {p.culturalMatchScore > 0 && (
              <div className="space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground font-semibold">Cultural match</span>
                  <span className="text-[10px] font-semibold" style={{ color: p.culturalMatchScore >= 70 ? "#277458" : p.culturalMatchScore >= 40 ? "#d97706" : "#6b7280" }}>{p.culturalMatchScore}%</span>
                </div>
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${p.culturalMatchScore}%`,
                      background: p.culturalMatchScore >= 70 ? "#277458" : p.culturalMatchScore >= 40 ? "#f59e0b" : "#9ca3af",
                    }}
                  />
                </div>
              </div>
            )}

            {p.practiceLocation && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3 shrink-0" />
                {p.practiceLocation}
              </div>
            )}

            {p.languagesSpoken?.length > 0 && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Globe className="h-3 w-3 shrink-0" />
                {p.languagesSpoken.slice(0, 3).join(", ")}
                {p.languagesSpoken.length > 3 && ` +${p.languagesSpoken.length - 3}`}
              </div>
            )}

            {p.sessionFormats?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {p.sessionFormats.map((f: string) => (
                  <span key={f} className="text-xs text-muted-foreground">{SESSION_FORMAT_ICONS[f] ?? "📍"} {f}</span>
                ))}
              </div>
            )}

            {p.specializations?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {p.specializations.slice(0, 3).map((s: string) => (
                  <Badge key={s} variant="secondary" className="text-[10px] py-0">{s}</Badge>
                ))}
                {p.specializations.length > 3 && <Badge variant="secondary" className="text-[10px] py-0">+{p.specializations.length - 3} more</Badge>}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Link href={`/marketplace/${p.id}`}>
                <Button variant="outline" size="sm" className="h-7 text-xs">View profile</Button>
              </Link>
              <Button
                size="sm"
                className={`h-7 text-xs ${p.isSelected ? "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100" : "bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"}`}
                disabled={busy}
                onClick={toggle}
              >
                {p.isSelected ? <><HeartOff className="h-3 w-3 mr-1" /> Disconnect</> : <><Heart className="h-3 w-3 mr-1" /> Connect</>}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function MarketplaceBrowse() {
  const [providers, setProviders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    type: "", language: "", specialization: "", format: "", acceptsWellnessRx: false, tier: "",
  });
  const [showFilters, setShowFilters] = useState(false);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (filters.type) params.set("type", filters.type);
    if (filters.language) params.set("language", filters.language);
    if (filters.specialization) params.set("specialization", filters.specialization);
    if (filters.format) params.set("format", filters.format);
    if (filters.acceptsWellnessRx) params.set("acceptsWellnessRx", "true");
    if (filters.tier) params.set("tier", filters.tier);
    api(`/marketplace/providers?${params}`)
      .then(setProviders)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search, filters]);

  const handleConnect = (id: string, connected: boolean) => {
    setProviders((ps) => ps.map((p) => p.id === id ? { ...p, isSelected: connected } : p));
  };

  const activeFilterCount = [filters.type, filters.language, filters.specialization, filters.format, filters.acceptsWellnessRx, filters.tier].filter(Boolean).length;
  const setFilter = (key: string, val: any) => setFilters((f) => ({ ...f, [key]: val }));
  const clearFilters = () => setFilters({ type: "", language: "", specialization: "", format: "", acceptsWellnessRx: false, tier: "" });

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Provider Marketplace</h1>
        <p className="text-muted-foreground mt-1">Find a verified wellness or mental health provider who truly sees you.</p>
      </div>

      {/* Search + filter bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by name, specialty, or keyword…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          onClick={() => setShowFilters((v) => !v)}
          className={activeFilterCount > 0 ? "border-[hsl(var(--green))] text-[hsl(var(--green))]" : ""}
        >
          <Filter className="h-4 w-4 mr-1.5" />
          Filters {activeFilterCount > 0 && <Badge className="ml-1 bg-[hsl(var(--green))] text-white h-5 w-5 p-0 flex items-center justify-center text-[10px]">{activeFilterCount}</Badge>}
        </Button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <Card className="border-[hsl(var(--green))]/20">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Filter results</span>
              {activeFilterCount > 0 && (
                <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                  <X className="h-3 w-3" /> Clear all
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Provider type</label>
                <select className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-0 text-xs shadow-sm" value={filters.type} onChange={(e) => setFilter("type", e.target.value)}>
                  <option value="">All types</option>
                  {ALL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Language</label>
                <select className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-0 text-xs shadow-sm" value={filters.language} onChange={(e) => setFilter("language", e.target.value)}>
                  <option value="">Any language</option>
                  {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Specialization</label>
                <select className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-0 text-xs shadow-sm" value={filters.specialization} onChange={(e) => setFilter("specialization", e.target.value)}>
                  <option value="">All specializations</option>
                  {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Session format</label>
                <select className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-0 text-xs shadow-sm" value={filters.format} onChange={(e) => setFilter("format", e.target.value)}>
                  <option value="">Any format</option>
                  {FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Verification tier</label>
              <select className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-0 text-xs shadow-sm" value={filters.tier} onChange={(e) => setFilter("tier", e.target.value)}>
                <option value="">All tiers</option>
                <option value="fully_verified">🟢 Fully Verified</option>
                <option value="credential_verified">🔵 Credential Verified</option>
                <option value="self_reported">🟡 Self-Reported</option>
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer w-fit col-span-full sm:col-span-1">
              <input type="checkbox" checked={filters.acceptsWellnessRx} onChange={(e) => setFilter("acceptsWellnessRx", e.target.checked)} className="rounded" />
              <span className="text-sm">Accepts Wellness Rx referrals from Kel Health</span>
            </label>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      <div>
        {loading ? (
          <div className="py-12 text-center text-muted-foreground">Searching providers…</div>
        ) : providers.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="font-medium text-navy">No providers found</p>
            <p className="text-sm text-muted-foreground">Try adjusting your search or filters. More providers join every week.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{providers.length} verified provider{providers.length !== 1 ? "s" : ""}</p>
            <div className="grid gap-4 lg:grid-cols-2">
              {providers.map((p) => (
                <ProviderCard key={p.id} p={p} onConnect={handleConnect} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
