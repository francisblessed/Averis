import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { VerificationBadge } from "@/components/VerificationBadge";
import { MapPin, MessageSquare, Star, HeartOff, Clock, CheckCircle2, Users } from "lucide-react";

const AVAILABILITY_CONFIG: Record<string, { label: string; dot: string; color: string }> = {
  accepting:     { label: "Accepting new clients", dot: "bg-green-500",  color: "text-green-700" },
  waitlist:      { label: "Waitlist",               dot: "bg-amber-400",  color: "text-amber-700" },
  not_accepting: { label: "Not accepting",          dot: "bg-gray-400",   color: "text-gray-500"  },
};

function StarDisplay({ rating, size = "sm" }: { rating: number | null; size?: "sm" | "md" }) {
  if (!rating) return null;
  const s = size === "md" ? "h-4 w-4" : "h-3 w-3";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${s} ${i <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-gray-200"}`} />
      ))}
      <span className={`${size === "md" ? "text-xs" : "text-[10px]"} text-muted-foreground ml-1`}>{rating.toFixed(1)}</span>
    </div>
  );
}

export default function MyCareTeam() {
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api("/marketplace/my-care-team")
      .then(setConnections)
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const disconnect = async (providerId: string) => {
    try {
      await api(`/marketplace/select/${providerId}`, { method: "DELETE" });
      toast.success("Removed from your care team.");
      setConnections((c) => c.filter((p) => p.id !== providerId));
    } catch (e: any) {
      toast.error(e.message || "Could not remove.");
    }
  };

  const accepted = connections.filter((c) => c.status === "accepted");
  const pending  = connections.filter((c) => c.status === "pending");

  if (loading) return <div className="p-8 text-muted-foreground">Loading your care team…</div>;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">My Care Team</h1>
        <p className="text-muted-foreground mt-1">
          All wellness providers you've connected with outside of Kel Health.
        </p>
      </div>

      {connections.length === 0 && (
        <div className="py-16 text-center space-y-3">
          <Users className="h-12 w-12 text-muted-foreground/30 mx-auto" />
          <p className="font-semibold text-navy">Your care team is empty</p>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Browse the Provider Marketplace to find and connect with culturally-affirming wellness providers.
          </p>
          <Link href="/marketplace">
            <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white mt-2">Browse providers</Button>
          </Link>
        </div>
      )}

      {pending.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="h-4 w-4" /> Pending requests ({pending.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {pending.map((c) => (
              <Card key={c.id} className="border-amber-200 bg-amber-50/40">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold shrink-0">
                      {c.displayName?.[0] ?? "?"}
                    </div>
                    <div>
                      <p className="font-semibold text-navy text-sm">{c.displayName}</p>
                      <p className="text-xs text-muted-foreground">{c.providerType}</p>
                      <Badge className="mt-1 bg-amber-100 text-amber-700 text-[10px]">
                        <Clock className="h-2.5 w-2.5 mr-0.5" /> Awaiting provider response
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {accepted.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[hsl(var(--green))]" /> Connected providers ({accepted.length})
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {accepted.map((c) => {
              const avail = AVAILABILITY_CONFIG[c.availabilityStatus ?? "accepting"];
              return (
                <Card key={c.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex gap-4">
                      {c.headshot ? (
                        <img src={c.headshot} alt={c.displayName} className="h-14 w-14 rounded-full object-cover shrink-0 border-2 border-[hsl(var(--green))]/20" />
                      ) : (
                        <div className="h-14 w-14 rounded-full bg-[hsl(var(--green))]/10 text-[hsl(var(--green))] flex items-center justify-center text-xl font-bold shrink-0">
                          {c.displayName?.[0] ?? "?"}
                        </div>
                      )}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div>
                          <p className="font-semibold text-navy">{c.displayName}</p>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="text-xs text-[hsl(var(--green))] font-medium">{c.providerType}</span>
                            <VerificationBadge tier={c.verificationTier ?? "pending"} size="sm" showLabel={false} />
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full shrink-0 ${avail.dot}`} />
                          <span className={`text-xs font-medium ${avail.color}`}>{avail.label}</span>
                        </div>

                        {c.avgRating && <StarDisplay rating={c.avgRating} />}

                        {c.practiceLocation && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3 shrink-0" />
                            {c.practiceLocation}
                          </div>
                        )}

                        {c.specializations?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {c.specializations.slice(0, 3).map((s: string) => (
                              <Badge key={s} variant="secondary" className="text-[10px] py-0">{s}</Badge>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2 pt-1">
                          <Link href={`/marketplace/${c.id}`}>
                            <Button variant="outline" size="sm" className="h-7 text-xs">View profile</Button>
                          </Link>
                          <Link href="/messages">
                            <Button size="sm" className="h-7 text-xs bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                              <MessageSquare className="h-3 w-3 mr-1" /> Message
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => disconnect(c.id)}
                          >
                            <HeartOff className="h-3 w-3 mr-1" /> Remove
                          </Button>
                        </div>

                        <p className="text-[10px] text-muted-foreground">
                          Connected {new Date(c.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
