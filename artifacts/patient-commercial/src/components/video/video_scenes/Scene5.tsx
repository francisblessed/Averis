import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { sceneTransitions } from '../../../lib/video/animations';

export function Scene5() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center bg-[#F9FAFB]"
      {...sceneTransitions.fadeBlur}
    >
      <div className="relative z-10 text-center px-8 w-full max-w-3xl flex flex-col items-center">
        
        <motion.div
          className="w-32 h-32 mb-8 bg-[#0A1628] rounded-2xl flex items-center justify-center shadow-lg overflow-hidden relative"
          initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
          animate={phase >= 1 ? { opacity: 1, scale: 1, rotate: 0 } : { opacity: 0, scale: 0.5, rotate: -10 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        >
          <div className="text-[#00B4A0] text-5xl font-black font-display">K</div>
          <div className="absolute top-0 left-0 w-full h-2 bg-[#E87040]" />
        </motion.div>

        <motion.h1
          className="text-5xl md:text-7xl font-bold font-display text-[#0A1628] mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          Kel Health<br/>& Wellness
        </motion.h1>

        <motion.div
          className="flex items-center gap-4 text-[#E87040] text-2xl font-bold font-display"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.6 }}
        >
          <span>Warm</span>
          <span className="w-2 h-2 rounded-full bg-[#00B4A0]" />
          <span>Hopeful</span>
          <span className="w-2 h-2 rounded-full bg-[#00B4A0]" />
          <span>Human</span>
        </motion.div>
      </div>
    </motion.div>
  );
}