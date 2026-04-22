import { useState } from 'react';
import { Link, useParams, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, AlertCircle, Sparkles } from 'lucide-react';
import { useStore } from '@/lib/useStore';
import { store, CHECKIN_QUESTIONS, DOMAIN_LABELS, type DomainKey, type WellnessScores } from '@/lib/store';
import { DOMAIN_ICON, DOMAIN_THEME, scoreColor } from '@/lib/domain';
import { useToast } from '@/hooks/use-toast';

const KEYS: DomainKey[] = ['mind', 'body', 'nutrition', 'community', 'spirit'];
const STEPS = [
  { label: 'Wellness Check-In', minutes: '0–5 min' },
  { label: 'Clinical Work', minutes: '5–40 min' },
  { label: 'Care Plan + Rx', minutes: '40–47 min' },
  { label: 'Close & Community', minutes: '47–50 min' },
];

export default function SessionFlow() {
  const params = useParams();
  const data = useStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const patient = data.patients.find((p) => p.id === params.id);

  const [step, setStep] = useState(0);
  const [scores, setScores] = useState<WellnessScores>(patient?.scores ?? { mind: 60, body: 60, nutrition: 60, spirit: 60, community: 60 });
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [carePlanUpdates, setCarePlanUpdates] = useState('');
  const [communityConnection, setCommunityConnection] = useState('');

  if (!patient) return <div className="p-10 text-center text-muted-foreground">Patient not found.</div>;

  const lowDomains = (Object.keys(scores) as DomainKey[]).filter((k) => scores[k] < 60);

  const finish = () => {
    store.addSession(patient.id, {
      date: new Date().toISOString(),
      checkInScores: scores,
      clinicalNotes,
      carePlanUpdates,
      communityConnection,
    });
    toast({ title: 'Session complete', description: 'Care Plan updated. Wellness Map refreshed.' });
    setLocation(`/provider/patients/${patient.id}`);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <Link href={`/provider/patients/${patient.id}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to {patient.name}
      </Link>

      <header className="mb-8">
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Kel Session Flow</div>
        <h1 className="font-serif text-3xl">Session with {patient.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">Every visit. Every provider. Every time.</p>
      </header>

      <ol className="grid grid-cols-4 gap-2 mb-8">
        {STEPS.map((s, i) => (
          <li key={i} className="text-center">
            <div className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium mb-1.5 transition-colors ${
              i < step ? 'bg-primary text-primary-foreground' :
              i === step ? 'bg-primary/15 text-primary ring-2 ring-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {i < step ? <Check className="w-4 h-4" /> : i + 1}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.minutes}</div>
            <div className="text-xs font-medium mt-0.5">{s.label}</div>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl mb-1">Kel Wellness Check-In</h2>
                <p className="text-sm text-muted-foreground">One brief question per domain. Set the whole session in the context of the patient's full life.</p>
              </div>
              {KEYS.map((k) => {
                const Icon = DOMAIN_ICON[k];
                const theme = DOMAIN_THEME[k];
                const sc = scoreColor(scores[k]);
                return (
                  <div key={k} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center ${theme.bg} ${theme.fg}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="flex-1">
                        <div className="font-medium text-sm">{DOMAIN_LABELS[k]}</div>
                        <div className="text-xs text-muted-foreground">"{CHECKIN_QUESTIONS[k]}"</div>
                      </div>
                      <div className={`text-base font-semibold tabular-nums ${sc.text}`}>{scores[k]}%</div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={scores[k]}
                      onChange={(e) => setScores({ ...scores, [k]: Number(e.target.value) })}
                      className="w-full accent-primary"
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground"><span>Needs support</span><span>Building</span><span>Thriving</span></div>
                  </div>
                );
              })}
              {lowDomains.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-900">
                    <div className="font-medium mb-0.5">Wellness Rx suggested</div>
                    {lowDomains.map((d) => DOMAIN_LABELS[d]).join(', ')} below 60%. Per Kel standard, issue a Wellness Rx in step 3.
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl mb-1">Core clinical work</h2>
                <p className="text-sm text-muted-foreground">Therapy, medication management, evaluation, or NP care. The framework deepens — never replaces — clinical rigor.</p>
              </div>
              <textarea
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                rows={10}
                placeholder="Clinical notes for this session..."
                className="w-full rounded-md border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl mb-1">Care Plan update + Wellness Rx</h2>
                <p className="text-sm text-muted-foreground">Update at least one domain. Issue a Wellness Rx if any score below 60%.</p>
              </div>
              <textarea
                value={carePlanUpdates}
                onChange={(e) => setCarePlanUpdates(e.target.value)}
                rows={6}
                placeholder="Care Plan changes (e.g. updated movement plan, new spirit grounding ritual)..."
                className="w-full rounded-md border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Link
                href={`/provider/patients/${patient.id}/wellness-rx`}
                className="inline-flex items-center gap-2 rounded-full border border-primary text-primary px-4 py-2 text-sm font-medium hover:bg-primary/5"
              >
                <Sparkles className="w-4 h-4" /> Open Wellness Rx form
              </Link>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl mb-1">Close + community connection</h2>
                <p className="text-sm text-muted-foreground">End every session by connecting the patient to something beyond the appointment.</p>
              </div>
              <input
                value={communityConnection}
                onChange={(e) => setCommunityConnection(e.target.value)}
                placeholder={`e.g., "Black women's wellness circle next Saturday at 10am"`}
                className="w-full rounded-md border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 text-sm">
                <div className="font-medium text-primary mb-1">Ready to complete</div>
                <div className="text-muted-foreground">Submitting will refresh the Wellness Map, write a Care Plan note, and log the session.</div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-between mt-6">
        <button
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="rounded-full border border-border px-5 py-2 text-sm disabled:opacity-50 hover:bg-muted"
        >
          Back
        </button>
        {step < STEPS.length - 1 ? (
          <button
            onClick={() => setStep((s) => s + 1)}
            className="rounded-full bg-primary text-primary-foreground px-6 py-2 text-sm font-medium hover:opacity-90 inline-flex items-center gap-2"
          >
            Next <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={finish}
            className="rounded-full bg-primary text-primary-foreground px-6 py-2 text-sm font-medium hover:opacity-90 inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" /> Complete session
          </button>
        )}
      </div>
    </div>
  );
}
