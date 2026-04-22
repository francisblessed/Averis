import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fmtRelative } from "@/lib/domain";
import { Search, ArrowRight, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

const PAGE_SIZE = 10;

export default function ProviderPatients() {
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    setLoading(true);
    api("/patients")
      .then(setPatients)
      .finally(() => setLoading(false));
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

  const handleSearch = (val: string) => {
    setQ(val);
    setPage(0);
  };

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-navy">My Patients</h1>
          <p className="text-muted-foreground mt-1">
            {loading ? "Loading…" : `${filtered.length} of ${patients.length} patient${patients.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            value={q}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name, identity, or language…"
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading patients…
        </div>
      ) : (
        <>
          <div className="grid gap-2.5">
            {paged.map((p) => {
              const last = p.latestCheckin?.visitDate;
              const overdue = !last || (Date.now() - new Date(last).getTime()) / 86400000 > 28;
              return (
                <Link key={p.id} href={`/patients/${p.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="h-11 w-11 rounded-full bg-teal/10 text-[hsl(var(--teal))] flex items-center justify-center font-semibold text-sm shrink-0">
                        {p.name?.split(" ").map((s: string) => s[0]).join("").slice(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-navy">{p.name}</span>
                          {p.pronouns && (
                            <span className="text-xs text-muted-foreground">{p.pronouns}</span>
                          )}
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
                        {p.activeRxCount > 0 && (
                          <Badge variant="secondary" className="bg-spirit/10 text-spirit text-xs">
                            {p.activeRxCount} Rx
                          </Badge>
                        )}
                        {overdue && (
                          <Badge variant="secondary" className="bg-destructive/10 text-destructive text-xs">
                            Review due
                          </Badge>
                        )}
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </CardContent>
                  </Card>
                </Link>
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
                >
                  <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                >
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
