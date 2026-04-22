import { useStore } from '@/lib/useStore';
import { store, ONBOARDING_ITEMS, type OnboardingState } from '@/lib/store';
import { Check, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';

const SECTIONS: { key: keyof OnboardingState; label: string; sub: string }[] = [
  { key: 'beforeFirst', label: 'Before your first patient', sub: 'Required pre-launch' },
  { key: 'firstTwoWeeks', label: 'First two weeks', sub: 'Hands-on orientation' },
  { key: 'ongoing', label: 'Ongoing', sub: 'Every Kel provider, every quarter' },
];

export default function Onboarding() {
  const data = useStore();
  const all = SECTIONS.flatMap((s) => ONBOARDING_ITEMS[s.key].map((label) => ({ section: s.key, label })));
  const completed = all.filter((it) => data.onboarding[it.section]?.[it.label]).length;
  const pct = Math.round((completed / all.length) * 100);

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <header>
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Provider Onboarding</div>
        <h1 className="font-serif text-4xl">Becoming a Kel provider.</h1>
        <p className="text-muted-foreground mt-2">Self-paced. Required.</p>
      </header>

      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium">Your progress</span>
          <span className="text-sm font-semibold text-primary">{completed} / {all.length} · {pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6 }}
            className="h-full bg-primary"
          />
        </div>
      </div>

      {SECTIONS.map((section, si) => (
        <section key={section.key} className="space-y-3">
          <div>
            <h2 className="font-serif text-2xl">{section.label}</h2>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{section.sub}</p>
          </div>
          <ul className="space-y-2">
            {ONBOARDING_ITEMS[section.key].map((label, i) => {
              const done = !!data.onboarding[section.key]?.[label];
              return (
                <li key={label}>
                  <button
                    onClick={() => store.toggleOnboarding(section.key, label)}
                    className={`w-full text-left rounded-xl border p-4 transition-all flex items-start gap-4 ${
                      done ? 'border-primary/30 bg-primary/5' : 'border-border bg-card hover:bg-muted/50'
                    }`}
                  >
                    <div className={`shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center transition-colors ${
                      done ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                    }`}>
                      {done && <Check className="w-4 h-4" />}
                    </div>
                    <div className="flex-1">
                      <div className={`font-medium ${done ? 'line-through text-muted-foreground' : ''}`}>{label}</div>
                    </div>
                    <div className="text-xs text-muted-foreground tabular-nums">{String(si * 10 + i + 1).padStart(2, '0')}</div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <div className="rounded-2xl border border-border bg-muted/30 p-5 flex items-start gap-3">
        <BookOpen className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <p className="text-sm text-muted-foreground">
          The full Provider Guide and Holistic Care Preset documents live in your provider library.
          Reach out to <span className="text-foreground font-medium">info@kelhealthandwellness.com</span> for live training questions.
        </p>
      </div>
    </div>
  );
}
