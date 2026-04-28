import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Loader2 } from "lucide-react";

export default function PatientBook() {
  const [, navigate] = useLocation();
  const [d, setD] = useState<any | null>(null);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("Follow-up");
  const [saving, setSaving] = useState(false);
  useEffect(() => { api("/dashboard/patient").then(setD); }, []);
  if (!d) return <div className="p-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading…</div>;

  const submit = async () => {
    if (!date) return;
    setSaving(true);
    try {
      await api(`/patients/${d.patient.id}/appointments`, {
        method: "POST",
        body: JSON.stringify({ scheduledFor: new Date(date).toISOString(), reason }),
      });
      navigate("/wellness-map");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Book a visit</h1>
        <p className="text-muted-foreground mt-1">Request time with {d.provider?.name ?? "your provider"}.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[hsl(var(--teal))]" /> Choose a time
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Date & time</Label>
            <Input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Reason</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <Button
            onClick={submit}
            disabled={!date || saving}
            className="bg-[hsl(var(--teal))] hover:bg-[hsl(var(--teal))]/90"
          >
            {saving
              ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Requesting…</>
              : "Request appointment"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
