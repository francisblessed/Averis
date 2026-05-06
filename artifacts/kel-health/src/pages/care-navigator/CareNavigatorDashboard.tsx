import { useState, useEffect } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Loader2, Users, AlertTriangle, Clock, CheckCircle2,
  Phone, MessageSquare, Calendar, Activity, ArrowRight,
  Clipboard, Bell, Heart, TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const GREEN = "#277458";
const NAVY = "#0A1628";

const NOTE_TYPE_LABELS: Record<string, string> = {
  contact_log: "Contact Log",
  coordination_note: "Coordination Note",
  rx_followup: "Rx Follow-up",
  appointment_log: "Appointment Log",
};

const CONTACT_METHOD_ICONS: Record<string, React.ElementType> = {
  call: Phone,
  message: MessageSquare,
  video: Activity,
  email: Clipboard,
};

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number | string; icon: React.ElementType; color: string }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}15` }}>
          <Icon className="h-5 w-5" style={{ color }} />
        </div>
        <div>
          <p className="text-2xl font-bold text-[#0A1628]">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CareNavigatorDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/care-navigator/dashboard").then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-3 text-muted-foreground p-10">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading your dashboard…
      </div>
    );
  }

  if (!data) {
    return <div className="p-8 text-muted-foreground">Could not load dashboard.</div>;
  }

  const { patients = [], todaysTasks = [], alerts = [], nav } = data;

  const appointmentTasks = todaysTasks.filter((t: any) => t.type === "appointment");
  const rxTasks = todaysTasks.filter((t: any) => t.type === "rx_followup");

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <div className="h-8 w-8 rounded-lg bg-[#277458] flex items-center justify-center">
            <Heart className="h-4 w-4 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-[#0A1628]">Care Navigator Dashboard</h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Coordinating care for {patients.length} assigned patient{patients.length !== 1 ? "s" : ""}.
          {nav?.supervising_provider_id && " Under clinical supervision."}
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Assigned Patients" value={patients.length} icon={Users} color={GREEN} />
        <StatCard label="Alerts" value={alerts.length} icon={AlertTriangle} color={alerts.length > 0 ? "#EF4444" : "#6B7280"} />
        <StatCard label="Upcoming Appointments" value={appointmentTasks.length} icon={Calendar} color="#0A1628" />
        <StatCard label="Rx Follow-ups Due" value={rxTasks.length} icon={TrendingUp} color="#7C3AED" />
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0A1628] flex items-center gap-2">
            <Bell className="h-4 w-4 text-red-500" /> Patients Needing Attention
          </h2>
          <div className="space-y-2">
            {alerts.map((a: any) => (
              <div key={a.patientId}
                className="flex items-center justify-between rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#0A1628]">{a.patientName}</p>
                    <p className="text-xs text-red-700">{a.message}</p>
                  </div>
                </div>
                <Link href={`/care-navigator/patients/${a.patientId}`}>
                  <Button size="sm" variant="outline" className="border-red-300 text-red-700 hover:bg-red-100 text-xs gap-1">
                    View <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Today's tasks */}
      {todaysTasks.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0A1628] flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#277458]" /> Today's Tasks
          </h2>
          <div className="space-y-2">
            {todaysTasks.map((t: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-xl border bg-card px-4 py-3">
                <div className="flex items-center gap-2.5">
                  {t.type === "appointment"
                    ? <Calendar className="h-4 w-4 text-[#0A1628] shrink-0" />
                    : <TrendingUp className="h-4 w-4 text-purple-600 shrink-0" />}
                  <div>
                    <p className="text-sm font-semibold text-[#0A1628]">{t.patientName}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.type === "appointment"
                        ? `Appointment · ${new Date(t.data.scheduled_for).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}`
                        : `Wellness Rx follow-up · ${t.data.service_type}`}
                    </p>
                  </div>
                </div>
                <Link href={`/care-navigator/patients/${t.patientId}`}>
                  <Button size="sm" variant="outline" className="text-xs gap-1">
                    View <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Patient list */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0A1628] flex items-center gap-2">
            <Users className="h-4 w-4 text-[#277458]" /> My Patients
          </h2>
          <Link href="/care-navigator/patients">
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground gap-1">
              See all <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </div>

        {patients.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No patients assigned yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Ask your admin or supervising provider to assign patients to you.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {patients.slice(0, 8).map((p: any) => {
              const daysSinceContact = p.last_contact
                ? Math.floor((Date.now() - new Date(p.last_contact).getTime()) / 86400000)
                : null;
              return (
                <Link key={p.id} href={`/care-navigator/patients/${p.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-3.5 flex items-center gap-3">
                      {/* Avatar */}
                      <div className="h-10 w-10 rounded-full bg-[#277458]/10 flex items-center justify-center font-semibold text-sm text-[#277458] shrink-0">
                        {p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#0A1628] text-sm">{p.name}</span>
                          {p.pronouns && <span className="text-xs text-muted-foreground">{p.pronouns}</span>}
                          {p.history_completed_at && (
                            <Badge className="bg-green-100 text-green-700 border-0 text-[10px] px-1.5 py-0.5 gap-0.5">
                              <CheckCircle2 className="h-2.5 w-2.5" /> History Complete
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {p.cultural_identity ?? "Cultural Lens not started"}
                        </p>
                      </div>
                      <div className="text-right shrink-0 hidden sm:block">
                        <p className="text-xs text-muted-foreground">Last contact</p>
                        <p className={cn("text-xs font-medium", daysSinceContact !== null && daysSinceContact > 7 ? "text-red-600" : "text-[#277458]")}>
                          {daysSinceContact === null ? "Never" : daysSinceContact === 0 ? "Today" : `${daysSinceContact}d ago`}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
