import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { api, apiUrl, tokenStorage } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, FileText, Loader2, Download } from "lucide-react";
import { DOMAIN_SERVICES } from "@/lib/domain";
import { toast } from "@/components/ui/sonner";

function useSearch() {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

export default function IssueRx() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const search = useSearch();
  const prefilledDomain = search.get("domain") ?? "Body";

  const [pdata, setPdata] = useState<any | null>(null);
  const [domain, setDomain] = useState(
    Object.keys(DOMAIN_SERVICES).includes(prefilledDomain) ? prefilledDomain : "Body"
  );
  const [serviceType, setServiceType] = useState("");
  const [rationale, setRationale] = useState("");
  const [instructions, setInstructions] = useState("");
  const [validDays, setValidDays] = useState(30);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api(`/patients/${id}`).then(setPdata); }, [id]);

  const submit = async () => {
    setSaving(true);
    try {
      const rx: any = await api("/wellness-rx", {
        method: "POST",
        body: JSON.stringify({ patientId: id, domain, serviceType, rationale, instructions, validDays }),
      });
      const tok = tokenStorage.get();
      const res = await fetch(apiUrl(`/wellness-rx/${rx.id}/pdf`), { headers: { authorization: `Bearer ${tok}` } });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `wellness-rx-${rx.id.slice(0, 8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Wellness Rx issued.", { style: { background: "#277458", color: "#fff" } });
      navigate(`/patients/${id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to issue Rx.", { style: { background: "#E8593C", color: "#fff" } });
    } finally {
      setSaving(false);
    }
  };

  if (!pdata) return <div className="p-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading…</div>;

  return (
    <div className="p-6 lg:p-8 max-w-2xl space-y-6">
      <Link href={`/patients/${id}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to {pdata.patient.name}
      </Link>
      <div>
        <h1 className="text-3xl font-bold text-navy">Issue Wellness Rx</h1>
        <p className="text-muted-foreground mt-1">For {pdata.patient.name}.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[hsl(var(--green))]" /> Prescription details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="rx-domain">Domain</Label>
            <Select value={domain} onValueChange={(v) => { setDomain(v); setServiceType(""); }}>
              <SelectTrigger id="rx-domain" aria-label="Select domain"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.keys(DOMAIN_SERVICES).map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="rx-service">Recommended service</Label>
            <Select value={serviceType} onValueChange={setServiceType}>
              <SelectTrigger id="rx-service" aria-label="Select recommended service"><SelectValue placeholder="Select service" /></SelectTrigger>
              <SelectContent>
                {DOMAIN_SERVICES[domain].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="rx-rationale">Clinical rationale</Label>
            <Textarea id="rx-rationale" rows={4} value={rationale} onChange={(e) => setRationale(e.target.value)} placeholder="Why this service, in this domain, for this patient." aria-required="true" />
          </div>
          <div>
            <Label htmlFor="rx-instructions">Instructions for patient</Label>
            <Textarea id="rx-instructions" rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Frequency, duration, what to expect." />
          </div>
          <div>
            <Label htmlFor="rx-days">Valid for (days)</Label>
            <Input id="rx-days" type="number" min={7} max={180} value={validDays} onChange={(e) => setValidDays(Number(e.target.value))} className="max-w-[140px]" />
          </div>
          <Button
            onClick={submit}
            disabled={saving || !serviceType || !rationale}
            className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 flex items-center gap-2"
          >
            {saving ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Issuing…</>
            ) : (
              <><Download className="h-4 w-4" /> Issue &amp; Download Rx</>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
