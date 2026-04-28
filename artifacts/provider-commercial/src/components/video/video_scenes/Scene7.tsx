import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene7() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000), // Prop 1
      setTimeout(() => setPhase(3), 3000), // Prop 2
      setTimeout(() => setPhase(4), 4000), // Prop 3
      setTimeout(() => setPhase(5), 6000), // Pricing
      setTimeout(() => setPhase(6), 8000), // URLs
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-brand-brown z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <div className="w-full max-w-4xl text-center flex flex-col items-center">
        
        <motion.div 
          className="w-24 h-24 mb-8 bg-brand-gold rounded-3xl flex items-center justify-center shadow-2xl"
          initial={{ scale: 0, rotate: -45 }}
          animate={phase >= 1 ? { scale: 1, rotate: 0 } : { scale: 0, rotate: -45 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
        >
          <span className="text-brand-brown font-display font-black text-5xl">K</span>
        </motion.div>

        <motion.h1 
          className="text-[5vw] font-display font-bold text-brand-cream leading-tight mb-16"
          initial={{ opacity: 0, y: 30 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8 }}
        >
          Join the Kel <span className="text-brand-gold">Provider Network</span>
        </motion.h1>

        <div className="flex flex-col gap-6 items-center mb-16 w-full max-w-2xl text-left">
          <motion.div 
            className="flex items-center gap-6 w-full bg-brand-dark/40 p-4 rounded-xl border border-brand-gold/20"
            initial={{ opacity: 0, x: -50 }}
            animate={phase >= 2 ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <div className="w-12 h-12 bg-brand-gold text-brand-brown rounded-full flex items-center justify-center text-2xl">✓</div>
            <span className="text-2xl text-brand-cream">Verified badge on your profile</span>
          </motion.div>

          <motion.div 
            className="flex items-center gap-6 w-full bg-brand-dark/40 p-4 rounded-xl border border-brand-teal/20"
            initial={{ opacity: 0, x: -50 }}
            animate={phase >= 3 ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <div className="w-12 h-12 bg-brand-teal text-brand-dark rounded-full flex items-center justify-center text-2xl">✓</div>
            <span className="text-2xl text-brand-cream">Receive Wellness Rx referrals</span>
          </motion.div>

          <motion.div 
            className="flex items-center gap-6 w-full bg-brand-dark/40 p-4 rounded-xl border border-purple-500/20"
            initial={{ opacity: 0, x: -50 }}
            animate={phase >= 4 ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <div className="w-12 h-12 bg-purple-500 text-white rounded-full flex items-center justify-center text-2xl">✦</div>
            <span className="text-2xl text-brand-cream">Access AI clinical tools</span>
          </motion.div>
        </div>

        <motion.div
          className="text-3xl text-brand-cream mb-12"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={phase >= 5 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
        >
          From <span className="text-[4vw] font-bold text-brand-gold font-display">$49</span> / month
        </motion.div>

        <motion.div
          className="flex flex-col items-center gap-4 text-brand-cream/60 text-xl font-mono"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 6 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 1 }}
        >
          <span className="text-brand-cream">kelhealthandwellness.com</span>
          <span>@kelhealthandwellnessmedcorp</span>
        </motion.div>

      </div>
    </motion.div>
  );
}
