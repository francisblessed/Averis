import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "@/components/ui/sonner";

export default function AdminProviders() {
  const [providers, setProviders] = useState<any[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const pendingProvider = providers.find((p) => p.id === confirmId);

  useEffect(() => { api("/providers").then(setProviders); }, []);

  const removeProvider = async (id: string) => {
    setRemoving(id);
    await new Promise((r) => setTimeout(r, 600));
    setProviders((prev) => prev.filter((p) => p.id !== id));
    setRemoving(null);
    toast.success("Provider removed from practice.", { style: { background: "#00B4A0", color: "#fff" } });
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">Providers</h1>
        <p className="text-muted-foreground mt-1">{providers.length} clinicians on staff.</p>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {providers.map((p) => (
          <Card key={p.id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-navy text-lg">{p.name}</div>
                  <div className="text-sm text-muted-foreground">{p.credentials}</div>
                  <div className="text-xs text-muted-foreground">{p.email}</div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmId(p.id)}
                  disabled={removing === p.id}
                  aria-label={`Remove ${p.name} from practice`}
                  className="shrink-0 h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  {removing === p.id
                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                </Button>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5">Languages</div>
                <div className="flex flex-wrap gap-1.5">
                  {p.languages?.map((l: string) => (
                    <Badge key={l} variant="secondary" className="bg-teal/10 text-teal hover:bg-teal/15">{l}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5">Cultural background</div>
                <div className="flex flex-wrap gap-1.5">
                  {p.culturalBackgrounds?.map((b: string) => (
                    <Badge key={b} variant="outline">{b}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5">Specializations</div>
                <div className="flex flex-wrap gap-1.5">
                  {p.specializations?.map((s: string) => (
                    <Badge key={s} variant="outline">{s}</Badge>
                  ))}
                </div>
              </div>
              {p.bio && <p className="text-sm text-muted-foreground">{p.bio}</p>}
              <div className="pt-2 border-t flex items-center justify-between">
                <div className="text-xs text-muted-foreground">Active panel</div>
                <div className="text-2xl font-bold text-teal tabular-nums">{p.patientCount}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <AlertDialog open={!!confirmId} onOpenChange={(o) => { if (!o) setConfirmId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove provider — are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingProvider && (
                <>
                  This will remove <strong>{pendingProvider.name}</strong> ({pendingProvider.credentials}) from your practice.
                  Their patient assignments will need to be reassigned. This cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={() => { const id = confirmId!; setConfirmId(null); removeProvider(id); }}
            >
              Yes, remove provider
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
