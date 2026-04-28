import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { fmtRelative } from "@/lib/domain";
import { Search, ClipboardList, ArrowRight } from "lucide-react";

export default function NewSession() {
  const [patients, setPatients] = useState<any[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => { api("/patients").then(setPatients); }, []);
  const filtered = useMemo(
    () => patients.filter((p) => p.name?.toLowerCase().includes(q.toLowerCase())),
    [patients, q],
  );

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">New Session</h1>
        <p className="text-muted-foreground mt-1">Choose a patient to start a 5-step holistic visit.</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search patients…"
          className="pl-9"
        />
      </div>

      <div className="grid gap-3">
        {filtered.map((p) => {
          const last = p.latestCheckin?.visitDate;
          return (
            <Card key={p.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-11 w-11 rounded-full bg-teal/15 text-[hsl(var(--green))] flex items-center justify-center font-semibold">
                  {p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-navy">{p.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Last visit: {last ? fmtRelative(last) : "Never"}
                  </div>
                </div>
                <Link href={`/session/${p.id}`}>
                  <Button size="sm" className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    <ClipboardList className="h-4 w-4 mr-1.5" /> Start
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No patients found.</p>
        )}
      </div>
    </div>
  );
}
