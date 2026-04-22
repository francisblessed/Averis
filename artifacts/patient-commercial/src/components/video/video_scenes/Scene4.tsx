import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { sceneTransitions } from '../../../lib/video/animations';

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1000),
      setTimeout(() => setPhase(3), 1500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center bg-[#00B4A0]"
      {...sceneTransitions.slideUp}
    >
      <div className="absolute inset-0 overflow-hidden">
        <motion.div 
          className="absolute top-0 right-0 w-[800px] h-[800px] bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 5, repeat: Infinity }}
        />
      </div>

      <div className="relative z-10 text-center px-8 w-full max-w-4xl">
        <motion.h2
          className="text-4xl md:text-6xl font-bold font-display text-white leading-tight mb-12"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={phase >= 1 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          Accessible to Everyone.
        </motion.h2>

        <div className="flex flex-col md:flex-row justify-center items-stretch gap-6">
          <motion.div
            className="flex-1 bg-white p-10 rounded-2xl shadow-xl flex flex-col items-center justify-center"
            initial={{ opacity: 0, y: 40 }}
            animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
            <div className="text-[#0A1628] text-3xl font-bold font-display mb-4">All Insurances</div>
            <div className="text-[#64748B] text-lg font-body">Accepted seamlessly</div>
          </motion.div>

          <motion.div
            className="flex items-center justify-center text-white text-3xl font-bold font-display"
            initial={{ opacity: 0, scale: 0 }}
            animate={phase >= 3 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          >
            AND
          </motion.div>

          <motion.div
            className="flex-1 bg-[#0A1628] p-10 rounded-2xl shadow-xl flex flex-col items-center justify-center"
            initial={{ opacity: 0, y: 40 }}
            animate={phase >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
            <div className="text-white text-3xl font-bold font-display mb-4">Cash Payment</div>
            <div className="text-[#9CA3AF] text-lg font-body">Simple & transparent</div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}