import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { Eye, ShieldCheck, Clock, XCircle } from "lucide-react";

export default function MarketplaceAdminQueue() {
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [actioning, setActioning] = useState<string | null>(null);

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
        body: JSON.stringify({ status, verificationNotes: notes[id] }),
      });
      toast.success(
        status === "verified" ? "Provider verified and listed in marketplace." :
        status === "rejected" ? "Application rejected." : "Marked for further review.",
        { style: { background: "#00B4A0", color: "#fff" } },
      );
      load();
    } catch (e: any) {
      toast.error(e.message || "Action failed.");
    } finally {
      setActioning(null);
    }
  };

  if (loading) return <div className="p-8 text-muted-foreground">Loading queue…</div>;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Marketplace Verification Queue</h1>
        <p className="text-muted-foreground mt-1">{queue.length} pending application{queue.length !== 1 ? "s" : ""}</p>
      </div>

      {queue.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <ShieldCheck className="h-12 w-12 text-[hsl(var(--teal))] mx-auto opacity-40" />
          <p className="font-medium text-navy">All caught up</p>
          <p className="text-sm text-muted-foreground">No pending applications to review.</p>
        </div>
      ) : (
        queue.map((p) => (
          <div key={p.id} className="border rounded-xl p-6 bg-white space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-navy text-lg">{p.displayName || p.legalName || "Unnamed"}</h2>
                  <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-700">
                    <Clock className="h-3 w-3 mr-1" /> Pending
                  </Badge>
                </div>
                <p className="text-sm text-[hsl(var(--teal))] font-medium">{p.providerType}</p>
                <p className="text-sm text-muted-foreground">{p.email}</p>
              </div>
              <div className="text-xs text-muted-foreground">
                Submitted {p.submittedAt ? new Date(p.submittedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—"}
              </div>
            </div>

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
              {p.practiceLocation && (
                <div>
                  <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Location</p>
                  <p>{p.practiceLocation}</p>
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
            </div>

            {p.communitiesServed?.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">Communities served</p>
                <div className="flex flex-wrap gap-1">
                  {p.communitiesServed.map((c: string) => <Badge key={c} variant="outline" className="text-xs">{c}</Badge>)}
                </div>
              </div>
            )}

            {p.bio && (
              <div className="border-t pt-3">
                <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">Bio (excerpt)</p>
                <p className="text-sm text-muted-foreground line-clamp-4">{p.bio}</p>
              </div>
            )}

            <div className="border-t pt-3 space-y-3">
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
                  className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white"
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
        ))
      )}
    </div>
  );
}
