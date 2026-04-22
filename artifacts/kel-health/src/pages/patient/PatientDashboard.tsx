import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WellnessRadar } from "@/components/WellnessRadar";
import { DailyContentCard } from "@/components/DailyContentCard";
import { fmtDate, fmtRelative, DOMAINS } from "@/lib/domain";
import { Calendar, MessageSquare, FileText, Heart, BookOpen } from "lucide-react";

export default function PatientDashboard() {
  const [d, setD] = useState<any | null>(null);
  useEffect(() => { api("/dashboard/patient").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;
  const latest = d.latestCheckin;
  const previous = d.checkins?.[1];

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Hi, {d.patient.name?.split(" ")[0]}.</h1>
        <p className="text-muted-foreground mt-1">Your whole-person care, in one place.</p>
      </div>

      <DailyContentCard />

      {d.upcomingAppointment && (
        <Card className="border-teal/30 bg-teal/5">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-teal flex items-center justify-center text-white">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="text-xs uppercase tracking-wider text-teal font-semibold">Upcoming visit</div>
              <div className="text-lg font-semibold text-navy">{fmtDate(d.upcomingAppointment.scheduledFor)}</div>
              <div className="text-sm text-muted-foreground">
                with {d.provider?.name ?? "your provider"} ·{" "}
                {new Date(d.upcomingAppointment.scheduledFor).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-end justify-between">
              <CardTitle>Your Wellness Map</CardTitle>
              <Link href="/wellness-map" className="text-sm text-teal hover:underline">View detail →</Link>
            </div>
            <p className="text-sm text-muted-foreground">
              {latest ? `Last updated ${fmtRelative(latest.visitDate)} with ${d.provider?.name ?? "your provider"}.` : "No check-ins yet."}
            </p>
          </CardHeader>
          <CardContent>
            {latest ? (
              <WellnessRadar
                current={{ mind: latest.mindScore, body: latest.bodyScore, nutrition: latest.nutritionScore, spirit: latest.spiritScore, community: latest.communityScore }}
                previous={previous && { mind: previous.mindScore, body: previous.bodyScore, nutrition: previous.nutritionScore, spirit: previous.spiritScore, community: previous.communityScore }}
              />
            ) : (
              <p className="text-sm text-muted-foreground py-12 text-center">Check back after your first visit.</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-teal/10 text-[hsl(var(--teal))] flex items-center justify-center"><FileText className="h-5 w-5" /></div>
                <div className="flex-1">
                  <div className="font-semibold text-navy">{d.activeRx.length} active Rx</div>
                  <Link href="/rx" className="text-xs text-teal hover:underline">View prescriptions →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-spirit/15 text-spirit flex items-center justify-center"><Heart className="h-5 w-5" /></div>
                <div className="flex-1">
                  <div className="font-semibold text-navy">Care Plan</div>
                  <Link href="/care-plan" className="text-xs text-teal hover:underline">Review your plan →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center"><BookOpen className="h-5 w-5" /></div>
                <div className="flex-1">
                  <div className="font-semibold text-navy">My Journal</div>
                  <Link href="/journal" className="text-xs text-teal hover:underline">Write a new entry →</Link>
                </div>
              </div>
            </CardContent>
          </Card>
          <Link href="/book"><Button className="w-full bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90 text-white"><Calendar className="h-4 w-4 mr-1.5" /> Book a visit</Button></Link>
          <Link href="/messages"><Button variant="outline" className="w-full"><MessageSquare className="h-4 w-4 mr-1.5" /> Message your provider</Button></Link>
        </div>
      </div>

      {d.activeRx.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Active Wellness Rx</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {d.activeRx.map((r: any) => (
              <div key={r.id} className="flex items-start justify-between border-b pb-3 last:border-0 last:pb-0">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge>{r.domain}</Badge>
                    <span className="font-semibold text-navy">{r.serviceType}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{r.rationale}</p>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{fmtDate(r.issuedDate)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
