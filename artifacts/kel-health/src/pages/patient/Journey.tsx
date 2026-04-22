import { useStore } from '@/lib/useStore';
import { motion } from 'framer-motion';
import { CheckCircle2, Sparkles, ClipboardList, Calendar } from 'lucide-react';
import { formatDate } from '@/lib/domain';

export default function Journey() {
  const data = useStore();
  const me = data.patients[0];

  type Event = { date: string; kind: 'session' | 'rx' | 'plan' | 'visit'; title: string; body?: string };
  const events: Event[] = [];

  me.sessions.forEach((s) => {
    events.push({ date: s.date, kind: 'session', title: 'Visit with your provider', body: s.communityConnection ? `Community: ${s.communityConnection}` : undefined });
  });
  me.wellnessRx.forEach((rx) => {
    events.push({ date: rx.issuedDate, kind: 'rx', title: 'Wellness Rx issued', body: rx.services.join(' · ') });
  });
  if (me.nextAppointment) events.push({ date: me.nextAppointment, kind: 'visit', title: 'Upcoming visit' });
  events.push({ date: me.scoresUpdatedAt, kind: 'plan', title: 'Wellness Map updated', body: 'Five-domain check-in refreshed with your provider.' });

  events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const ICONS = { session: CheckCircle2, rx: Sparkles, plan: ClipboardList, visit: Calendar };
  const COLOR = {
    session: 'bg-emerald-100 text-emerald-700',
    rx: 'bg-primary/10 text-primary',
    plan: 'bg-indigo-100 text-indigo-700',
    visit: 'bg-amber-100 text-amber-700',
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <header>
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Your Journey</div>
        <h1 className="font-serif text-4xl">Every step of your care.</h1>
        <p className="text-muted-foreground mt-2">A timeline of your care at Kel.</p>
      </header>

      <ol className="relative border-l-2 border-border ml-4 space-y-6 pl-8">
        {events.map((e, i) => {
          const Icon = ICONS[e.kind];
          const future = new Date(e.date).getTime() > Date.now();
          return (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="relative"
            >
              <span className={`absolute -left-[44px] w-8 h-8 rounded-full flex items-center justify-center border-2 border-background ${COLOR[e.kind]}`}>
                <Icon className="w-4 h-4" />
              </span>
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-medium">{e.title}</h3>
                  {future && <span className="text-[10px] uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">Upcoming</span>}
                </div>
                <div className="text-xs text-muted-foreground">{formatDate(e.date)}</div>
                {e.body && <p className="text-sm text-muted-foreground mt-2">{e.body}</p>}
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
