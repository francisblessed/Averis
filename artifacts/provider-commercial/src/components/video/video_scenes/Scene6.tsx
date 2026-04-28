import { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';

const Counter = ({ from, to, duration, isActive }: { from: number, to: number, duration: number, isActive: boolean }) => {
  const count = useMotionValue(from);
  const rounded = useTransform(count, (latest) => Math.round(latest));
  const [display, setDisplay] = useState(from);

  useEffect(() => {
    if (isActive) {
      const controls = animate(count, to, { duration: duration, ease: "easeOut" });
      return controls.stop;
    }
  }, [isActive, count, to, duration]);

  useEffect(() => {
    return rounded.on("change", (v) => setDisplay(v));
  }, [rounded]);

  return <span>${display.toLocaleString()}</span>;
};

export function Scene6() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000), // CPT accepts
      setTimeout(() => setPhase(3), 3500), // +90833 appears
      setTimeout(() => setPhase(4), 5500), // Uncaptured flag
      setTimeout(() => setPhase(5), 7500), // Counter starts
      setTimeout(() => setPhase(6), 10000), // Caption
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-brand-dark z-10"
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.8, ease: "circOut" }}
    >
      <div className="w-full max-w-5xl flex flex-col gap-8 items-center">
        
        {/* Main Panel */}
        <motion.div 
          className="w-full bg-[#1A2530] border border-white/10 p-10 rounded-3xl shadow-2xl relative"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={phase >= 1 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.8 }}
        >
          <div className="flex justify-between items-end mb-12 border-b border-white/10 pb-6">
            <div>
              <h2 className="text-3xl font-display font-bold text-brand-cream">Billing Intelligence</h2>
              <p className="text-brand-cream/50 mt-2">Patient A — Today's Visit</p>
            </div>
            
            {/* Primary CPT */}
            <motion.div 
              className={`flex items-center gap-4 px-6 py-3 rounded-xl border-2 transition-colors ${phase >= 2 ? 'bg-brand-teal/20 border-brand-teal' : 'bg-brand-dark border-white/20'}`}
            >
              <div>
                <span className="text-xs font-bold text-brand-cream/60 uppercase tracking-wider block mb-1">E&M Code</span>
                <span className="text-2xl font-display font-bold text-brand-cream">99214</span>
              </div>
              <motion.div 
                className={`w-8 h-8 rounded-full flex items-center justify-center text-brand-dark font-bold ${phase >= 2 ? 'bg-brand-teal' : 'bg-white/20'}`}
                initial={false}
                animate={phase >= 2 ? { scale: [1, 1.2, 1] } : {}}
              >
                {phase >= 2 && "✓"}
              </motion.div>
            </motion.div>
          </div>

          <div className="space-y-6">
            {/* Add-on Prompt */}
            <motion.div 
              className="bg-brand-gold/10 border border-brand-gold border-dashed p-6 rounded-xl flex justify-between items-center"
              initial={{ opacity: 0, x: -50 }}
              animate={phase >= 3 ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
            >
              <div className="flex gap-4 items-center">
                <div className="w-12 h-12 rounded bg-brand-gold text-brand-brown flex items-center justify-center font-display font-bold text-xl">+</div>
                <div>
                  <h4 className="text-brand-gold font-bold text-xl">90833 Suggested</h4>
                  <p className="text-brand-cream/80">Did you provide psychotherapy today?</p>
                </div>
              </div>
              <div className="bg-brand-gold text-brand-brown font-bold px-4 py-2 rounded-lg">
                Add $75
              </div>
            </motion.div>

            {/* Uncaptured Revenue Flag */}
            <motion.div 
              className="bg-brand-teal/10 border-l-4 border-brand-teal p-6 rounded-r-xl flex justify-between items-center"
              initial={{ opacity: 0, x: -50 }}
              animate={phase >= 4 ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
            >
              <div>
                <h4 className="text-brand-teal font-bold text-xl mb-1">CoCM Qualification (99484)</h4>
                <p className="text-brand-cream/80">3 patients qualify for collaborative care management this month.</p>
              </div>
              <div className="text-right">
                <span className="block text-brand-cream/60 text-sm">Uncaptured Revenue</span>
                <span className="text-brand-teal font-display font-bold text-2xl">+$165</span>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Counter Block */}
        <motion.div 
          className="text-center mt-4"
          initial={{ opacity: 0, y: 30 }}
          animate={phase >= 5 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8 }}
        >
          <p className="text-brand-cream/60 uppercase tracking-widest font-bold mb-2">This Month's Opportunity</p>
          <div className="text-[6vw] font-display font-black text-brand-gold leading-none">
            <Counter from={1420} to={2840} duration={2.5} isActive={phase >= 5} />
          </div>
        </motion.div>

      </div>

      <motion.div 
        className="absolute bottom-12 text-center"
        initial={{ opacity: 0 }}
        animate={phase >= 6 ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 1 }}
      >
        <p className="text-3xl font-display text-brand-cream font-light">
          Every visit. Every code. <span className="font-bold text-brand-gold">No revenue left behind.</span>
        </p>
      </motion.div>
    </motion.div>
  );
}
