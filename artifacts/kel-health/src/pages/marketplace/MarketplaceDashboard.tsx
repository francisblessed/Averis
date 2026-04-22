import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtRelative } from "@/lib/domain";
import {
  ShieldCheck, Clock, XCircle, Edit, Users, Eye, AlertCircle, ArrowRight, CheckCircle2,
} from "lucide-react";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string; Icon: any }> = {
    draft:        { label: "Draft",         className: "bg-gray-100 text-gray-600",    Icon: Edit        },
    pending:      { label: "Under Review",  className: "bg-amber-100 text-amber-700",  Icon: Clock       },
    under_review: { label: "Under Review",  className: "bg-amber-100 text-amber-700",  Icon: Clock       },
    verified:     { label: "Verified",      className: "bg-teal/10 text-[hsl(var(--teal))]", Icon: ShieldCheck },
    rejected:     { label: "Not Approved",  className: "bg-red-100 text-red-600",      Icon: XCircle     },
  };
  const { label, className, Icon } = map[status] ?? map.draft;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${className}`}>
      <Icon className="h-3.5 w-3.5" /> {label}
    </span>
  );
}

export default function MarketplaceDashboard() {
  const [profile, setProfile] = useState<any | null>(null);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api("/marketplace/me"),
      api("/marketplace/my-patients"),
    ]).then(([p, pts]: any[]) => {
      setProfile(p);
      setPatients(pts);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-muted-foreground">Loading…</div>;
  if (!profile) return <div className="p-8 text-muted-foreground">Profile not found. Try refreshing.</div>;

  const isVerified = profile.status === "verified";
  const isPending = profile.status === "pending" || profile.status === "under_review";
  const isDraft = profile.status === "draft";
  const isRejected = profile.status === "rejected";

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-navy">
            {profile.displayName || "Your Provider Profile"}
          </h1>
          <p className="text-muted-foreground mt-1 flex items-center gap-2">
            {profile.providerType || "Marketplace Provider"}
            <StatusBadge status={profile.status} />
          </p>
        </div>
        <Link href="/onboarding">
          <Button variant="outline">
            <Edit className="h-4 w-4 mr-1.5" />
            {isDraft ? "Complete Application" : "Edit Profile"}
          </Button>
        </Link>
      </div>

      {/* Status alerts */}
      {isDraft && (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="p-5 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-amber-900">Your profile is incomplete</p>
              <p className="text-sm text-amber-700 mt-1">Complete all 5 steps of your application and submit for verification to appear in the marketplace.</p>
              <Link href="/onboarding">
                <Button size="sm" className="mt-3 bg-amber-600 hover:bg-amber-700 text-white">
                  Continue application <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {isPending && (
        <Card className="border-[hsl(var(--teal))]/30 bg-[hsl(var(--teal))]/5">
          <CardContent className="p-5 flex items-start gap-3">
            <Clock className="h-5 w-5 text-[hsl(var(--teal))] mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-navy">Application under review</p>
              <p className="text-sm text-muted-foreground mt-1">
                Submitted {profile.submittedAt ? fmtRelative(profile.submittedAt) : "recently"}. We'll notify you by email within 3–5 business days.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {isRejected && (
        <Card className="border-red-300 bg-red-50">
          <CardContent className="p-5 flex items-start gap-3">
            <XCircle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-red-900">Application not approved</p>
              {profile.verificationNotes && (
                <p className="text-sm text-red-700 mt-1">{profile.verificationNotes}</p>
              )}
              <Link href="/onboarding">
                <Button size="sm" className="mt-3 bg-red-600 hover:bg-red-700 text-white">
                  Update and resubmit <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {isVerified && (
        <div className="grid sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Connected patients</div>
                <div className="text-3xl font-bold text-navy mt-1">{patients.length}</div>
              </div>
              <div className="h-10 w-10 rounded-lg bg-teal/10 text-[hsl(var(--teal))] flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Profile status</div>
                <div className="mt-1"><StatusBadge status={profile.status} /></div>
              </div>
              <div className="h-10 w-10 rounded-lg bg-teal/10 text-[hsl(var(--teal))] flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Wellness Rx</div>
                <div className="mt-2">{profile.acceptsWellnessRx
                  ? <span className="flex items-center gap-1 text-sm text-[hsl(var(--teal))] font-medium"><CheckCircle2 className="h-4 w-4" /> Accepting</span>
                  : <span className="text-sm text-muted-foreground">Not enrolled</span>}
                </div>
              </div>
              <div className="h-10 w-10 rounded-lg bg-navy/10 text-navy flex items-center justify-center">
                <Eye className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Profile preview card */}
      {(isVerified || isDraft) && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Your Public Profile</CardTitle>
              {isVerified && (
                <Link href={`/marketplace/${profile.id}`}>
                  <Button variant="outline" size="sm"><Eye className="h-3.5 w-3.5 mr-1.5" /> Preview</Button>
                </Link>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-4">
              {profile.headshot ? (
                <img src={profile.headshot} alt={profile.displayName} className="h-14 w-14 rounded-full object-cover shrink-0 border-2 border-[hsl(var(--teal))]/20" onError={(e) => { e.currentTarget.style.display = "none"; }} />
              ) : (
                <div className="h-14 w-14 rounded-full bg-[hsl(var(--teal))]/10 text-[hsl(var(--teal))] flex items-center justify-center text-xl font-bold shrink-0">
                  {profile.displayName?.[0] ?? "?"}
                </div>
              )}
              <div>
                <p className="font-semibold text-navy">{profile.displayName}</p>
                <p className="text-sm text-[hsl(var(--teal))]">{profile.providerType}</p>
                {profile.practiceLocation && <p className="text-xs text-muted-foreground">{profile.practiceLocation}</p>}
              </div>
            </div>
            {profile.bio && <p className="text-sm text-muted-foreground line-clamp-3">{profile.bio}</p>}
            {profile.specializations?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {profile.specializations.slice(0, 5).map((s: string) => (
                  <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Connected patients */}
      {isVerified && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[hsl(var(--teal))]" />
              Connected Patients
            </CardTitle>
          </CardHeader>
          <CardContent>
            {patients.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No patients have connected with you yet. Once your profile is live, patients can discover and connect with you through the marketplace.</p>
            ) : (
              <div className="space-y-3">
                {patients.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                    <div>
                      <div className="font-medium text-navy">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.email}</div>
                    </div>
                    <div className="text-xs text-muted-foreground">Connected {fmtRelative(p.createdAt)}</div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
