import { motion } from 'framer-motion';
import { DOMAIN_LABELS, type WellnessScores, type DomainKey } from '@/lib/store';
import { DOMAIN_ICON, DOMAIN_THEME, scoreColor } from '@/lib/domain';

const KEYS: DomainKey[] = ['mind', 'body', 'nutrition', 'spirit', 'community'];

export const DomainBars = ({ scores, compact = false }: { scores: WellnessScores; compact?: boolean }) => {
  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-4'}>
      {KEYS.map((k, idx) => {
        const Icon = DOMAIN_ICON[k];
        const theme = DOMAIN_THEME[k];
        const sc = scoreColor(scores[k]);
        return (
          <div key={k}>
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className={`inline-flex w-7 h-7 items-center justify-center rounded-full ${theme.bg} ${theme.fg}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className={compact ? 'text-sm font-medium' : 'font-medium'}>{DOMAIN_LABELS[k]}</span>
              </div>
              <span className={`text-sm font-semibold ${sc.text}`}>{scores[k]}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${scores[k]}%` }}
                transition={{ delay: idx * 0.06, duration: 0.6, ease: 'easeOut' }}
                className={`h-full ${sc.bar}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const DomainChips = ({ scores }: { scores: WellnessScores }) => (
  <div className="flex flex-wrap gap-1.5">
    {KEYS.map((k) => {
      const Icon = DOMAIN_ICON[k];
      const theme = DOMAIN_THEME[k];
      const sc = scoreColor(scores[k]);
      return (
        <span
          key={k}
          className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${theme.bg} ${theme.fg}`}
          title={`${DOMAIN_LABELS[k]} · ${scores[k]}%`}
        >
          <Icon className="w-3 h-3" />
          <span className={sc.text}>{scores[k]}</span>
        </span>
      );
    })}
  </div>
);
