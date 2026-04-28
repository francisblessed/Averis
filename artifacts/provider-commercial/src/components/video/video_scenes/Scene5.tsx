import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene5() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000), // Form entries stagger
      setTimeout(() => setPhase(3), 4000), // Rx Card generates
      setTimeout(() => setPhase(4), 5500), // Arrow to partner
      setTimeout(() => setPhase(5), 7000), // Notification
      setTimeout(() => setPhase(6), 8500), // Caption
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-brand-dark overflow-hidden z-10"
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, scale: 1.1 }}
      transition={{ duration: 0.8, ease: "circOut" }}
    >
      {/* Background Accent */}
      <motion.div 
        className="absolute w-[120vw] h-[100vh] bg-brand-teal/20 -skew-x-12 translate-x-20"
        initial={{ x: '100%' }}
        animate={{ x: '10%' }}
        transition={{ duration: 10, ease: "linear" }}
      />

      <div className="w-full max-w-6xl grid grid-cols-2 gap-16 relative z-10">
        
        {/* Left: Rx Form */}
        <motion.div 
          className="bg-[#1A2530] border border-white/10 rounded-2xl p-8 shadow-2xl"
          initial={{ opacity: 0, y: 50 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl font-display font-bold text-brand-cream mb-8">Issue Wellness Rx</h2>
          
          <div className="space-y-6">
            <motion.div className="space-y-2" initial={{ opacity: 0, x: -20 }} animate={phase >= 2 ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.1 }}>
              <label className="text-brand-teal text-sm font-bold uppercase tracking-wider">Domain</label>
              <div className="bg-brand-dark border border-brand-teal/50 p-3 rounded-lg text-brand-cream">Spirit</div>
            </motion.div>
            
            <motion.div className="space-y-2" initial={{ opacity: 0, x: -20 }} animate={phase >= 2 ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.3 }}>
              <label className="text-brand-teal text-sm font-bold uppercase tracking-wider">Service Needed</label>
              <div className="bg-brand-dark border border-brand-teal/50 p-3 rounded-lg text-brand-cream">Yoga / Breathwork</div>
            </motion.div>

            <motion.div className="space-y-2" initial={{ opacity: 0, x: -20 }} animate={phase >= 2 ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.5 }}>
              <label className="text-brand-teal text-sm font-bold uppercase tracking-wider">Data Shared</label>
              <div className="bg-brand-dark border border-brand-teal/50 p-3 rounded-lg text-brand-cream flex justify-between">
                <span>Goals Only (No clinical notes)</span>
                <span className="text-brand-gold">✓</span>
              </div>
            </motion.div>

            <motion.div className="space-y-2" initial={{ opacity: 0, x: -20 }} animate={phase >= 2 ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.7 }}>
              <div className="flex items-center gap-3 bg-brand-gold/10 border border-brand-gold/30 p-3 rounded-lg">
                <div className="w-5 h-5 rounded bg-brand-gold flex items-center justify-center text-brand-dark font-bold text-xs">✓</div>
                <span className="text-brand-cream">Patient Consent Confirmed</span>
              </div>
            </motion.div>

            <motion.div 
              className="w-full bg-brand-teal text-brand-dark text-center font-bold py-4 rounded-lg text-xl mt-4"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={phase >= 2 ? { opacity: 1, scale: 1 } : {}}
              transition={{ delay: 1 }}
            >
              Generate Rx
            </motion.div>
          </div>
        </motion.div>

        {/* Right: Rx Card & Partner */}
        <div className="relative flex items-center">
          <motion.div 
            className="w-full bg-brand-cream rounded-2xl p-8 border-4 border-brand-teal shadow-[0_0_40px_rgba(0,137,123,0.3)] relative z-20"
            initial={{ opacity: 0, scale: 0.8, x: -50 }}
            animate={phase >= 3 ? { opacity: 1, scale: 1, x: 0 } : { opacity: 0, scale: 0.8, x: -50 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
          >
            <div className="absolute -top-6 -right-6 w-16 h-16 bg-brand-teal rounded-full flex items-center justify-center shadow-lg border-4 border-brand-dark">
              <span className="text-brand-cream font-bold text-xl">Kel</span>
            </div>
            
            <div className="border-b-2 border-brand-dark/10 pb-4 mb-4">
              <h3 className="text-brand-brown text-3xl font-display font-black uppercase">Wellness Rx</h3>
              <p className="text-brand-brown/60 text-sm font-bold tracking-wider">OFFICIAL REFERRAL</p>
            </div>
            
            <div className="space-y-4 text-brand-brown">
              <p><strong>Patient:</strong> A***</p>
              <p><strong>Referred For:</strong> Yoga / Breathwork</p>
              <p><strong>Clinical Goal:</strong> Anxiety reduction, somatic regulation</p>
              <p><strong>Provider:</strong> Dr. Osuagwu, PMHNP</p>
            </div>

            <div className="mt-8 pt-4 border-t border-brand-dark/10">
              <img src={`${import.meta.env.BASE_URL}images/ai-nodes.png`} alt="Signature" className="h-8 opacity-40 mix-blend-multiply" />
            </div>
          </motion.div>

          {/* Animated Arrow */}
          <motion.div 
            className="absolute right-[-60px] top-1/2 w-32 h-2 bg-brand-teal origin-left"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={phase >= 4 ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="absolute right-0 top-1/2 -mt-3 w-6 h-6 border-t-4 border-r-4 border-brand-teal rotate-45" />
          </motion.div>

          {/* Marketplace Notification */}
          <motion.div 
            className="absolute -right-32 bottom-20 bg-[#1A2530] border border-brand-teal p-4 rounded-xl shadow-2xl flex items-center gap-4 min-w-[300px]"
            initial={{ opacity: 0, y: 30, x: 50 }}
            animate={phase >= 5 ? { opacity: 1, y: 0, x: 0 } : { opacity: 0, y: 30, x: 50 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <div className="w-12 h-12 bg-brand-teal/20 rounded-full flex items-center justify-center shrink-0">
              <span className="text-brand-teal text-2xl">🔔</span>
            </div>
            <div>
              <p className="text-brand-cream text-sm">Marketplace Partner</p>
              <p className="text-brand-teal font-bold text-sm">New Wellness Rx referral from Dr. Osuagwu</p>
            </div>
          </motion.div>
        </div>
      </div>

      <motion.div 
        className="absolute bottom-10 bg-brand-teal text-brand-dark px-10 py-4 rounded-full shadow-2xl font-bold text-2xl"
        initial={{ y: 50, opacity: 0 }}
        animate={phase >= 6 ? { y: 0, opacity: 1 } : { y: 50, opacity: 0 }}
        transition={{ duration: 0.8 }}
      >
        Formal clinical referrals — not just suggestions
      </motion.div>
    </motion.div>
  );
}
