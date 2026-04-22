import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { fmtDate, fmtRelative } from "@/lib/domain";
import { Search, ArrowRight } from "lucide-react";

export default function ProviderPatients() {
  const [patients, setPatients] = useState<any[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => { api("/patients").then(setPatients); }, []);
  const filtered = useMemo(
    () => patients.filter((p) => p.name?.toLowerCase().includes(q.toLowerCase()) || p.culturalIdentity?.toLowerCase().includes(q.toLowerCase())),
    [patients, q],
  );
  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-navy">Patients</h1>
          <p className="text-muted-foreground mt-1">{patients.length} patients on your panel.</p>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patients…" className="pl-9" />
        </div>
      </div>
      <div className="grid gap-3">
        {filtered.map((p) => {
          const last = p.latestCheckin?.visitDate;
          const overdue = !last || (Date.now() - new Date(last).getTime()) / 86400000 > 28;
          return (
            <Link key={p.id} href={`/patients/${p.id}`}>
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-full bg-teal/15 text-teal flex items-center justify-center font-semibold">
                    {p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-navy">{p.name}</span>
                      {p.pronouns && <span className="text-xs text-muted-foreground">{p.pronouns}</span>}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {p.culturalIdentity ?? "Cultural Lens not started"} · {p.languages?.join(", ") || "—"}
                    </div>
                  </div>
                  <div className="hidden sm:block text-right">
                    <div className="text-xs text-muted-foreground">Last check-in</div>
                    <div className={`text-sm font-medium ${overdue ? "text-coral" : "text-navy"}`}>
                      {last ? fmtRelative(last) : "Never"}
                    </div>
                  </div>
                  <div className="hidden md:flex flex-col items-end gap-1">
                    {p.activeRxCount > 0 && <Badge variant="secondary" className="bg-spirit/10 text-spirit">{p.activeRxCount} Rx</Badge>}
                    {overdue && <Badge variant="secondary" className="bg-coral/10 text-coral">Review due</Badge>}
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
        {filtered.length === 0 && <p className="text-muted-foreground text-sm text-center py-8">No patients match.</p>}
      </div>
    </div>
  );
}
