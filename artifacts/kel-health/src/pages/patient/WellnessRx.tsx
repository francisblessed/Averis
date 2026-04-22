import { useStore } from '@/lib/useStore';
import { Sparkles, Calendar, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDate } from '@/lib/domain';

export default function PatientWellnessRx() {
  const data = useStore();
  const me = data.patients[0];

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <header>
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">My Wellness Prescriptions</div>
        <h1 className="font-serif text-4xl">Care, prescribed.</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Like any prescription — but for your whole self. These services are part of your treatment, not extras.
        </p>
      </header>

      {me.wellnessRx.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <Sparkles className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">You don't have any active prescriptions right now.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {me.wellnessRx.map((rx, i) => (
            <motion.article
              key={rx.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="rounded-2xl border border-border bg-card overflow-hidden"
            >
              <div className="bg-primary text-primary-foreground px-6 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span className="font-medium text-sm">Kel Wellness Prescription</span>
                </div>
                <span className="text-xs opacity-80">Issued {formatDate(rx.issuedDate)}</span>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {rx.domains.map((d) => (
                    <span key={d} className="text-[11px] rounded-full bg-primary/10 text-primary px-2.5 py-0.5 font-medium">{d}</span>
                  ))}
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Recommended care</div>
                  <div className="font-serif text-xl">{rx.services.join(' · ')}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Why this is part of your care</div>
                  <p className="text-sm text-foreground italic leading-relaxed">"{rx.rationale}"</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-border text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">30-day check-in:</span>
                    <span className="font-medium">{formatDate(rx.followUpDate)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">Expires:</span>
                    <span className="font-medium">{formatDate(rx.expiresDate)}</span>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
