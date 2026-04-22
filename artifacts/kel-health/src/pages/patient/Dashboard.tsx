import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, Sparkles, ClipboardList, Quote } from 'lucide-react';
import { useStore } from '@/lib/useStore';
import { WellnessRadar } from '@/components/WellnessRadar';
import { DomainBars } from '@/components/DomainBars';
import { formatDate, formatRelative } from '@/lib/domain';

export default function PatientDashboard() {
  const data = useStore();
  const me = data.patients[0];
  const activeRx = me.wellnessRx[0];

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Welcome back</div>
        <h1 className="font-serif text-4xl">Hello, {me.name.split(' ')[0]}.</h1>
        <p className="text-muted-foreground mt-1">Here's how your wellness is looking today.</p>
      </motion.header>

      <section className="grid lg:grid-cols-3 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2 rounded-2xl border border-border bg-card p-6"
        >
          <div className="flex items-start justify-between mb-2">
            <div>
              <h2 className="font-serif text-xl">Your Wellness Map</h2>
              <p className="text-xs text-muted-foreground">Five domains. Updated {formatRelative(me.scoresUpdatedAt)}.</p>
            </div>
            <Link href="/patient/wellness-map" className="text-sm text-primary hover:underline flex items-center gap-1">
              Explore <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <WellnessRadar scores={me.scores} height={260} />
            <DomainBars scores={me.scores} compact />
          </div>
        </motion.div>

        <div className="space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl border border-primary/20 bg-primary/5 p-6"
          >
            <Quote className="w-5 h-5 text-primary mb-2" />
            <p className="font-serif text-lg leading-snug">
              Care that sees your whole self.
            </p>
            <p className="text-xs text-muted-foreground mt-2 italic">Different Voices. One Standard of Care.</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-border bg-card p-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-primary" />
              <h3 className="font-serif text-lg">Next visit</h3>
            </div>
            <div className="text-sm font-medium">{me.nextAppointment ? formatDate(me.nextAppointment) : 'Not scheduled'}</div>
            <div className="text-xs text-muted-foreground mt-1">with {data.provider.name} · Telehealth</div>
            <Link
              href="/patient/book"
              className="mt-4 inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              {me.nextAppointment ? 'Reschedule' : 'Book now'} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-2xl border border-border bg-card p-6"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <h3 className="font-serif text-lg">Active Wellness Rx</h3>
            </div>
            <Link href="/patient/wellness-rx" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          {activeRx ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {activeRx.domains.map((d) => (
                  <span key={d} className="text-[11px] rounded-full bg-primary/10 text-primary px-2 py-0.5 font-medium">{d}</span>
                ))}
              </div>
              <div className="font-medium">{activeRx.services.join(' · ')}</div>
              <p className="text-sm text-muted-foreground italic">"{activeRx.rationale}"</p>
              <div className="text-xs text-muted-foreground">30-day check-in {formatDate(activeRx.followUpDate)}</div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground italic py-4">No active prescriptions right now.</div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl border border-border bg-card p-6"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-primary" />
              <h3 className="font-serif text-lg">Care Plan highlights</h3>
            </div>
            <Link href="/patient/care-plan" className="text-xs text-primary hover:underline">Open plan</Link>
          </div>
          <ul className="space-y-2.5 text-sm">
            <li><span className="font-medium">Movement:</span> <span className="text-muted-foreground">{me.carePlan.movementPlan}</span></li>
            <li><span className="font-medium">Spirit:</span> <span className="text-muted-foreground">{me.carePlan.spiritGrounding}</span></li>
            <li><span className="font-medium">Support:</span> <span className="text-muted-foreground">{me.carePlan.supportNetwork}</span></li>
          </ul>
        </motion.div>
      </section>
    </div>
  );
}
