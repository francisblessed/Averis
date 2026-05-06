import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import { ClipboardList, CheckCircle2, Clock, AlertTriangle, Loader2, Send } from "lucide-react";

const TYPE_LABELS: Record<string, { label: string; desc: string; trigger: string }> = {
  MDQ: {
    label: "MDQ — Mood Disorder Questionnaire",
    desc: "13-item bipolar screening tool (Part 1 + co-occurrence + severity).",
    trigger: "Triggered by: Bipolar disorder / Mood disorder / Manic episode diagnosis.",
  },
  PCL5: {
    label: "PCL-5 — PTSD Checklist for DSM-5",
    desc: "20-item PTSD screening, validated VA instrument (score 0–80, cutoff ≥33).",
    trigger: "Triggered by: PTSD / Trauma / Acute stress diagnosis, or trauma flashbacks in patient history.",
  },
};

function severityColor(level: string | null) {
  if (!level) return "bg-gray-100 text-gray-600";
  if (level.includes("Positive") || level.includes("Probable")) return "bg-red-100 text-red-700";
  if (level.includes("Moderate")) return "bg-amber-100 text-amber-800";
  if (level.includes("Negative") || level.includes("unlikely")) return "bg-green-100 text-green-700";
  return "bg-gray-100 text-gray-600";
}

export function QuestionnairesTab({ patientId }: { patientId: string }) {
  const [qs, setQs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSend, setShowSend] = useState(false);
  const [sending, setSending] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("");

  const load = () => {
    setLoading(true);
    api(`/patients/${patientId}/questionnaires`)
      .then(setQs)
      .catch(() => setQs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [patientId]);

  const handleSend = async () => {
    if (!selectedType) return;
    setSending(true);
    try {
      await api(`/patients/${patientId}/questionnaires`, {
        method: "POST",
        body: JSON.stringify({ questionnaireType: selectedType }),
      });
      toast.success(`${selectedType} questionnaire sent to patient.`, {
        style: { background: "#277458", color: "#fff" },
      });
      setShowSend(false);
      setSelectedType("");
      load();
    } catch (e: any) {
      toast.error(e.message || "Failed to send questionnaire.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading assessments…
      </div>
    );
  }

  const pending = qs.filter((q) => q.status === "pending");
  const completed = qs.filter((q) => q.status === "completed");

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-navy text-lg">Clinical Assessments</h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            Send validated clinical questionnaires for the patient to complete between sessions.
          </p>
        </div>
        <Button
          onClick={() => setShowSend(true)}
          className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white gap-1.5"
        >
          <Send className="h-4 w-4" /> Send Questionnaire
        </Button>
      </div>

      {/* Available instruments */}
      <div className="grid sm:grid-cols-2 gap-3">
        {Object.entries(TYPE_LABELS).map(([type, meta]) => (
          <Card key={type} className="border-dashed bg-muted/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <ClipboardList className="h-5 w-5 text-[hsl(var(--green))] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-navy">{meta.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{meta.desc}</p>
                  <p className="text-xs text-amber-700 mt-1 italic">{meta.trigger}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Pending */}
      {pending.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Awaiting Patient ({pending.length})
          </p>
          {pending.map((q) => (
            <Card key={q.id} className="border-amber-200 bg-amber-50/40">
              <CardContent className="p-4 flex items-center gap-4">
                <Clock className="h-5 w-5 text-amber-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-navy text-sm">
                    {TYPE_LABELS[q.questionnaireType]?.label ?? q.questionnaireType}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Sent {new Date(q.administeredAt).toLocaleDateString("en-US", {
                      month: "short", day: "numeric", year: "numeric",
                    })} by {q.administeredBy ?? "provider"}
                  </p>
                </div>
                <Badge className="bg-amber-100 text-amber-800 border-amber-300 shrink-0">Pending</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Completed ({completed.length})
          </p>
          {completed.map((q) => (
            <Card key={q.id} className={q.positiveScreen ? "border-red-200" : "border-green-200"}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    {q.positiveScreen
                      ? <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" />
                      : <CheckCircle2 className="h-5 w-5 text-[hsl(var(--green))] shrink-0" />}
                    <div>
                      <p className="font-semibold text-navy text-sm">
                        {TYPE_LABELS[q.questionnaireType]?.label ?? q.questionnaireType}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Completed {new Date(q.completedAt).toLocaleDateString("en-US", {
                          month: "short", day: "numeric", year: "numeric",
                        })}
                        {" · "}Sent by {q.administeredBy ?? "provider"}
                      </p>
                    </div>
                  </div>
                  <Badge className={severityColor(q.severityLevel)}>
                    Score: {q.totalScore}
                  </Badge>
                </div>

                <div className={`rounded-lg px-3 py-2 text-sm font-semibold ${severityColor(q.severityLevel)}`}>
                  {q.severityLevel}
                </div>

                {q.questionnaireType === "MDQ" && q.responses && (
                  <div className="text-xs text-muted-foreground space-y-0.5">
                    <p>Part 1: {["q1","q2","q3","q4","q5","q6","q7","q8","q9","q10","q11","q12","q13"].filter((k) => q.responses[k] === "yes").length}/13 endorsed</p>
                    <p>Co-occurrence (Part 2): {q.responses.part2 === "yes" ? "Yes" : "No"}</p>
                    <p>Severity (Part 3): {q.responses.part3 ?? "—"}</p>
                  </div>
                )}
                {q.questionnaireType === "PCL5" && (
                  <p className="text-xs text-muted-foreground">Total score: {q.totalScore}/80 · Cutoff ≥33 indicates probable PTSD</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {qs.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-muted-foreground text-sm">
            No questionnaires sent yet. Use "Send Questionnaire" to administer MDQ or PCL-5.
          </CardContent>
        </Card>
      )}

      {/* Send dialog */}
      <Dialog open={showSend} onOpenChange={setShowSend}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send Follow-up Questionnaire</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              The patient will receive an in-app notification to complete this assessment before their next appointment.
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">Select questionnaire</label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose MDQ or PCL-5…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MDQ">MDQ — Mood Disorder Questionnaire (Bipolar screening)</SelectItem>
                  <SelectItem value="PCL5">PCL-5 — PTSD Checklist for DSM-5</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {selectedType && (
              <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground space-y-1">
                <p className="font-semibold text-navy">{TYPE_LABELS[selectedType]?.label}</p>
                <p>{TYPE_LABELS[selectedType]?.desc}</p>
                <p className="text-amber-700">{TYPE_LABELS[selectedType]?.trigger}</p>
              </div>
            )}
            <div className="flex gap-2 pt-1">
              <Button
                onClick={handleSend}
                disabled={!selectedType || sending}
                className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white flex-1 gap-1.5"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? "Sending…" : "Send to Patient"}
              </Button>
              <Button variant="outline" onClick={() => setShowSend(false)}>Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
