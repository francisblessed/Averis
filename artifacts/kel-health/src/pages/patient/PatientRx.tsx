import { useEffect, useState } from "react";
import { api, apiUrl, tokenStorage } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fmtDate } from "@/lib/domain";
import { Download, FileText } from "lucide-react";

export default function PatientRx() {
  const [d, setD] = useState<any | null>(null);
  useEffect(() => { api("/dashboard/patient").then(setD); }, []);
  if (!d) return <div className="p-8 text-muted-foreground">Loading…</div>;

  const downloadPdf = async (id: string) => {
    const tok = tokenStorage.get();
    const res = await fetch(apiUrl(`/wellness-rx/${id}/pdf`), { headers: { authorization: `Bearer ${tok}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wellness-rx.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Your Wellness Rx</h1>
        <p className="text-muted-foreground mt-1">Non-clinical care prescribed by your provider — just as important as medicine.</p>
      </div>
      <div className="grid gap-4">
        {d.activeRx.length === 0 && (
          <Card><CardContent className="p-8 text-center text-muted-foreground">No active prescriptions.</CardContent></Card>
        )}
        {d.activeRx.map((r: any) => (
          <Card key={r.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge>{r.domain}</Badge>
                    <Badge variant="secondary" className="bg-teal/10 text-teal">Active</Badge>
                  </div>
                  <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-[hsl(var(--green))]" /> {r.serviceType}</CardTitle>
                </div>
                <Button variant="outline" size="sm" onClick={() => downloadPdf(r.id)}>
                  <Download className="h-3.5 w-3.5 mr-1" /> PDF
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <div className="text-xs uppercase text-muted-foreground tracking-wider font-semibold">Why this matters</div>
                <p className="text-sm mt-1">{r.rationale}</p>
              </div>
              {r.instructions && (
                <div>
                  <div className="text-xs uppercase text-muted-foreground tracking-wider font-semibold">How to use it</div>
                  <p className="text-sm mt-1">{r.instructions}</p>
                </div>
              )}
              <p className="text-xs text-muted-foreground pt-2 border-t">Issued {fmtDate(r.issuedDate)} · valid {r.validDays} days</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
