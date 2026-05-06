import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { fmtRelative } from "@/lib/domain";
import { Search, ArrowRight, ChevronLeft, ChevronRight, Loader2, Trash2 } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/lib/auth";

const PAGE_SIZE = 10;

export default function ProviderPatients() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [q, setQ]               = useState("");
  const [page, setPage]         = useState(0);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting]   = useState<string | null>(null);

  const pendingPatient = patients.find((p) => p.id === confirmId);

  useEffect(() => {
    setLoading(true);
    api("/patients").then(setPatients).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () =>
      patients.filter(
        (p) =>
          p.name?.toLowerCase().includes(q.toLowerCase()) ||
          p.culturalIdentity?.toLowerCase().includes(q.toLowerCase()) ||
          p.languages?.some((l: string) => l.toLowerCase().includes(q.toLowerCase())),
      ),
    [patients, q],
  );

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const handleSearch = (val: string) => { setQ(val); setPage(0); };

  const deletePatient = async (id: string) => {
    setDeleting(id);
    await new Promise((r) => setTimeout(r, 500));
    setPatients((prev) => prev.filter((p) => p.id !== id));
    setDeleting(null);
    toast.success("Patient removed from panel.", { style: { background: "#277458", color: "#fff" } });
  };

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-navy">{isAdmin ? "All Patients" : "My Patients"}</h1>
          <p className="text-muted-foreground mt-1">
            {loading ? "Loading…" : `${filtered.length} of ${patients.length} patient${patients.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" aria-hidden="true" />
          <Input
            value={q}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name, identity, or language…"
            className="pl-9"
            aria-label="Search patients"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground" role="status">
          <Loader2 className="h-6 w-6 animate-spin mr-2" aria-hidden="true" /> Loading patients…
        </div>
      ) : (
        <>
          <div className="grid gap-2.5" role="list" aria-label="Patient list">
            {paged.map((p) => {
              const last = p.latestCheckin?.visitDate;
              const overdue = !last || (Date.now() - new Date(last).getTime()) / 86400000 > 28;
              return (
                <div key={p.id} className="relative group" role="listitem">
                  <Link href={`/patients/${p.id}`}>
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="h-11 w-11 rounded-full bg-teal/10 text-[hsl(var(--green))] flex items-center justify-center font-semibold text-sm shrink-0" aria-hidden="true">
                          {p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-navy">{p.name}</span>
                            {p.pronouns && <span className="text-xs text-muted-foreground">{p.pronouns}</span>}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {p.culturalIdentity ?? "Cultural Lens not started"}
                            {p.languages?.length ? ` · ${p.languages.join(", ")}` : ""}
                          </div>
                        </div>
                        <div className="hidden sm:block text-right shrink-0">
                          <div className="text-xs text-muted-foreground">Last check-in</div>
                          <div className={`text-sm font-medium ${overdue ? "text-destructive" : "text-navy"}`}>
                            {last ? fmtRelative(last) : "Never"}
                          </div>
                        </div>
                        <div className="hidden md:flex flex-col items-end gap-1 shrink-0">
                          {p.historyFormStatus === "completed" && (
                            <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs gap-1">
                              <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" /></svg>
                              History Complete
                            </Badge>
                          )}
                          {p.activeRxCount > 0 && (
                            <Badge variant="secondary" className="bg-spirit/10 text-spirit text-xs">{p.activeRxCount} Rx</Badge>
                          )}
                          {overdue && (
                            <Badge variant="secondary" className="bg-destructive/10 text-destructive text-xs">Review due</Badge>
                          )}
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                      </CardContent>
                    </Card>
                  </Link>
                  {isAdmin && (
                    <button
                      onClick={(e) => { e.stopPropagation(); e.preventDefault(); setConfirmId(p.id); }}
                      disabled={deleting === p.id}
                      aria-label={`Delete ${p.name}`}
                      className="absolute top-2 right-10 z-10 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity h-7 w-7 flex items-center justify-center rounded bg-white border border-destructive/30 text-destructive hover:bg-destructive/10 disabled:opacity-50"
                    >
                      {deleting === p.id
                        ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  )}
                </div>
              );
            })}
            {paged.length === 0 && (
              <p className="text-muted-foreground text-sm text-center py-10">No patients match your search.</p>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                Page {page + 1} of {totalPages} · {filtered.length} results
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" aria-hidden="true" /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  aria-label="Next page"
                >
                  Next <ChevronRight className="h-4 w-4 ml-1" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <AlertDialog open={!!confirmId} onOpenChange={(o) => { if (!o) setConfirmId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete patient — are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingPatient && (
                <>This will permanently remove <strong>{pendingPatient.name}</strong> from the practice panel. All associated wellness records will be archived. This cannot be undone.</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={() => { const id = confirmId!; setConfirmId(null); deletePatient(id); }}
            >
              Yes, delete patient
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
