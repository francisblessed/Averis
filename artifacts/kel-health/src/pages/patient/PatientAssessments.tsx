import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { CheckCircle2, Clock, AlertTriangle, ChevronRight, Loader2, ClipboardList } from "lucide-react";

// ── MDQ content ───────────────────────────────────────────────────────────────
const MDQ_PART1 = [
  "felt so good or so hyper that other people thought you were not your normal self, or you were so hyper that you got into trouble?",
  "were so irritable that you shouted at people or started fights or arguments?",
  "felt much more self-confident than usual?",
  "got much less sleep than usual and found you didn't really miss it?",
  "were much more talkative or spoke much faster than usual?",
  "thoughts raced through your head or you couldn't slow your mind down?",
  "were so easily distracted by things around you that you had trouble concentrating or staying on track?",
  "had much more energy than usual?",
  "were much more active or did many more things than usual?",
  "were much more social or outgoing than usual — for example, you telephoned friends in the middle of the night?",
  "were much more interested in sex than usual?",
  "did things that were unusual for you or that other people might have seen as excessive, foolish, or risky?",
  "spending money got you or your family into trouble?",
];

const MDQ_SEVERITY_OPTIONS = [
  { value: "no_problem", label: "No problem" },
  { value: "minor", label: "Minor problem" },
  { value: "moderate", label: "Moderate problem" },
  { value: "serious", label: "Serious problem" },
];

// ── PCL-5 content ─────────────────────────────────────────────────────────────
const PCL5_ITEMS = [
  "Repeated, disturbing, and unwanted memories of the stressful experience?",
  "Repeated, disturbing dreams of the stressful experience?",
  "Suddenly feeling or acting as if the stressful experience were actually happening again (as if you were actually back there reliving it)?",
  "Feeling very upset when something reminded you of the stressful experience?",
  "Having strong physical reactions when something reminded you of the stressful experience (for example, heart pounding, trouble breathing, sweating)?",
  "Avoiding memories, thoughts, or feelings related to the stressful experience?",
  "Avoiding external reminders of the stressful experience (for example, people, places, conversations, activities, objects, or situations)?",
  "Trouble remembering important parts of the stressful experience?",
  "Having strong negative beliefs about yourself, other people, or the world (for example, having thoughts such as: I am bad, there is something seriously wrong with me, no one can be trusted, the world is completely dangerous)?",
  "Blaming yourself or someone else for the stressful experience or what happened after it?",
  "Having strong negative feelings such as fear, horror, anger, guilt, or shame?",
  "Loss of interest in activities that you used to enjoy?",
  "Feeling distant or cut off from other people?",
  "Trouble experiencing positive feelings (for example, being unable to feel happiness or have loving feelings for people close to you)?",
  "Irritable behavior, angry outbursts, or acting aggressively?",
  "Taking too many risks or doing things that could cause you harm?",
  "Being \"superalert\" or watchful or on guard?",
  "Feeling jumpy or easily startled?",
  "Having difficulty concentrating?",
  "Trouble falling or staying asleep?",
];

const PCL5_SCALE = [
  { value: "0", label: "Not at all" },
  { value: "1", label: "A little bit" },
  { value: "2", label: "Moderately" },
  { value: "3", label: "Quite a bit" },
  { value: "4", label: "Extremely" },
];

// ── MDQ Form ──────────────────────────────────────────────────────────────────
function MDQForm({ onSubmit, submitting }: { onSubmit: (r: Record<string, any>) => void; submitting: boolean }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [part2, setPart2] = useState("");
  const [part3, setPart3] = useState("");

  const part1Yes = MDQ_PART1.filter((_, i) => answers[`q${i + 1}`] === "yes").length;
  const allPart1Done = MDQ_PART1.every((_, i) => answers[`q${i + 1}`]);
  const canSubmit = allPart1Done && part2 && part3;

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-900">
        <strong>Instructions:</strong> For each question below, answer Yes or No based on whether you have ever experienced these symptoms when you were "not your usual self."
      </div>

      <div className="space-y-3">
        <p className="font-semibold text-navy text-sm">
          Part 1 — Has there ever been a period of time when you were not your usual self and…
        </p>
        {MDQ_PART1.map((item, i) => {
          const key = `q${i + 1}`;
          return (
            <div key={key} className="flex items-start gap-4 rounded-lg border p-3 bg-white">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-navy leading-relaxed">{i + 1}. You {item}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                {["yes", "no"].map((v) => (
                  <button
                    key={v}
                    onClick={() => setAnswers((a) => ({ ...a, [key]: v }))}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      answers[key] === v
                        ? v === "yes"
                          ? "bg-teal-600 text-white border-teal-600"
                          : "bg-gray-600 text-white border-gray-600"
                        : "bg-white text-gray-500 border-gray-300 hover:border-gray-400"
                    }`}
                  >
                    {v.charAt(0).toUpperCase() + v.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        {allPart1Done && (
          <p className="text-xs text-muted-foreground text-right">{part1Yes}/13 answered Yes</p>
        )}
      </div>

      {allPart1Done && (
        <div className="space-y-3 border-t pt-4">
          <p className="font-semibold text-navy text-sm">
            Part 2 — If you checked YES to more than one of the above, have several of these ever happened during the same period of time?
          </p>
          <div className="flex gap-2">
            {["yes", "no"].map((v) => (
              <button
                key={v}
                onClick={() => setPart2(v)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                  part2 === v
                    ? v === "yes"
                      ? "bg-teal-600 text-white border-teal-600"
                      : "bg-gray-600 text-white border-gray-600"
                    : "bg-white text-gray-500 border-gray-300 hover:border-gray-400"
                }`}
              >
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}

      {allPart1Done && part2 && (
        <div className="space-y-3 border-t pt-4">
          <p className="font-semibold text-navy text-sm">
            Part 3 — How much of a problem did any of these cause you — like being unable to work; having family, money, or legal troubles; getting into arguments or fights?
          </p>
          <div className="flex flex-wrap gap-2">
            {MDQ_SEVERITY_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setPart3(value)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                  part3 === value
                    ? "bg-navy text-white border-navy"
                    : "bg-white text-gray-500 border-gray-300 hover:border-gray-400"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {canSubmit && (
        <Button
          onClick={() => onSubmit({ ...answers, part2, part3 })}
          disabled={submitting}
          className="w-full bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
        >
          {submitting ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Submitting…</> : "Submit MDQ Assessment"}
        </Button>
      )}
    </div>
  );
}

// ── PCL-5 Form ────────────────────────────────────────────────────────────────
function PCL5Form({ onSubmit, submitting }: { onSubmit: (r: Record<string, any>) => void; submitting: boolean }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const allDone = PCL5_ITEMS.every((_, i) => answers[`q${i + 1}`] !== undefined);
  const total = PCL5_ITEMS.reduce((s, _, i) => s + Number(answers[`q${i + 1}`] ?? 0), 0);

  return (
    <div className="space-y-5">
      <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-900">
        <strong>Instructions:</strong> Below is a list of problems that people sometimes have in response to a very stressful experience. Please read each problem carefully and then select one of the numbers to indicate how much you have been bothered by that problem <strong>in the past month.</strong>
      </div>

      <div className="space-y-3">
        {PCL5_ITEMS.map((item, i) => {
          const key = `q${i + 1}`;
          return (
            <div key={key} className="rounded-lg border p-3 bg-white space-y-2">
              <p className="text-sm text-navy leading-relaxed">
                <span className="font-semibold">{i + 1}.</span> {item}
              </p>
              <div className="flex gap-1.5 flex-wrap">
                {PCL5_SCALE.map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setAnswers((a) => ({ ...a, [key]: value }))}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      answers[key] === value
                        ? "bg-[hsl(var(--green))] text-white border-[hsl(var(--green))]"
                        : "bg-white text-gray-500 border-gray-300 hover:border-gray-400"
                    }`}
                  >
                    {value} — {label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {allDone && (
        <div className="rounded-lg bg-muted/50 px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-medium text-navy">Total score: {total}/80</span>
          <Badge className={total >= 33 ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}>
            {total >= 33 ? "At or above cutoff (≥33)" : "Below cutoff"}
          </Badge>
        </div>
      )}

      <Button
        onClick={() => onSubmit(answers)}
        disabled={!allDone || submitting}
        className="w-full bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 text-white"
      >
        {submitting ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Submitting…</> : "Submit PCL-5 Assessment"}
      </Button>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function PatientAssessments() {
  const [qs, setQs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const load = () => {
    setLoading(true);
    api("/assessments")
      .then(setQs)
      .catch(() => setQs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (responses: Record<string, any>) => {
    if (!active) return;
    setSubmitting(true);
    try {
      await api(`/assessments/${active.id}/respond`, {
        method: "POST",
        body: JSON.stringify({ responses }),
      });
      toast.success("Assessment submitted — thank you! Your provider will be notified.", {
        style: { background: "#277458", color: "#fff" },
        duration: 5000,
      });
      setActive(null);
      setDone(true);
      load();
    } catch (e: any) {
      toast.error(e.message || "Could not submit assessment.");
    } finally {
      setSubmitting(false);
    }
  };

  const pending = qs.filter((q) => q.status === "pending");
  const completed = qs.filter((q) => q.status === "completed");

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading assessments…
      </div>
    );
  }

  if (active) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-3xl space-y-5">
        <button
          onClick={() => setActive(null)}
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          ← Back to assessments
        </button>
        <div>
          <h1 className="text-2xl font-bold text-navy">
            {active.questionnaireType === "MDQ"
              ? "Mood Disorder Questionnaire (MDQ)"
              : "PTSD Checklist for DSM-5 (PCL-5)"}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Requested by your provider. Please answer honestly — your responses are confidential and shared only with your care team.
          </p>
        </div>
        {active.questionnaireType === "MDQ"
          ? <MDQForm onSubmit={handleSubmit} submitting={submitting} />
          : <PCL5Form onSubmit={handleSubmit} submitting={submitting} />
        }
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-navy">My Assessments</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Clinical questionnaires requested by your provider. Please complete pending ones before your next appointment.
        </p>
      </div>

      {done && (
        <div className="flex items-center gap-3 rounded-xl border border-green-300 bg-green-50 px-4 py-3">
          <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
          <p className="text-sm text-green-800 font-medium">
            Assessment submitted. Your provider has been notified and will review your results.
          </p>
        </div>
      )}

      {/* Pending */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Action Required ({pending.length})
          </p>
          {pending.map((q) => (
            <Card key={q.id} className="border-amber-200 bg-amber-50/40 cursor-pointer hover:shadow-sm transition-shadow"
              onClick={() => setActive(q)}>
              <CardContent className="p-4 flex items-center gap-4">
                <Clock className="h-6 w-6 text-amber-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-navy">
                    {q.questionnaireType === "MDQ"
                      ? "Mood Disorder Questionnaire (MDQ)"
                      : "PTSD Checklist for DSM-5 (PCL-5)"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Requested on{" "}
                    {new Date(q.administeredAt).toLocaleDateString("en-US", {
                      month: "long", day: "numeric", year: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge className="bg-amber-100 text-amber-800 border-amber-300">Pending</Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Completed ({completed.length})
          </p>
          {completed.map((q) => (
            <Card key={q.id}>
              <CardContent className="p-4 flex items-center gap-4">
                <CheckCircle2 className="h-6 w-6 text-[hsl(var(--green))] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-navy">
                    {q.questionnaireType === "MDQ"
                      ? "Mood Disorder Questionnaire (MDQ)"
                      : "PTSD Checklist for DSM-5 (PCL-5)"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Completed{" "}
                    {new Date(q.completedAt).toLocaleDateString("en-US", {
                      month: "long", day: "numeric", year: "numeric",
                    })}
                    {" · "}Score: {q.totalScore}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 italic">{q.severityLevel}</p>
                </div>
                <Badge className={q.positiveScreen ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}>
                  {q.positiveScreen ? "Positive" : "Negative"}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {qs.length === 0 && !done && (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <ClipboardList className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-semibold text-navy">No assessments yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Your provider will send you a questionnaire when clinically indicated.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
