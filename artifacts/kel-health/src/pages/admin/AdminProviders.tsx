import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminProviders() {
  const [providers, setProviders] = useState<any[]>([]);
  useEffect(() => { api("/providers").then(setProviders); }, []);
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
              <div>
                <div className="font-semibold text-navy text-lg">{p.name}</div>
                <div className="text-sm text-muted-foreground">{p.credentials}</div>
                <div className="text-xs text-muted-foreground">{p.email}</div>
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
    </div>
  );
}
