import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Loader2, ArrowLeft, Phone, MessageSquare, Video, Mail,
  ClipboardList, Calendar, Heart, FileText, CheckCircle2,
  AlertTriangle, Clock, TrendingUp, ChevronDown, ChevronUp,
  Plus, Send, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/sonner";

const GREEN = "#277458";
const NAVY = "#0A1628";

const CONTACT_METHODS = [
  { value: "call", label: "Phone Call", icon: Phone },
  { value: "message", label: "Secure Message", icon: MessageSquare },
  { value: "video", label: "Video Call", icon: Video },
  { value: "email", label: "Email", icon: Mail },
];
const CONTACT_OUTCOMES = [
  "reached", "voicemail", "no_answer", "scheduled", "completed",
];
const NOTE_TYPES = [
  { value: "coordination_note", label: "Coordination Note" },
  { value: "contact_log", label: "Contact Log" },
  { value: "rx_followup", label: "Rx Follow-up" },
  { value: "appointment_log", label: "Appointment Log" },
];

function SectionCard({ icon: Icon, title, children, defaultOpen = true }: {
  icon: React.ElementType; title: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card className="shadow-sm">
      <CardHeader className="cursor-pointer py-3 px-4" onClick={() => setOpen((o) => !o)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-[#277458]" />
            <CardTitle className="text-base text-[#0A1628]">{title}</CardTitle>
          </div>
          {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </CardHeader>
      {open && <CardContent className="px-4 pb-4 pt-0 text-sm space-y-3">{children}</CardContent>}
    </Card>
  );
}

function ContactMethodIcon({ method }: { method: string }) {
  const m = CONTACT_METHODS.find((c) => c.value === method);
  const Icon = m?.icon ?? MessageSquare;
  return <Icon className="h-3.5 w-3.5 text-muted-foreground" />;
}

export default function CareNavigatorPatient() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [noteForm, setNoteForm] = useState({ noteType: "coordination_note", content: "" });
  const [contactForm, setContactForm] = useState({ contactMethod: "call", contactOutcome: "reached", notes: "" });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api(`/care-navigator/patients/${id}`);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const submitNote = async () => {
    if (!noteForm.content.trim()) { toast.error("Note content required."); return; }
    setSubmitting(true);
    try {
      await api(`/care-navigator/patients/${id}/notes`, {
        method: "POST",
        body: JSON.stringify(noteForm),
      });
      toast.success("Note saved.", { style: { background: GREEN, color: "#fff" } });
      setNoteForm({ noteType: "coordination_note", content: "" });
      setShowNoteForm(false);
      await load();
    } catch {
      toast.error("Could not save note.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitContact = async () => {
    if (!contactForm.contactMethod) { toast.error("Select a contact method."); return; }
    setSubmitting(true);
    try {
      await api(`/care-navigator/patients/${id}/contact-log`, {
        method: "POST",
        body: JSON.stringify(contactForm),
      });
      toast.success("Contact logged.", { style: { background: GREEN, color: "#fff" } });
      setContactForm({ contactMethod: "call", contactOutcome: "reached", notes: "" });
      setShowContactForm(false);
      await load();
    } catch {
      toast.error("Could not log contact.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground p-10">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading patient coordination view…
      </div>
    );
  }
  if (!data) {
    return <div className="p-8 text-muted-foreground text-sm">Could not load patient data. You may not be assigned to this patient.</div>;
  }

  const { patient, carePlan, activeRx, appointments, history, messages, coordinationNotes } = data;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl space-y-5">
      {/* Back + Header */}
      <div className="space-y-1">
        <Link href="/">
          <Button variant="ghost" size="sm" className="text-muted-foreground gap-1 -ml-2">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Button>
        </Link>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-[#277458]/10 flex items-center justify-center font-bold text-[#277458] text-base">
              {patient?.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0A1628]">{patient?.name}</h1>
              <p className="text-sm text-muted-foreground">
                {patient?.pronouns && <span className="mr-2">{patient.pronouns}</span>}
                {patient?.cultural_identity ?? "Cultural Lens not started"}
              </p>
            </div>
          </div>
          {/* Quick-action buttons */}
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs border-[#277458]/40 text-[#277458]"
              onClick={() => { setShowContactForm(true); setShowNoteForm(false); }}>
              <Phone className="h-3.5 w-3.5" /> Log Contact
            </Button>
            <Button size="sm" className="gap-1.5 text-xs bg-[#277458] hover:bg-[#277458]/90"
              onClick={() => { setShowNoteForm(true); setShowContactForm(false); }}>
              <Plus className="h-3.5 w-3.5" /> Add Note
            </Button>
          </div>
        </div>
      </div>

      {/* Supervision label */}
      <div className="text-[11px] text-muted-foreground border rounded-lg px-3 py-1.5 bg-muted/30">
        Care coordination — all notes are logged under your care navigator role. Under clinical supervision of your assigned provider.
      </div>

      {/* History status */}
      {history && (
        <div className={cn("flex items-center gap-2 rounded-xl px-4 py-2.5 border",
          history.status === "completed" ? "bg-green-50 border-green-200" : "bg-amber-50 border-amber-200")}>
          {history.status === "completed"
            ? <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
            : <Clock className="h-4 w-4 text-amber-500 shrink-0" />}
          <div>
            <p className="text-xs font-semibold text-[#0A1628]">
              {history.status === "completed" ? "Patient history form completed" : "Patient history form in progress"}
            </p>
            {history.reason_for_visit && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                Chief complaint: {history.reason_for_visit}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Add Note Form */}
      {showNoteForm && (
        <Card className="border-2 border-[#277458]/20 shadow-sm">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm text-[#0A1628]">New Coordination Note</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Note type</Label>
              <Select value={noteForm.noteType} onValueChange={(v) => setNoteForm((f) => ({ ...f, noteType: v }))}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {NOTE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Note content</Label>
              <Textarea rows={4} placeholder="e.g. Called patient on 5/12 — voicemail left. Will follow up tomorrow."
                value={noteForm.content} onChange={(e) => setNoteForm((f) => ({ ...f, content: e.target.value }))} />
              <p className="text-[10px] text-muted-foreground">
                Visible to: You + assigned clinical providers. Not visible to patient.
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="bg-[#277458] hover:bg-[#277458]/90 gap-1.5 text-xs" onClick={submitNote} disabled={submitting}>
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Save Note
              </Button>
              <Button size="sm" variant="ghost" className="text-xs text-muted-foreground" onClick={() => setShowNoteForm(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Contact Log Form */}
      {showContactForm && (
        <Card className="border-2 border-blue-200 shadow-sm">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm text-[#0A1628]">Log Contact</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Contact method</Label>
                <div className="flex gap-1.5 flex-wrap">
                  {CONTACT_METHODS.map(({ value, label, icon: Icon }) => (
                    <button key={value} onClick={() => setContactForm((f) => ({ ...f, contactMethod: value }))}
                      className={cn("flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors",
                        contactForm.contactMethod === value
                          ? "border-[#277458] bg-[#277458]/5 text-[#277458]"
                          : "border-muted text-muted-foreground hover:border-muted-foreground/50")}>
                      <Icon className="h-3 w-3" /> {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Outcome</Label>
                <Select value={contactForm.contactOutcome} onValueChange={(v) => setContactForm((f) => ({ ...f, contactOutcome: v }))}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CONTACT_OUTCOMES.map((o) => <SelectItem key={o} value={o} className="capitalize">{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Notes (optional)</Label>
              <Textarea rows={2} placeholder="e.g. Patient confirmed yoga session scheduled for Friday."
                value={contactForm.notes} onChange={(e) => setContactForm((f) => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="bg-[#277458] hover:bg-[#277458]/90 gap-1.5 text-xs" onClick={submitContact} disabled={submitting}>
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Phone className="h-3.5 w-3.5" />}
                Log Contact
              </Button>
              <Button size="sm" variant="ghost" className="text-xs text-muted-foreground" onClick={() => setShowContactForm(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Care Plan */}
      <SectionCard icon={ClipboardList} title="Active Care Plan (Read-Only)">
        {carePlan ? (
          <div className="space-y-2">
            {carePlan.clinical_goals && (
              <div>
                <p className="text-muted-foreground text-xs mb-1">Clinical Goals</p>
                <p className="text-[#0A1628] leading-relaxed bg-muted/40 rounded-lg px-3 py-2 text-sm">{carePlan.clinical_goals}</p>
              </div>
            )}
            {carePlan.movement_plan && (
              <div>
                <p className="text-muted-foreground text-xs mb-1">Movement Plan</p>
                <p className="text-[#0A1628] leading-relaxed bg-muted/40 rounded-lg px-3 py-2 text-sm">{carePlan.movement_plan}</p>
              </div>
            )}
            {carePlan.nutrition_goals && (
              <div>
                <p className="text-muted-foreground text-xs mb-1">Nutrition Goals</p>
                <p className="text-[#0A1628] leading-relaxed bg-muted/40 rounded-lg px-3 py-2 text-sm">{carePlan.nutrition_goals}</p>
              </div>
            )}
            {carePlan.spirit_grounding && (
              <div>
                <p className="text-muted-foreground text-xs mb-1">Spirit & Grounding</p>
                <p className="text-[#0A1628] leading-relaxed bg-muted/40 rounded-lg px-3 py-2 text-sm">{carePlan.spirit_grounding}</p>
              </div>
            )}
            {carePlan.updated_at && (
              <p className="text-[10px] text-muted-foreground">Last updated {new Date(carePlan.updated_at).toLocaleDateString()}</p>
            )}
          </div>
        ) : (
          <p className="text-muted-foreground text-xs">No active care plan yet.</p>
        )}
      </SectionCard>

      {/* Active Wellness Rx */}
      <SectionCard icon={TrendingUp} title={`Active Wellness Rx (${activeRx?.length ?? 0})`}>
        {activeRx?.length > 0 ? (
          <div className="space-y-2">
            {activeRx.map((rx: any) => (
              <div key={rx.id} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-[#0A1628]">{rx.service_type}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {rx.domain} domain
                    {rx.status === "follow_up_needed" ? " · ⚠ Follow-up needed" : ""}
                  </p>
                </div>
                <Badge className={cn("text-xs border-0",
                  rx.status === "follow_up_needed" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700")}>
                  {rx.status === "follow_up_needed" ? "Follow-up" : "Active"}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-xs">No active Wellness Rx.</p>
        )}
      </SectionCard>

      {/* Upcoming Appointments */}
      <SectionCard icon={Calendar} title="Appointments">
        {appointments?.length > 0 ? (
          <div className="space-y-2">
            {appointments.slice(0, 5).map((appt: any) => (
              <div key={appt.id} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-[#0A1628]">
                    {new Date(appt.scheduled_for).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  {appt.reason && <p className="text-xs text-muted-foreground line-clamp-1">{appt.reason}</p>}
                </div>
                <Badge className="text-xs border-0 bg-blue-100 text-blue-700">
                  {new Date(appt.scheduled_for) > new Date() ? "Upcoming" : "Past"}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-xs">No appointments on record.</p>
        )}
      </SectionCard>

      {/* Coordination Notes */}
      <SectionCard icon={FileText} title="Coordination Notes">
        {coordinationNotes?.length > 0 ? (
          <div className="space-y-3">
            {coordinationNotes.map((note: any) => (
              <div key={note.id} className="rounded-lg border bg-card px-3 py-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    {note.contact_method && <ContactMethodIcon method={note.contact_method} />}
                    <Badge className="bg-[#277458]/10 text-[#277458] border-0 text-[10px] px-1.5 font-medium capitalize">
                      {note.note_type?.replace("_", " ")}
                    </Badge>
                    {note.contact_outcome && (
                      <Badge className={cn("border-0 text-[10px] px-1.5 font-medium capitalize",
                        note.contact_outcome === "reached" || note.contact_outcome === "completed"
                          ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground")}>
                        {note.contact_outcome}
                      </Badge>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(note.created_at).toLocaleDateString([], { dateStyle: "medium" })}
                  </span>
                </div>
                <p className="text-sm text-[#0A1628] leading-relaxed">{note.content}</p>
                {note.navigator_name && (
                  <p className="text-[10px] text-muted-foreground mt-1.5">
                    Care coordination note by {note.navigator_name}
                    {note.supervisor_name ? ` — under supervision of ${note.supervisor_name}` : ""}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4">
            <p className="text-muted-foreground text-xs">No coordination notes yet.</p>
            <Button size="sm" variant="ghost" className="text-xs text-[#277458] mt-2 gap-1"
              onClick={() => { setShowNoteForm(true); setShowContactForm(false); }}>
              <Plus className="h-3 w-3" /> Add first note
            </Button>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
