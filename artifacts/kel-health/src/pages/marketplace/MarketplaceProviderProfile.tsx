import { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import {
  MapPin, Globe, Heart, HeartOff, ArrowLeft, Clock, Loader2, ExternalLink,
} from "lucide-react";
import { VerificationBadge, VerificationTierLegend } from "@/components/VerificationBadge";

const SESSION_FORMAT_ICONS: Record<string, string> = {
  "In-person": "🏢", "Telehealth": "💻", "Hybrid (both)": "🔄",
  "Home visits": "🏠", "Group sessions": "👥",
};

export default function MarketplaceProviderProfile() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [provider, setProvider] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    if (id) {
      api(`/marketplace/providers/${id}`)
        .then(setProvider)
        .catch(() => setProvider(null))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const toggle = async () => {
    if (!provider) return;
    setToggling(true);
    try {
      if (provider.isSelected) {
        await api(`/marketplace/select/${provider.id}`, { method: "DELETE" });
        toast.success("Disconnected from provider.");
        setProvider((p: any) => ({ ...p, isSelected: false }));
      } else {
        await api(`/marketplace/select/${provider.id}`, { method: "POST" });
        toast.success("Connected! This provider can now see your profile.", { style: { background: "#00B4A0", color: "#fff" } });
        setProvider((p: any) => ({ ...p, isSelected: true }));
      }
    } catch (e: any) {
      toast.error(e.message || "Could not update connection.");
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <div className="p-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading profile…</div>;
  if (!provider) return <div className="p-8"><p className="text-muted-foreground">Provider not found.</p><Link href="/marketplace"><Button variant="outline" className="mt-4">Back to Marketplace</Button></Link></div>;

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-4xl">
      <Link href="/marketplace" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      {/* Header */}
      <div className="flex gap-5 flex-wrap">
        {provider.headshot ? (
          <img src={provider.headshot} alt={provider.displayName} className="h-24 w-24 rounded-full object-cover shrink-0 border-2 border-[hsl(var(--teal))]/30" onError={(e) => { e.currentTarget.style.display = "none"; }} />
        ) : (
          <div className="h-24 w-24 rounded-full bg-[hsl(var(--teal))]/10 text-[hsl(var(--teal))] flex items-center justify-center text-4xl font-bold shrink-0">
            {provider.displayName?.[0] ?? "?"}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h1 className="text-2xl font-bold text-navy">{provider.displayName}</h1>
              <div className="flex items-center gap-2 flex-wrap mt-0.5">
                <p className="text-[hsl(var(--teal))] font-semibold">{provider.providerType}</p>
                <VerificationBadge tier={provider.verificationTier ?? "pending"} size="md" showLabel={true} />
              </div>
            </div>
            {user?.role === "patient" && (
              <Button
                onClick={toggle}
                disabled={toggling}
                className={provider.isSelected
                  ? "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                  : "bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white"}
              >
                {toggling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : provider.isSelected ? <HeartOff className="h-4 w-4 mr-2" /> : <Heart className="h-4 w-4 mr-2" />}
                {provider.isSelected ? "Disconnect" : "Connect with Provider"}
              </Button>
            )}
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
            <Card className="border-[hsl(var(--teal))]/20 bg-[hsl(var(--teal))]/3">
              <CardHeader><CardTitle className="text-base">Cultural approach to care</CardTitle></CardHeader>
              <CardContent><p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{provider.culturalApproach}</p></CardContent>
            </Card>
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
                      <span className="h-1 w-1 rounded-full bg-[hsl(var(--teal))] shrink-0" /> {s}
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
              <CardHeader><CardTitle className="text-sm flex items-center gap-1.5"><ExternalLink className="h-3.5 w-3.5 text-[hsl(var(--teal))]" />Find me elsewhere</CardTitle></CardHeader>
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
    </div>
  );
}
