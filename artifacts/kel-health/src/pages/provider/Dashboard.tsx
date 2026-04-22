import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowRight, TrendingUp, Activity, ClipboardCheck, Calendar } from 'lucide-react';
import { useStore } from '@/lib/useStore';
import { DomainChips } from '@/components/DomainBars';
import { formatRelative } from '@/lib/domain';
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts';

const Metric = ({ label, value, target = 100, icon: Icon, hint }: any) => {
  const data = [{ name: label, value }];
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="font-serif text-3xl mt-1">{value}%</div>
          <div className="text-xs text-muted-foreground mt-0.5">Target {target}%</div>
        </div>
        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center">
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="h-16">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart innerRadius="70%" outerRadius="100%" data={data} startAngle={180} endAngle={0}>
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar dataKey="value" fill="hsl(var(--primary))" cornerRadius={8} background={{ fill: 'hsl(var(--muted))' }} />
          </RadialBarChart>
        </ResponsiveContainer>
      </div>
      <div className="text-[11px] text-muted-foreground -mt-1">{hint}</div>
    </motion.div>
  );
};

export default function ProviderDashboard() {
  const data = useStore();
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const lowestDomain = (p: any) => {
    const entries = Object.entries(p.scores) as [string, number][];
    entries.sort((a, b) => a[1] - b[1]);
    return entries[0];
  };

  const activity = [
    { who: 'Maya Reyes', what: 'Wellness Rx issued: Mindfulness/Spiritual Care', when: '2 days ago' },
    { who: 'James Thompson', what: '30-day check-in scheduled', when: '4 days ago' },
    { who: 'Elena Kim', what: 'Care Plan updated — Spirit goals', when: '1 week ago' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <header>
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">{today}</div>
        <h1 className="font-serif text-4xl">Welcome back, Dr. {data.provider.name.split(' ').slice(-1)[0]}.</h1>
        <p className="text-muted-foreground mt-1.5">
          {data.patients.length} patients in your care · Holistic Care Preset active
        </p>
      </header>

      <section>
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Compliance · This month</div>
        <div className="grid sm:grid-cols-3 gap-4">
          <Metric label="Care Plan Update Rate" value={94} icon={ClipboardCheck} hint="At least one domain updated per visit" />
          <Metric label="Wellness Rx Rate" value={88} icon={Activity} hint="Domains <60% receiving Wellness Rx" />
          <Metric label="Rx Follow-Up Rate" value={96} icon={TrendingUp} hint="Reviewed at 30-day check-in" />
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between mb-3">
          <div>
            <h2 className="font-serif text-2xl">Today's patients</h2>
            <p className="text-sm text-muted-foreground">Begin a Kel session — every visit. Every patient. Every time.</p>
          </div>
          <Link href="/provider/patients" className="text-sm text-primary hover:underline flex items-center gap-1">
            All patients <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="space-y-3">
          {data.patients.map((p, i) => {
            const [domain, score] = lowestDomain(p);
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-xl border border-border bg-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium">
                      {p.name.split(' ').map((n) => n[0]).join('')}
                    </div>
                    <div>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.age} · {p.pronouns} · last visit {formatRelative(p.lastVisit)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2">
                    <DomainChips scores={p.scores} />
                  </div>
                </div>
                <div className="flex flex-col items-start sm:items-end gap-2">
                  {score < 60 && (
                    <div className="text-[11px] text-amber-700 bg-amber-50 px-2 py-1 rounded-full">
                      {domain[0].toUpperCase() + domain.slice(1)} needs support · {score}%
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Link
                      href={`/provider/patients/${p.id}`}
                      className="text-sm rounded-full border border-border px-3 py-1.5 hover:bg-muted"
                    >
                      View
                    </Link>
                    <Link
                      href={`/provider/patients/${p.id}/session`}
                      className="text-sm rounded-full bg-primary text-primary-foreground px-3 py-1.5 hover:opacity-90 flex items-center gap-1"
                    >
                      Start session <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-primary" />
            <h3 className="font-serif text-lg">Recent activity</h3>
          </div>
          <ul className="space-y-3">
            {activity.map((a, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                <div className="flex-1">
                  <span className="font-medium">{a.who}</span>{' '}
                  <span className="text-muted-foreground">{a.what}</span>
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">{a.when}</div>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-border bg-primary/5 p-6">
          <div className="text-xs uppercase tracking-wider text-primary mb-2">The Kel Standard</div>
          <p className="font-serif text-xl leading-snug mb-4">
            "Patients don't have a therapy experience. They have a Kel experience."
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>· Update at least one Care Plan domain at every visit</li>
            <li>· Issue a Wellness Rx for any domain below 60%</li>
            <li>· Apply the Cultural Lens — no exceptions</li>
          </ul>
          <Link href="/provider/cultural-lens" className="inline-flex items-center gap-1 mt-4 text-sm text-primary hover:underline">
            Open the Cultural Lens reference <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
