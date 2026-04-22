import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, FileText, Loader2 } from "lucide-react";
import { DOMAIN_SERVICES } from "@/lib/domain";

export default function IssueRx() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [pdata, setPdata] = useState<any | null>(null);
  const [domain, setDomain] = useState("Body");
  const [serviceType, setServiceType] = useState("");
  const [rationale, setRationale] = useState("");
  const [instructions, setInstructions] = useState("");
  const [validDays, setValidDays] = useState(30);
  const [saving, setSaving] = useState(false);
  useEffect(() => { api(`/patients/${id}`).then(setPdata); }, [id]);

  const submit = async () => {
    setSaving(true);
    try {
      await api("/wellness-rx", {
        method: "POST",
        body: JSON.stringify({ patientId: id, domain, serviceType, rationale, instructions, validDays }),
      });
      navigate(`/patients/${id}`);
    } catch (err: any) {
      alert(err.message);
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
            <FileText className="h-5 w-5 text-[hsl(var(--teal))]" /> Prescription details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Domain</Label>
            <Select value={domain} onValueChange={(v) => { setDomain(v); setServiceType(""); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.keys(DOMAIN_SERVICES).map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Recommended service</Label>
            <Select value={serviceType} onValueChange={setServiceType}>
              <SelectTrigger><SelectValue placeholder="Select service" /></SelectTrigger>
              <SelectContent>
                {DOMAIN_SERVICES[domain].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Clinical rationale</Label>
            <Textarea rows={4} value={rationale} onChange={(e) => setRationale(e.target.value)} placeholder="Why this service, in this domain, for this patient." />
          </div>
          <div>
            <Label>Instructions for patient</Label>
            <Textarea rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Frequency, duration, what to expect." />
          </div>
          <div>
            <Label>Valid for (days)</Label>
            <Input type="number" min={7} max={180} value={validDays} onChange={(e) => setValidDays(Number(e.target.value))} className="max-w-[140px]" />
          </div>
          <Button
            onClick={submit}
            disabled={saving || !serviceType || !rationale}
            className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90"
          >
            {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Issuing…</> : "Issue Wellness Rx"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
