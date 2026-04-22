import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Stethoscope, Heart, ArrowRight } from 'lucide-react';
import { store } from '@/lib/store';

export default function Welcome() {
  const [, setLocation] = useLocation();
  const choose = (role: 'provider' | 'patient') => {
    store.setRole(role);
    setLocation(role === 'provider' ? '/provider' : '/patient');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-6 max-w-6xl mx-auto w-full flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-serif text-xl font-bold">
            K
          </div>
          <div className="leading-tight">
            <div className="font-serif text-lg font-semibold tracking-wide">KEL HEALTH</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">& Wellness</div>
          </div>
        </div>
        <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground hidden sm:block">
          Psychiatry · Therapy · Wellness
        </div>
      </header>

      <main className="flex-1 flex items-center px-6 py-12">
        <div className="max-w-6xl mx-auto w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center mb-14"
          >
            <div className="inline-block text-xs uppercase tracking-[0.3em] text-primary font-medium mb-4">
              Welcome to Kel
            </div>
            <h1 className="font-serif text-5xl md:text-6xl font-medium leading-tight mb-5 max-w-3xl mx-auto">
              Care that sees your <em className="text-primary">whole self.</em>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto italic">
              Different Voices. One Standard of Care.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            {[
              {
                role: 'patient' as const,
                icon: Heart,
                title: "I'm a Patient",
                tag: 'Begin your wellness journey',
                desc: 'View your 5-domain Wellness Map, your Care Plan, your Wellness Prescriptions, and book your next visit.',
                tone: 'bg-primary text-primary-foreground',
                accent: 'group-hover:translate-x-1',
              },
              {
                role: 'provider' as const,
                icon: Stethoscope,
                title: "I'm a Provider",
                tag: 'Deliver the Kel experience',
                desc: 'Access your patients, run guided Kel sessions, issue Wellness Rx, and apply the Cultural Lens.',
                tone: 'bg-foreground text-background',
                accent: 'group-hover:translate-x-1',
              },
            ].map((c, i) => {
              const Icon = c.icon;
              return (
                <motion.button
                  key={c.role}
                  onClick={() => choose(c.role)}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.1, duration: 0.6 }}
                  whileHover={{ y: -4 }}
                  className="group text-left rounded-3xl border border-border bg-card overflow-hidden shadow-sm hover:shadow-lg transition-all"
                >
                  <div className={`p-7 ${c.tone}`}>
                    <Icon className="w-9 h-9 mb-4 opacity-90" />
                    <div className="text-xs uppercase tracking-[0.25em] opacity-70 mb-2">{c.tag}</div>
                    <div className="font-serif text-3xl font-medium">{c.title}</div>
                  </div>
                  <div className="p-7">
                    <p className="text-sm text-muted-foreground leading-relaxed mb-5">{c.desc}</p>
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                      Continue
                      <ArrowRight className={`w-4 h-4 transition-transform ${c.accent}`} />
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="text-center mt-14"
          >
            <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
              At Kel, your cultural background, language, lived experience, and identity are not just acknowledged.
              They are treated as <em>clinical information</em> that shapes how we care for you.
            </p>
          </motion.div>
        </div>
      </main>

      <footer className="px-6 py-6 text-center text-xs text-muted-foreground">
        © KEL HEALTH & WELLNESS MED CORP · 2026 · <Link href="/patient/about" className="underline-offset-2 hover:underline">Contact</Link>
      </footer>
    </div>
  );
}
