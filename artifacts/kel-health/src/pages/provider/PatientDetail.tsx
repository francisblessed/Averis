import { useState } from 'react';
import { Link, useParams } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowLeft, Play, Sparkles, Edit3, Save, X, FileText, Brain, Activity, Apple, Compass, Users } from 'lucide-react';
import { useStore } from '@/lib/useStore';
import { store, type CarePlan } from '@/lib/store';
import { WellnessRadar } from '@/components/WellnessRadar';
import { DomainBars } from '@/components/DomainBars';
import { formatDate, formatRelative } from '@/lib/domain';

const PLAN_FIELDS: { key: keyof CarePlan; label: string; icon: any; theme: string }[] = [
  { key: 'clinicalGoals', label: 'Clinical Goals', icon: Brain, theme: 'text-indigo-700 bg-indigo-50' },
  { key: 'movementPlan', label: 'Movement Plan', icon: Activity, theme: 'text-emerald-700 bg-emerald-50' },
  { key: 'nutritionGoals', label: 'Nutrition Goals', icon: Apple, theme: 'text-amber-700 bg-amber-50' },
  { key: 'spiritGrounding', label: 'Spirit & Grounding', icon: Compass, theme: 'text-[#a44a32] bg-[#fbe9e1]' },
  { key: 'supportNetwork', label: 'Support Network', icon: Users, theme: 'text-rose-700 bg-rose-50' },
];

export default function PatientDetail() {
  const params = useParams();
  const data = useStore();
  const patient = data.patients.find((p) => p.id === params.id);
  const [editing, setEditing] = useState<keyof CarePlan | null>(null);
  const [draft, setDraft] = useState('');

  if (!patient) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="text-muted-foreground">Patient not found.</div>
        <Link href="/provider/patients" className="text-primary hover:underline mt-4 inline-block">Back to patients</Link>
      </div>
    );
  }

  const startEdit = (key: keyof CarePlan) => {
    setEditing(key);
    setDraft(patient.carePlan[key]);
  };
  const saveEdit = () => {
    if (!editing) return;
    store.updatePatient(patient.id, (p) => ({ ...p, carePlan: { ...p.carePlan, [editing]: draft } }));
    setEditing(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <Link href="/provider/patients" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" /> All patients
      </Link>

      <header className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium text-xl">
            {patient.name.split(' ').map((n) => n[0]).join('')}
          </div>
          <div>
            <h1 className="font-serif text-3xl">{patient.name}</h1>
            <div className="text-sm text-muted-foreground mt-1">
              {patient.age} · {patient.pronouns} · {patient.languages.join(', ')} · {patient.insurance}
            </div>
            {patient.culturalContext && (
              <div className="mt-3 max-w-xl rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm text-amber-900">
                <span className="font-medium">Cultural context: </span>{patient.culturalContext}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/provider/patients/${patient.id}/wellness-rx`}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm hover:bg-muted"
          >
            <Sparkles className="w-4 h-4" /> Issue Wellness Rx
          </Link>
          <Link
            href={`/provider/patients/${patient.id}/session`}
            className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2 text-sm font-medium hover:opacity-90"
          >
            <Play className="w-4 h-4" /> Start Kel session
          </Link>
        </div>
      </header>

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-serif text-xl">5-Domain Wellness Map</h2>
            <span className="text-xs text-muted-foreground">Updated {formatRelative(patient.scoresUpdatedAt)}</span>
          </div>
          <WellnessRadar scores={patient.scores} />
        </div>
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-serif text-xl mb-4">Domain scores</h2>
          <DomainBars scores={patient.scores} />
        </div>
      </section>

      <section>
        <h2 className="font-serif text-2xl mb-4">Kel Care Plan</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {PLAN_FIELDS.map(({ key, label, icon: Icon, theme }) => {
            const isEditing = editing === key;
            return (
              <motion.div
                key={key}
                layout
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center ${theme}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <h3 className="font-medium">{label}</h3>
                  </div>
                  {!isEditing ? (
                    <button onClick={() => startEdit(key)} className="text-xs text-muted-foreground hover:text-primary inline-flex items-center gap-1">
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                  ) : (
                    <div className="flex gap-1">
                      <button onClick={saveEdit} className="text-xs rounded-md bg-primary text-primary-foreground px-2 py-1 inline-flex items-center gap-1">
                        <Save className="w-3 h-3" /> Save
                      </button>
                      <button onClick={() => setEditing(null)} className="text-xs rounded-md border border-border px-2 py-1 inline-flex items-center gap-1">
                        <X className="w-3 h-3" /> Cancel
                      </button>
                    </div>
                  )}
                </div>
                {isEditing ? (
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={4}
                    autoFocus
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground leading-relaxed">{patient.carePlan[key]}</p>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl">Active Wellness Rx</h2>
            <Link
              href={`/provider/patients/${patient.id}/wellness-rx`}
              className="text-xs text-primary hover:underline"
            >
              + Issue new
            </Link>
          </div>
          {patient.wellnessRx.length === 0 ? (
            <div className="text-sm text-muted-foreground italic py-6">No active prescriptions.</div>
          ) : (
            <ul className="space-y-3">
              {patient.wellnessRx.map((rx) => (
                <li key={rx.id} className="rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {rx.domains.map((d) => (
                      <span key={d} className="text-[11px] rounded-full bg-primary/10 text-primary px-2 py-0.5 font-medium">{d}</span>
                    ))}
                  </div>
                  <div className="font-medium text-sm">{rx.services.join(' · ')}</div>
                  <p className="text-xs text-muted-foreground mt-1">{rx.rationale}</p>
                  <div className="text-xs text-muted-foreground mt-2 flex flex-wrap gap-x-4">
                    <span>Issued {formatDate(rx.issuedDate)}</span>
                    <span>30-day check-in {formatDate(rx.followUpDate)}</span>
                    <span>Expires {formatDate(rx.expiresDate)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-4 h-4 text-primary" />
            <h2 className="font-serif text-xl">Session history</h2>
          </div>
          {patient.sessions.length === 0 ? (
            <div className="text-sm text-muted-foreground italic py-6">No sessions recorded yet. Start a Kel session to begin.</div>
          ) : (
            <ul className="space-y-3">
              {patient.sessions.map((s) => (
                <li key={s.id} className="rounded-lg border border-border p-4 text-sm">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium">{formatDate(s.date)}</span>
                    <span className="text-xs text-muted-foreground">{formatRelative(s.date)}</span>
                  </div>
                  {s.clinicalNotes && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{s.clinicalNotes}</p>}
                  {s.communityConnection && (
                    <div className="text-xs text-primary mt-1">Community connection: {s.communityConnection}</div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
