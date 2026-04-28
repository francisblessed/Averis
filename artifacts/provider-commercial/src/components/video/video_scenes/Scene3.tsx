import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000), // Domains expand
      setTimeout(() => setPhase(3), 5000), // Pulse
      setTimeout(() => setPhase(4), 7000), // Timeline
      setTimeout(() => setPhase(5), 9000), // Caption
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const domains = [
    { name: "Mind", score: 72, focus: false },
    { name: "Body", score: 68, focus: false },
    { name: "Nutrition", score: 65, focus: false },
    { name: "Spirit", score: 38, focus: true },
    { name: "Community", score: 42, focus: true },
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-brand-brown overflow-hidden z-10"
      initial={{ opacity: 0, scale: 1.1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -50 }}
      transition={{ duration: 0.8, ease: "circOut" }}
    >
      <div className="w-full max-w-5xl mt-8">
        
        {/* Care Plan Form Container */}
        <motion.div 
          className="bg-brand-dark border border-brand-gold/30 rounded-2xl p-8 shadow-2xl relative"
          initial={{ opacity: 0, y: 50 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8 }}
        >
          <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-4">
            <h2 className="text-3xl font-display font-bold text-brand-cream">Care Plan Builder</h2>
            <span className="bg-brand-cream text-brand-brown px-4 py-1 rounded-full font-bold text-sm">90-Day Plan</span>
          </div>

          {/* Banner */}
          <motion.div 
            className="bg-brand-gold/20 border border-brand-gold/50 text-brand-cream p-4 rounded-xl mb-8 flex items-center gap-4"
            initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
            animate={phase >= 3 ? { opacity: 1, height: 'auto' } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-8 h-8 rounded-full bg-brand-gold flex items-center justify-center text-brand-brown font-bold shrink-0">!</div>
            <p className="font-medium text-lg">Based on scores — <span className="text-brand-gold font-bold">Spirit and Community</span> are priority focus areas</p>
          </motion.div>

          <div className="grid grid-cols-5 gap-4 mb-10">
            {domains.map((domain, i) => (
              <motion.div 
                key={domain.name}
                className={`rounded-xl p-4 border relative ${domain.focus ? 'bg-brand-gold/10 border-brand-gold' : 'bg-[#1A2530] border-white/10'}`}
                initial={{ opacity: 0, y: 20 }}
                animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: 0.5, delay: phase >= 2 ? i * 0.15 : 0 }}
              >
                {domain.focus && phase >= 3 && (
                  <motion.div 
                    className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-brand-gold border-2 border-brand-dark"
                    initial={{ scale: 0 }}
                    animate={{ scale: [1, 1.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                )}
                <p className="text-brand-cream/60 text-sm mb-2">{domain.name}</p>
                <p className={`text-3xl font-bold font-display ${domain.focus ? 'text-brand-gold' : 'text-brand-cream'}`}>{domain.score}</p>
                
                <motion.div 
                  className="mt-4 space-y-2"
                  initial={{ opacity: 0 }}
                  animate={phase >= 2 ? { opacity: 1 } : { opacity: 0 }}
                  transition={{ delay: 1 + i * 0.1 }}
                >
                  <div className="h-1.5 bg-white/10 rounded-full" />
                  <div className="h-1.5 bg-white/10 rounded-full w-3/4" />
                </motion.div>
              </motion.div>
            ))}
          </div>

          {/* Timeline Bar */}
          <motion.div 
            className="relative h-12 bg-[#1A2530] rounded-full overflow-hidden border border-white/10 flex items-center"
            initial={{ opacity: 0 }}
            animate={phase >= 4 ? { opacity: 1 } : { opacity: 0 }}
          >
            <motion.div 
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-brand-teal to-brand-gold"
              initial={{ width: 0 }}
              animate={phase >= 4 ? { width: '100%' } : { width: 0 }}
              transition={{ duration: 2, ease: "linear" }}
            />
            <div className="relative z-10 flex w-full justify-between px-8 text-sm font-bold text-brand-dark uppercase tracking-wider">
              <motion.span initial={{ opacity: 0 }} animate={phase >= 4 ? { opacity: 1 } : {}} transition={{ delay: 0.5 }}>Stabilize + Engage</motion.span>
              <motion.span initial={{ opacity: 0 }} animate={phase >= 4 ? { opacity: 1 } : {}} transition={{ delay: 1 }}>Build Routines</motion.span>
              <motion.span initial={{ opacity: 0 }} animate={phase >= 4 ? { opacity: 1 } : {}} transition={{ delay: 1.5 }}>Measure Outcomes</motion.span>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <motion.div 
        className="absolute bottom-12 bg-brand-cream px-8 py-4 rounded-full shadow-xl"
        initial={{ y: 50, opacity: 0 }}
        animate={phase >= 5 ? { y: 0, opacity: 1 } : { y: 50, opacity: 0 }}
        transition={{ duration: 0.8 }}
      >
        <p className="text-2xl font-display text-brand-brown font-bold">
          Build structured, measurable care plans
        </p>
      </motion.div>
    </motion.div>
  );
}
