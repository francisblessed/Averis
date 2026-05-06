import { useState, useRef, useCallback } from "react";
import { api, apiUrl, tokenStorage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Upload, FileText, Download, Trash2, Loader2, ExternalLink } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtDate } from "@/lib/domain";
import { cn } from "@/lib/utils";

const NOTE_TYPES = [
  "Initial Evaluation",
  "Progress Note",
  "Medication Management",
  "Therapy Note",
  "Discharge Summary",
  "Consultation",
  "Lab Result",
  "Prior Authorization",
  "Other",
];

const MAX_SUMMARY_CHARS = 250;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ExternalNotesTab({ patientId }: { patientId: string }) {
  const qc = useQueryClient();

  const [showUpload, setShowUpload] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [noteDate, setNoteDate] = useState("");
  const [noteType, setNoteType] = useState("");
  const [briefSummary, setBriefSummary] = useState("");
  const [ehrSource, setEhrSource] = useState("");
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["external-notes", patientId],
    queryFn: () => api<{ notes: any[] }>(`/patients/${patientId}/external-notes`),
  });

  const notes = data?.notes ?? [];

  const resetForm = () => {
    setFile(null);
    setNoteDate("");
    setNoteType("");
    setBriefSummary("");
    setEhrSource("");
    setShowUpload(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUpload = async () => {
    if (!file || !noteDate || !noteType) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("noteDate", noteDate);
      formData.append("noteType", noteType);
      if (briefSummary) formData.append("briefSummary", briefSummary.slice(0, MAX_SUMMARY_CHARS));
      if (ehrSource) formData.append("ehrSource", ehrSource);

      const token = tokenStorage.get();
      const base = apiUrl("");
      const res = await fetch(`${base}patients/${patientId}/external-notes`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Upload failed");
      }
      toast.success("Note uploaded successfully.");
      qc.invalidateQueries({ queryKey: ["external-notes", patientId] });
      resetForm();
    } catch (err: any) {
      toast.error(err.message ?? "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !deleteReason.trim()) return;
    setDeleting(true);
    try {
      await api(`/external-notes/${deleteTarget.id}`, {
        method: "DELETE",
        body: JSON.stringify({ reason: deleteReason.trim() }),
      });
      toast.success("Note deleted.");
      qc.invalidateQueries({ queryKey: ["external-notes", patientId] });
      setDeleteTarget(null);
      setDeleteReason("");
    } catch (err: any) {
      toast.error(err.message ?? "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDownload = (note: any) => {
    const token = tokenStorage.get();
    const base = apiUrl("");
    const url = `${base}external-notes/${note.id}/download`;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    if (token) {
      // Open in new tab — the server serves inline PDF
      window.open(url + `#token=${token}`, "_blank");
    } else {
      window.open(url, "_blank");
    }
  };

  const canUpload = !!file && !!noteDate && !!noteType;

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#0A1628]">External Clinical Notes</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Uploaded PDFs from external EHRs (SimplePractice, TherapyNotes, Epic, etc.) — visible to clinical providers only.
          </p>
        </div>
        <Button
          className="bg-[#277458] hover:bg-[#277458]/90 shrink-0"
          onClick={() => setShowUpload(!showUpload)}
        >
          <Upload className="h-4 w-4 mr-2" />
          Upload Note
        </Button>
      </div>

      {/* Upload form */}
      {showUpload && (
        <Card className="border-[#277458]/30 bg-[#277458]/5">
          <CardContent className="p-5 space-y-4">
            <h3 className="font-semibold text-[#0A1628]">Upload Clinical Note PDF</h3>

            {/* File picker */}
            <div className="space-y-1.5">
              <Label>PDF File <span className="text-red-500">*</span></Label>
              <div
                className={cn(
                  "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors",
                  file ? "border-[#277458] bg-[#277458]/5" : "border-muted hover:border-[#277458]/50"
                )}
                onClick={() => fileInputRef.current?.click()}
              >
                {file ? (
                  <div className="space-y-1">
                    <FileText className="h-8 w-8 text-[#277458] mx-auto" />
                    <p className="text-sm font-medium text-[#0A1628]">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="h-8 w-8 text-muted-foreground mx-auto" />
                    <p className="text-sm text-muted-foreground">Click to select a PDF (max 10 MB)</p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {/* Date of service */}
              <div className="space-y-1.5">
                <Label htmlFor="note-date">Date of Service <span className="text-red-500">*</span></Label>
                <Input
                  id="note-date"
                  type="date"
                  value={noteDate}
                  onChange={(e) => setNoteDate(e.target.value)}
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>

              {/* Note type */}
              <div className="space-y-1.5">
                <Label>Note Type <span className="text-red-500">*</span></Label>
                <Select value={noteType} onValueChange={setNoteType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select note type" />
                  </SelectTrigger>
                  <SelectContent>
                    {NOTE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* EHR source */}
            <div className="space-y-1.5">
              <Label htmlFor="ehr-source">EHR Source <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Input
                id="ehr-source"
                placeholder="e.g., SimplePractice, TherapyNotes, Epic"
                value={ehrSource}
                onChange={(e) => setEhrSource(e.target.value)}
              />
            </div>

            {/* Brief summary */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="brief-summary">Brief Summary <span className="text-xs text-muted-foreground">(optional — for quick scanning)</span></Label>
                <span className={cn(
                  "text-xs",
                  briefSummary.length > MAX_SUMMARY_CHARS ? "text-red-500" : "text-muted-foreground"
                )}>
                  {briefSummary.length}/{MAX_SUMMARY_CHARS}
                </span>
              </div>
              <Textarea
                id="brief-summary"
                rows={2}
                placeholder="1–2 sentence summary of this note…"
                value={briefSummary}
                onChange={(e) => setBriefSummary(e.target.value.slice(0, MAX_SUMMARY_CHARS))}
              />
            </div>

            <div className="flex gap-3 pt-1">
              <Button
                className="bg-[#277458] hover:bg-[#277458]/90"
                disabled={!canUpload || uploading}
                onClick={handleUpload}
              >
                {uploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading…</> : <><Upload className="h-4 w-4 mr-2" /> Upload Note</>}
              </Button>
              <Button variant="ghost" onClick={resetForm} disabled={uploading}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes list */}
      {isLoading ? (
        <div className="flex items-center gap-2 text-muted-foreground py-8 justify-center">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading uploaded notes…
        </div>
      ) : notes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto opacity-40" />
            <p className="font-medium text-[#0A1628]">No uploaded notes yet</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Upload PDF clinical notes from your external EHR. To export from common EHRs:
              <br />
              <span className="font-medium">SimplePractice:</span> Client profile → Documents tab → Export.{" "}
              <span className="font-medium">TherapyNotes:</span> Chart → Note → Print/Export.{" "}
              <span className="font-medium">Epic:</span> Chart → Notes → Print to PDF.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notes.map((note: any) => (
            <Card key={note.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-[#277458]/10 flex items-center justify-center shrink-0 mt-0.5">
                      <FileText className="h-4 w-4 text-[#277458]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs">{note.note_type}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(note.note_date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                        </span>
                        {note.ehr_source && (
                          <Badge className="text-xs bg-blue-50 text-blue-700 border-0">{note.ehr_source}</Badge>
                        )}
                      </div>
                      {note.brief_summary && (
                        <p className="text-sm text-[#0A1628] mt-1 leading-relaxed line-clamp-2">{note.brief_summary}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        Uploaded by {note.uploaded_by_name} · {fmtDate(note.created_at)} · {formatBytes(note.file_size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => handleDownload(note)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      View
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => { setDeleteTarget(note); setDeleteReason(""); }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          <p className="text-xs text-muted-foreground text-center">
            {notes.length} note{notes.length !== 1 ? "s" : ""} uploaded · Maximum 50 per patient record
          </p>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) { setDeleteTarget(null); setDeleteReason(""); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete clinical note?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the uploaded note from this patient's record. This action is logged in the audit trail and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="px-6 pb-2 space-y-1.5">
            <Label htmlFor="del-reason">Reason for deletion <span className="text-red-500">*</span></Label>
            <Input
              id="del-reason"
              placeholder="Required — e.g., Uploaded in error, duplicate file"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              disabled={!deleteReason.trim() || deleting}
              onClick={handleDelete}
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Delete Note
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
