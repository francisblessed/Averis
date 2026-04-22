import { useStore } from '@/lib/useStore';
import { Brain, Activity, Apple, Compass, Users } from 'lucide-react';
import { motion } from 'framer-motion';

const SECTIONS = [
  { key: 'clinicalGoals' as const, label: 'Clinical Goals', icon: Brain, theme: 'text-indigo-700 bg-indigo-50' },
  { key: 'movementPlan' as const, label: 'Movement Plan', icon: Activity, theme: 'text-emerald-700 bg-emerald-50' },
  { key: 'nutritionGoals' as const, label: 'Nutrition Goals', icon: Apple, theme: 'text-amber-700 bg-amber-50' },
  { key: 'spiritGrounding' as const, label: 'Spirit & Grounding', icon: Compass, theme: 'text-[#a44a32] bg-[#fbe9e1]' },
  { key: 'supportNetwork' as const, label: 'Support Network', icon: Users, theme: 'text-rose-700 bg-rose-50' },
];

export default function CarePlan() {
  const data = useStore();
  const me = data.patients[0];

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <header>
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Your Care Plan</div>
        <h1 className="font-serif text-4xl">A plan that grows with you.</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Built with {data.provider.name}. Updated at every visit.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-4">
        {SECTIONS.map(({ key, label, icon: Icon, theme }, i) => (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="rounded-2xl border border-border bg-card p-6"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${theme}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-serif text-xl">{label}</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{me.carePlan[key]}</p>
          </motion.div>
        ))}
      </div>

      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-sm">
        <div className="font-medium text-primary mb-1">A note from your care team</div>
        <p className="text-muted-foreground italic">
          This plan is a living document. If something on this page no longer fits — your schedule changed, a goal feels off, your support network shifted —
          let your provider know at your next visit. We update at least one part of your plan together every time we meet.
        </p>
      </div>
    </div>
  );
}
