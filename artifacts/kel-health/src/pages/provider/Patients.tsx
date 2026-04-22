import { useState } from 'react';
import { Link } from 'wouter';
import { Search, ArrowRight } from 'lucide-react';
import { useStore } from '@/lib/useStore';
import { DomainChips } from '@/components/DomainBars';
import { formatRelative } from '@/lib/domain';

export default function Patients() {
  const data = useStore();
  const [q, setQ] = useState('');
  const filtered = data.patients.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <header>
        <h1 className="font-serif text-4xl">Patients</h1>
        <p className="text-muted-foreground mt-1">{data.patients.length} active in your panel</p>
      </header>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search patients by name..."
          className="w-full rounded-full border border-border bg-card pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <Link
            key={p.id}
            href={`/provider/patients/${p.id}`}
            className="group rounded-2xl border border-border bg-card p-5 hover:shadow-md transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium">
                {p.name.split(' ').map((n) => n[0]).join('')}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.age} · {p.pronouns}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
            </div>

            <div className="space-y-2 text-xs text-muted-foreground mb-4">
              <div><span className="text-foreground font-medium">Languages:</span> {p.languages.join(', ')}</div>
              <div><span className="text-foreground font-medium">Insurance:</span> {p.insurance}</div>
              <div><span className="text-foreground font-medium">Last visit:</span> {formatRelative(p.lastVisit)}</div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Wellness Map</div>
              <DomainChips scores={p.scores} />
            </div>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">No patients found.</div>
      )}
    </div>
  );
}
