import { useStore } from '@/lib/useStore';
import { WellnessRadar } from '@/components/WellnessRadar';
import { DOMAIN_LABELS, DOMAIN_DESCRIPTIONS, type DomainKey } from '@/lib/store';
import { DOMAIN_ICON, DOMAIN_THEME, scoreColor } from '@/lib/domain';
import { motion } from 'framer-motion';
import { formatRelative } from '@/lib/domain';

const KEYS: DomainKey[] = ['mind', 'body', 'nutrition', 'spirit', 'community'];

export default function WellnessMap() {
  const data = useStore();
  const me = data.patients[0];

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <header>
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Your Wellness Map</div>
        <h1 className="font-serif text-4xl">Five domains. One whole you.</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Updated {formatRelative(me.scoresUpdatedAt)}. Each domain is one part of your whole health — none stands alone.
        </p>
      </header>

      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <WellnessRadar scores={me.scores} height={380} />
      </div>

      <section className="space-y-4">
        {KEYS.map((k, i) => {
          const Icon = DOMAIN_ICON[k];
          const theme = DOMAIN_THEME[k];
          const sc = scoreColor(me.scores[k]);
          return (
            <motion.div
              key={k}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="rounded-2xl border border-border bg-card p-5 sm:p-6 flex flex-col sm:flex-row gap-5"
            >
              <div className={`shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center ${theme.bg} ${theme.fg}`}>
                <Icon className="w-7 h-7" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-serif text-2xl">{DOMAIN_LABELS[k]}</h3>
                  <span className={`text-2xl font-semibold tabular-nums ${sc.text}`}>{me.scores[k]}%</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{DOMAIN_DESCRIPTIONS[k].body}</p>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${me.scores[k]}%` }}
                    transition={{ delay: i * 0.08 + 0.2, duration: 0.6 }}
                    className={`h-full ${sc.bar}`}
                  />
                </div>
                <div className="text-xs text-muted-foreground mt-1.5">
                  {me.scores[k] < 40 ? 'Needs support — your provider may write a Wellness Rx.' :
                   me.scores[k] < 60 ? 'Building — small daily steps make a difference.' :
                   me.scores[k] < 80 ? 'Strong — keep what\'s working.' :
                   'Thriving — celebrate this.'}
                </div>
              </div>
            </motion.div>
          );
        })}
      </section>
    </div>
  );
}
