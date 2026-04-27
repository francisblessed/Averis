import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/sonner";
import {
  ShieldAlert, AlertTriangle, Eye, Ban, CheckCircle, Flag, Activity,
  Clock, Search, Loader2, User, FileText, Download,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface AuditEvent {
  id: string;
  providerId: string;
  providerName: string;
  patientName: string;
  action: string;
  timestamp: string;
  details?: string;
}

interface Report {
  id: string;
  reportedProvider: string;
  reportedBy: string;
  reason: string;
  status: "open" | "investigating" | "resolved" | "dismissed";
  createdAt: string;
}

// ─── Seeded demo data ─────────────────────────────────────────────────────────
const DEMO_AUDIT: AuditEvent[] = [
  { id: "a1", providerId: "p1", providerName: "Dr. Amara Okonkwo", patientName: "Maya Johnson", action: "Viewed patient profile", timestamp: "2025-04-27T10:23:00Z" },
  { id: "a2", providerId: "p2", providerName: "Marcus Williams, LCSW", patientName: "Maya Johnson", action: "Viewed care plan summary", timestamp: "2025-04-27T09:15:00Z" },
  { id: "a3", providerId: "p1", providerName: "Dr. Amara Okonkwo", patientName: "David Chen", action: "Updated referral status", timestamp: "2025-04-26T16:45:00Z" },
  { id: "a4", providerId: "p3", providerName: "Sofia Reyes, RDN", patientName: "Maya Johnson", action: "Viewed wellness activities", timestamp: "2025-04-26T14:30:00Z" },
  { id: "a5", providerId: "p2", providerName: "Marcus Williams, LCSW", patientName: "Sarah Kim", action: "Requested extended access", timestamp: "2025-04-25T11:20:00Z", details: "Provider requested access to clinical notes — awaiting patient consent" },
  { id: "a6", providerId: "p4", providerName: "Priya Sharma, MD", patientName: "James Wilson", action: "Exported patient data", timestamp: "2025-04-25T09:05:00Z", details: "PDF export of goals summary" },
  { id: "a7", providerId: "p3", providerName: "Sofia Reyes, RDN", patientName: "David Chen", action: "Viewed patient profile", timestamp: "2025-04-24T15:50:00Z" },
  { id: "a8", providerId: "p1", providerName: "Dr. Amara Okonkwo", patientName: "Rosa Martinez", action: "Viewed holistic score trends", timestamp: "2025-04-24T13:10:00Z" },
];

const DEMO_REPORTS: Report[] = [
  { id: "r1", reportedProvider: "Marcus Williams, LCSW", reportedBy: "Patient (anonymous)", reason: "Provider accessed data outside approved scope", status: "investigating", createdAt: "2025-04-26T00:00:00Z" },
  { id: "r2", reportedProvider: "Carlos Mendez Fitness", reportedBy: "Maya Johnson", reason: "Provider contacted me outside platform", status: "open", createdAt: "2025-04-25T00:00:00Z" },
  { id: "r3", reportedProvider: "Dr. Janet Pierce", reportedBy: "Admin flag", reason: "Subscription lapsed but profile still showing in search", status: "resolved", createdAt: "2025-04-20T00:00:00Z" },
  { id: "r4", reportedProvider: "Harmony Life Coaching", reportedBy: "Patient (anonymous)", reason: "Inappropriate messaging through platform", status: "dismissed", createdAt: "2025-04-18T00:00:00Z" },
];

const SUSPICIOUS = [
  { provider: "Marcus Williams, LCSW", event: "Requested clinical notes access for 3 patients in 24h", severity: "high", time: "2h ago" },
  { provider: "Carlos Mendez Fitness", event: "Download event for full patient profile", severity: "medium", time: "5h ago" },
  { provider: "New Provider Account", event: "Account created + access attempt within 10 minutes of approval", severity: "high", time: "Yesterday" },
];

// ─── Status badge ─────────────────────────────────────────────────────────────
function ReportStatus({ status }: { status: Report["status"] }) {
  const map = {
    open:          { label: "Open",          cls: "bg-red-100 text-red-700 border-red-200"    },
    investigating: { label: "Investigating", cls: "bg-amber-100 text-amber-700 border-amber-200" },
    resolved:      { label: "Resolved",      cls: "bg-green-100 text-green-700 border-green-200" },
    dismissed:     { label: "Dismissed",     cls: "bg-gray-100 text-gray-500 border-gray-200"    },
  };
  const m = map[status];
  return <Badge variant="outline" className={`text-xs ${m.cls}`}>{m.label}</Badge>;
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

// ─── AUDIT LOG TAB ────────────────────────────────────────────────────────────
function AuditLogTab() {
  const [events] = useState<AuditEvent[]>(DEMO_AUDIT);
  const [search, setSearch] = useState("");

  const filtered = events.filter((e) =>
    !search || e.providerName.toLowerCase().includes(search.toLowerCase())
      || e.patientName.toLowerCase().includes(search.toLowerCase())
      || e.action.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9 h-9 text-sm" placeholder="Search by provider, patient, or action…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button variant="outline" size="sm" className="h-9 gap-1.5">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {filtered.map((e) => (
              <div key={e.id} className="flex items-start gap-4 px-5 py-3.5">
                <div className={`mt-0.5 h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${e.details ? "bg-amber-100" : "bg-blue-50"}`}>
                  {e.details ? <AlertTriangle className="h-4 w-4 text-amber-600" /> : <Eye className="h-4 w-4 text-blue-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-medium text-navy">{e.providerName}</span>
                    <span className="text-xs text-muted-foreground">→</span>
                    <span className="text-sm text-muted-foreground">{e.action}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <User className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Patient: {e.patientName}</span>
                    {e.details && <span className="text-xs text-amber-700 font-medium ml-1">⚠ {e.details}</span>}
                  </div>
                </div>
                <span className="text-xs text-muted-foreground shrink-0 flex items-center gap-1">
                  <Clock className="h-3 w-3" />{fmtTime(e.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── REPORTS TAB ─────────────────────────────────────────────────────────────
function ReportsTab() {
  const [reports, setReports] = useState<Report[]>(DEMO_REPORTS);

  const updateStatus = (id: string, status: Report["status"]) => {
    setReports((r) => r.map((x) => x.id === id ? { ...x, status } : x));
    toast.success("Report status updated.");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-3">
        {(["open", "investigating", "resolved", "dismissed"] as const).map((s) => {
          const count = reports.filter((r) => r.status === s).length;
          return (
            <Card key={s} className="text-center">
              <CardContent className="pt-4 pb-3">
                <p className="text-2xl font-bold text-navy">{count}</p>
                <p className="text-xs text-muted-foreground capitalize">{s}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="space-y-3">
        {reports.map((r) => (
          <Card key={r.id} className={r.status === "open" ? "border-red-200" : r.status === "investigating" ? "border-amber-200" : ""}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Flag className={`h-5 w-5 mt-0.5 shrink-0 ${r.status === "open" ? "text-red-500" : r.status === "investigating" ? "text-amber-500" : "text-gray-400"}`} />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-navy">{r.reportedProvider}</p>
                      <ReportStatus status={r.status} />
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{r.reason}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Reported by: {r.reportedBy} · {fmtTime(r.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1.5 shrink-0 flex-wrap justify-end">
                  {r.status === "open" && (
                    <Button size="sm" variant="outline" className="h-7 text-xs border-amber-300 text-amber-700" onClick={() => updateStatus(r.id, "investigating")}>
                      Investigate
                    </Button>
                  )}
                  {(r.status === "open" || r.status === "investigating") && (
                    <>
                      <Button size="sm" variant="outline" className="h-7 text-xs border-green-300 text-green-700" onClick={() => updateStatus(r.id, "resolved")}>
                        Resolve
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs text-muted-foreground" onClick={() => updateStatus(r.id, "dismissed")}>
                        Dismiss
                      </Button>
                    </>
                  )}
                  {r.status === "resolved" && (
                    <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Resolved
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── SUSPICIOUS ACTIVITY TAB ──────────────────────────────────────────────────
function SuspiciousActivityTab() {
  const [suspended, setSuspended] = useState<Set<string>>(new Set());

  const suspend = (name: string) => {
    setSuspended((s) => new Set([...s, name]));
    toast.success(`${name} has been suspended. Profile is now hidden.`);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex gap-3">
        <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-red-800">Automatic Anomaly Detection Active</p>
          <p className="text-xs text-red-700 mt-0.5">
            The system monitors for unusual access patterns, bulk data requests, and out-of-scope access. All events are logged and admins are alerted.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {SUSPICIOUS.map((s, i) => (
          <Card key={i} className={`border-${s.severity === "high" ? "red" : "amber"}-200`}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className={`h-5 w-5 mt-0.5 shrink-0 ${s.severity === "high" ? "text-red-500" : "text-amber-500"}`} />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-navy">{s.provider}</p>
                      <Badge variant="outline" className={`text-xs ${s.severity === "high" ? "bg-red-50 border-red-200 text-red-700" : "bg-amber-50 border-amber-200 text-amber-700"}`}>
                        {s.severity === "high" ? "High Risk" : "Medium Risk"}
                      </Badge>
                      {suspended.has(s.provider) && (
                        <Badge variant="outline" className="text-xs bg-gray-100 text-gray-600">Suspended</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{s.event}</p>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Clock className="h-3 w-3" />{s.time}</p>
                  </div>
                </div>
                {!suspended.has(s.provider) && (
                  <div className="flex gap-1.5 shrink-0">
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                      <Eye className="h-3 w-3" /> Review
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1 border-red-300 text-red-700 hover:bg-red-50" onClick={() => suspend(s.provider)}>
                      <Ban className="h-3 w-3" /> Suspend
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-600" />
            Access Control Rules
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-muted-foreground">
            {[
              "Marketplace providers can only view patients who selected them or are on their referral list",
              "Diagnosis, medications, and clinical notes are never shared with wellness providers by default",
              "All data access events are logged with provider ID, patient ID, timestamp, and action",
              "Providers who access out-of-scope data trigger an automatic alert",
              "Patient can revoke provider access at any time — effective immediately",
              "Suspended providers are hidden from search and lose all patient data access",
            ].map((rule, i) => (
              <div key={i} className="flex items-start gap-2 py-1.5 border-b last:border-0">
                <CheckCircle className="h-4 w-4 text-teal-500 shrink-0 mt-0.5" />
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── PAGE SHELL ───────────────────────────────────────────────────────────────
export default function AdminTrustSafety() {
  const [, setLoading] = useState(true);

  useEffect(() => { setLoading(false); }, []);

  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy flex items-center gap-3">
          <ShieldAlert className="h-8 w-8 text-red-500" /> Trust & Safety
        </h1>
        <p className="text-muted-foreground mt-1">
          Monitor provider data access, manage reports, and enforce access control across the platform.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="border-red-200 bg-red-50/40 text-center">
          <CardContent className="pt-5 pb-4">
            <p className="text-3xl font-bold text-red-700">2</p>
            <p className="text-xs text-muted-foreground mt-1">Open reports</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50/40 text-center">
          <CardContent className="pt-5 pb-4">
            <p className="text-3xl font-bold text-amber-700">3</p>
            <p className="text-xs text-muted-foreground mt-1">Suspicious events</p>
          </CardContent>
        </Card>
        <Card className="border-teal-200 bg-teal-50/40 text-center">
          <CardContent className="pt-5 pb-4">
            <p className="text-3xl font-bold text-teal-700">8</p>
            <p className="text-xs text-muted-foreground mt-1">Audit events (24h)</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="audit">
        <TabsList className="grid grid-cols-3 w-full max-w-lg">
          <TabsTrigger value="audit" className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" /> Audit Log
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-1.5">
            <Flag className="h-3.5 w-3.5" /> Reports
          </TabsTrigger>
          <TabsTrigger value="suspicious" className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" /> Anomalies
          </TabsTrigger>
        </TabsList>

        <TabsContent value="audit"      className="mt-4"><AuditLogTab          /></TabsContent>
        <TabsContent value="reports"    className="mt-4"><ReportsTab            /></TabsContent>
        <TabsContent value="suspicious" className="mt-4"><SuspiciousActivityTab /></TabsContent>
      </Tabs>
    </div>
  );
}
