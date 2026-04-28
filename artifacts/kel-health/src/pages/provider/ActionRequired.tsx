import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtRelative, flagLabel } from "@/lib/domain";
import { AlertCircle, ArrowRight, ClipboardList } from "lucide-react";

export default function ActionRequired() {
  const [d, setD] = useState<any | null>(null);
  useEffect(() => { api("/dashboard/provider").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;

  const { actionRequired } = d;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <AlertCircle className="h-7 w-7 text-destructive" />
        <div>
          <h1 className="text-3xl font-bold text-navy">Action Required</h1>
          <p className="text-muted-foreground mt-0.5">{actionRequired.length} patient{actionRequired.length !== 1 ? "s" : ""} need your attention.</p>
        </div>
      </div>

      {actionRequired.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            All caught up — no outstanding actions.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3">
        {actionRequired.map((p: any) => (
          <Card key={p.id} className="border-l-4 border-l-destructive/50">
            <CardContent className="p-4 flex flex-wrap items-center gap-4">
              <div className="h-11 w-11 rounded-full bg-destructive/10 text-destructive flex items-center justify-center font-semibold shrink-0">
                {p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-navy">{p.name}</div>
                <div className="text-xs text-muted-foreground">
                  Last check-in: {p.latestCheckin ? fmtRelative(p.latestCheckin.visitDate) : "never"}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {p.flags.map((f: string) => (
                    <Badge key={f} variant="secondary" className="bg-destructive/10 text-destructive text-xs">
                      {flagLabel(f)}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <Link href={`/patients/${p.id}`}>
                  <Button size="sm" variant="outline">
                    View <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </Link>
                <Link href={`/session/${p.id}`}>
                  <Button size="sm" className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white">
                    <ClipboardList className="h-3.5 w-3.5 mr-1.5" /> Session
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
