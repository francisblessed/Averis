import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PenLine, Plus, Trash2, Edit2, Share2, Loader2, BookOpen } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { fmtDate } from "@/lib/domain";

const DOMAINS = ["Mind", "Body", "Nutrition", "Spirit", "Community"] as const;
const MOOD_LABELS = ["", "Struggling", "Low", "Neutral", "Good", "Thriving"];
const MOOD_COLORS = ["", "text-red-500", "text-orange-400", "text-yellow-500", "text-teal", "text-green-600"];
const MOOD_EMOJI = ["", "😔", "😕", "😐", "🙂", "😊"];

const DOMAIN_COLORS: Record<string, string> = {
  Mind: "bg-purple-100 text-purple-700",
  Body: "bg-teal-100 text-teal-700",
  Nutrition: "bg-green-100 text-green-700",
  Spirit: "bg-amber-100 text-amber-700",
  Community: "bg-blue-100 text-blue-700",
};

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  moodTag: number;
  domainTag: string;
  isShared: boolean;
  createdAt: string;
}

function EntryModal({
  open,
  onClose,
  onSaved,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing: JournalEntry | null;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState(3);
  const [domain, setDomain] = useState<string>("Mind");
  const [isShared, setIsShared] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editing) {
      setTitle(editing.title);
      setContent(editing.content);
      setMood(editing.moodTag);
      setDomain(editing.domainTag);
      setIsShared(editing.isShared);
    } else {
      setTitle("");
      setContent("");
      setMood(3);
      setDomain("Mind");
      setIsShared(false);
    }
  }, [editing, open]);

  const save = async () => {
    if (!content.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await api(`/journal/${editing.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, content, moodTag: mood, domainTag: domain, isShared }),
        });
      } else {
        await api("/journal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, content, moodTag: mood, domainTag: domain }),
        });
      }
      toast(editing ? "Entry updated" : "Entry saved to your journal", {
        style: { background: "#277458", color: "white" },
      });
      onSaved();
      onClose();
    } catch {
      toast("Could not save entry", { style: { background: "#E8593C", color: "white" } });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg" aria-label={editing ? "Edit journal entry" : "New journal entry"}>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Entry" : "New Journal Entry"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="journal-title">Title <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Input
              id="journal-title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Give this entry a title…"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="journal-content">What's on your mind?</Label>
            <Textarea
              id="journal-content"
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Write freely — this is a private, safe space for your thoughts…"
              className="mt-1 min-h-[140px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Wellness Domain</Label>
              <Select value={domain} onValueChange={setDomain}>
                <SelectTrigger className="mt-1" aria-label="Wellness domain">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOMAINS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Mood today</Label>
              <div className="mt-1 flex gap-1">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setMood(n)}
                    className={`h-8 w-8 rounded-full text-lg transition-transform ${mood === n ? "scale-125 ring-2 ring-offset-1 ring-teal" : "opacity-50 hover:opacity-80"}`}
                    title={MOOD_LABELS[n]}
                    aria-label={`Mood: ${MOOD_LABELS[n]}`}
                    aria-pressed={mood === n}
                  >
                    {MOOD_EMOJI[n]}
                  </button>
                ))}
              </div>
              <p className={`text-xs mt-1 font-medium ${MOOD_COLORS[mood]}`}>{MOOD_LABELS[mood]}</p>
            </div>
          </div>

          {editing && (
            <div className="flex items-center gap-3 pt-1">
              <Switch
                id="share-toggle"
                checked={isShared}
                onCheckedChange={setIsShared}
                aria-label="Share with provider"
              />
              <div>
                <Label htmlFor="share-toggle" className="text-sm cursor-pointer">Share with my provider</Label>
                <p className="text-xs text-muted-foreground">Your provider will be able to see this entry.</p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button
            onClick={save}
            disabled={saving || !content.trim()}
            className="bg-[hsl(var(--green))] text-white hover:bg-[hsl(var(--green))]/90"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" aria-hidden="true" /> : null}
            {editing ? "Save changes" : "Save entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function PatientJournal() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filterDomain, setFilterDomain] = useState<string>("All");

  const load = useCallback(async () => {
    try {
      const data = await api("/journal");
      setEntries(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await api(`/journal/${id}`, { method: "DELETE" });
      setEntries(prev => prev.filter(e => e.id !== id));
      toast("Entry deleted", { style: { background: "#E8593C", color: "white" } });
    } catch {
      toast("Could not delete entry");
    } finally {
      setDeleting(null);
    }
  };

  const filtered = filterDomain === "All" ? entries : entries.filter(e => e.domainTag === filterDomain);

  if (loading) return <div className="p-8 text-muted-foreground">Loading your journal…</div>;

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold text-navy">My Journal</h1>
          <p className="text-muted-foreground mt-1">A private space for reflection, growth, and honest self-expression.</p>
        </div>
        <Button
          className="bg-[hsl(var(--green))] text-white hover:bg-[hsl(var(--green))]/90"
          onClick={() => { setEditing(null); setModalOpen(true); }}
          aria-label="Write a new journal entry"
        >
          <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" /> New Entry
        </Button>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by domain">
        {["All", ...DOMAINS].map(d => (
          <Button
            key={d}
            variant={filterDomain === d ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterDomain(d)}
            className={filterDomain === d ? "bg-navy text-white" : ""}
            aria-pressed={filterDomain === d}
          >
            {d}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center text-center gap-3">
            <BookOpen className="h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
            <p className="text-muted-foreground font-medium">
              {entries.length === 0
                ? "Your journal is waiting for you. Write your first entry."
                : `No entries tagged as "${filterDomain}" yet.`}
            </p>
            {entries.length === 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setEditing(null); setModalOpen(true); }}
                aria-label="Write your first journal entry"
              >
                <PenLine className="h-4 w-4 mr-1.5" aria-hidden="true" /> Start writing
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4" role="list" aria-label="Journal entries">
          {filtered.map(entry => (
            <Card key={entry.id} className="hover:shadow-sm transition-shadow" role="listitem">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-2 mb-2">
                      <Badge className={`text-xs border-0 ${DOMAIN_COLORS[entry.domainTag] ?? ""}`}>
                        {entry.domainTag}
                      </Badge>
                      <span className={`text-lg ${MOOD_COLORS[entry.moodTag]}`} title={MOOD_LABELS[entry.moodTag]} aria-label={`Mood: ${MOOD_LABELS[entry.moodTag]}`}>
                        {MOOD_EMOJI[entry.moodTag]}
                      </span>
                      {entry.isShared && (
                        <Badge variant="outline" className="text-xs border-teal/30 text-teal">
                          <Share2 className="h-3 w-3 mr-1" aria-hidden="true" />Shared with provider
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground ml-auto">{fmtDate(entry.createdAt)}</span>
                    </div>
                    {entry.title && (
                      <h3 className="font-semibold text-navy mb-1">{entry.title}</h3>
                    )}
                    <p className="text-sm text-muted-foreground line-clamp-3 whitespace-pre-line">
                      {entry.content}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => { setEditing(entry); setModalOpen(true); }}
                      aria-label={`Edit entry: ${entry.title || "Untitled"}`}
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive/80"
                      onClick={() => handleDelete(entry.id)}
                      disabled={deleting === entry.id}
                      aria-label={`Delete entry: ${entry.title || "Untitled"}`}
                    >
                      {deleting === entry.id
                        ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      }
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <EntryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={load}
        editing={editing}
      />
    </div>
  );
}
