import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { sceneTransitions } from '../../../lib/video/animations';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 800),
      setTimeout(() => setPhase(3), 1300),
      setTimeout(() => setPhase(4), 1800),
      setTimeout(() => setPhase(5), 2300),
      setTimeout(() => setPhase(6), 2800),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const domains = [
    { name: "Mind", color: "#00B4A0" },
    { name: "Body", color: "#E87040" },
    { name: "Nutrition", color: "#00B4A0" },
    { name: "Spirit", color: "#E87040" },
    { name: "Community", color: "#00B4A0" }
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center bg-[#F9FAFB]"
      {...sceneTransitions.slideLeft}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[#00B4A0]/10 blur-3xl"
          animate={{ scale: [1, 1.2, 1], x: [0, -50, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div 
          className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-[#E87040]/10 blur-3xl"
          animate={{ scale: [1, 1.5, 1], x: [0, 50, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-4xl px-8 flex flex-col md:flex-row items-center gap-12">
        <div className="flex-1">
          <motion.h2 
            className="text-4xl md:text-6xl font-bold font-display text-[#0A1628] leading-tight"
            initial={{ opacity: 0, x: -30 }}
            animate={phase >= 1 ? { opacity: 1, x: 0 } : { opacity: 0, x: -30 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            A 5-Domain <br/>Approach to Wellness
          </motion.h2>
        </div>

        <div className="flex-1 flex flex-col gap-4 w-full">
          {domains.map((domain, idx) => (
            <motion.div
              key={domain.name}
              className="flex items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100"
              initial={{ opacity: 0, x: 50 }}
              animate={phase >= idx + 2 ? { opacity: 1, x: 0 } : { opacity: 0, x: 50 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${domain.color}20`, color: domain.color }}>
                <span className="font-bold font-display text-lg">{idx + 1}</span>
              </div>
              <span className="text-2xl font-bold text-[#0A1628] font-display">{domain.name}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}