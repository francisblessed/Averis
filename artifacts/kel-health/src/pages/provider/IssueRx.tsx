import { useState } from 'react';
import { Link, useParams, useLocation } from 'wouter';
import { ArrowLeft, Sparkles, Quote } from 'lucide-react';
import { useStore } from '@/lib/useStore';
import { store, DOMAIN_SERVICES } from '@/lib/store';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/lib/domain';

export default function IssueRx() {
  const params = useParams();
  const data = useStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const patient = data.patients.find((p) => p.id === params.id);

  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [rationale, setRationale] = useState('');

  if (!patient) return <div className="p-10 text-center">Patient not found.</div>;

  const toggle = (domain: string, service: string) => {
    setSelected((s) => {
      const list = s[domain] ?? [];
      const next = list.includes(service) ? list.filter((x) => x !== service) : [...list, service];
      const updated = { ...s, [domain]: next };
      if (next.length === 0) delete updated[domain];
      return updated;
    });
  };

  const issuedDate = new Date();
  const followUp = new Date(Date.now() + 30 * 86400000);
  const expires = new Date(Date.now() + 90 * 86400000);

  const flatServices = Object.values(selected).flat();
  const flatDomains = Object.keys(selected);

  const submit = () => {
    if (flatServices.length === 0) {
      toast({ title: 'Select at least one service', variant: 'destructive' });
      return;
    }
    if (!rationale.trim()) {
      toast({ title: 'Add a clinical rationale', variant: 'destructive' });
      return;
    }
    store.addWellnessRx(patient.id, {
      issuedDate: issuedDate.toISOString(),
      expiresDate: expires.toISOString(),
      followUpDate: followUp.toISOString(),
      domains: flatDomains,
      services: flatServices,
      rationale: rationale.trim(),
    });
    toast({ title: 'Wellness Rx issued', description: '30-day follow-up flagged in the Care Plan.' });
    setLocation(`/provider/patients/${patient.id}`);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <Link href={`/provider/patients/${patient.id}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to {patient.name}
      </Link>

      <header className="mb-8">
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Wellness Prescription</div>
        <h1 className="font-serif text-3xl">Issue Wellness Rx for {patient.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">A formal clinical referral — not a pamphlet.</p>
      </header>

      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 mb-6 flex gap-3">
        <Quote className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <p className="text-sm italic text-foreground">
          "I'm giving you something called a Kel Wellness Prescription. Think of it like a clinical referral —
          but for your whole health. I'm officially recommending these wellness supports as part of your care.
          At your 30-day check-in we'll review how it's going."
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-card p-6 mb-6">
        <h2 className="font-serif text-xl mb-4">Select services</h2>
        <div className="space-y-5">
          {Object.entries(DOMAIN_SERVICES).map(([domain, services]) => (
            <div key={domain}>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{domain}</div>
              <div className="flex flex-wrap gap-2">
                {services.map((s) => {
                  const on = selected[domain]?.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggle(domain, s)}
                      className={`rounded-full px-3.5 py-2 text-sm border transition-all ${
                        on
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background border-border hover:border-primary text-foreground'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 mb-6">
        <h2 className="font-serif text-xl mb-2">Clinical rationale</h2>
        <p className="text-xs text-muted-foreground mb-3">Brief note for the patient's chart and care team.</p>
        <textarea
          value={rationale}
          onChange={(e) => setRationale(e.target.value)}
          rows={5}
          placeholder="e.g. Spirit domain at 38%. Cultural and faith-aligned grounding to reinforce SSRI titration."
          className="w-full rounded-md border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </section>

      <section className="rounded-2xl border border-border bg-muted/30 p-5 mb-6 grid sm:grid-cols-3 gap-4 text-sm">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Issued</div>
          <div className="font-medium">{formatDate(issuedDate.toISOString())}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">30-day check-in</div>
          <div className="font-medium">{formatDate(followUp.toISOString())}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Expires (90 days)</div>
          <div className="font-medium">{formatDate(expires.toISOString())}</div>
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <Link
          href={`/provider/patients/${patient.id}`}
          className="rounded-full border border-border px-5 py-2.5 text-sm hover:bg-muted"
        >
          Cancel
        </Link>
        <button
          onClick={submit}
          className="rounded-full bg-primary text-primary-foreground px-6 py-2.5 text-sm font-medium hover:opacity-90 inline-flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" /> Sign &amp; issue
        </button>
      </div>
    </div>
  );
}
