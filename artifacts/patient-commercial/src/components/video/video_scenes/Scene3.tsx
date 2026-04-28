import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1000), // Card slide in
      setTimeout(() => setPhase(3), 1500), // Header
      setTimeout(() => setPhase(4), 2000), // Verse type start
      setTimeout(() => setPhase(5), 4500), // Pills
      setTimeout(() => setPhase(6), 5500), // Caption
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const verse = "I can do all things through Christ who strengthens me. — Philippians 4:13";

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center z-10"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -50 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="w-full max-w-4xl px-8 relative">
        <motion.div
          className="bg-white rounded-3xl p-12 shadow-2xl border border-[#F5EAE0] relative overflow-hidden"
          initial={{ y: 100, opacity: 0, rotateX: 20 }}
          animate={phase >= 2 ? { y: 0, opacity: 1, rotateX: 0 } : { y: 100, opacity: 0, rotateX: 20 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          style={{ perspective: "1000px" }}
        >
          {/* Card background decoration */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-[#FDF6EC] rounded-full opacity-50" />
          
          <motion.div
            className="flex items-center gap-4 mb-8 relative z-10"
            initial={{ opacity: 0, x: -20 }}
            animate={phase >= 3 ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-10 h-10 rounded-full bg-[#D4A017]/20 flex items-center justify-center">
              <svg className="w-5 h-5 text-[#D4A017]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>
            <h3 className="text-2xl font-body font-bold text-[#D4A017] uppercase tracking-widest">Today's Verse</h3>
          </motion.div>

          <div className="min-h-[160px] relative z-10">
            <h2 className="text-[3vw] leading-tight font-display text-[#3D1F0A] italic">
              {verse.split('').map((char, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={phase >= 4 ? { opacity: 1 } : { opacity: 0 }}
                  transition={{ duration: 0.1, delay: i * 0.03 }}
                >
                  {char}
                </motion.span>
              ))}
            </h2>
          </div>

          <div className="flex gap-4 mt-10 relative z-10">
            {['Save', 'Share', 'Reflect'].map((action, i) => (
              <motion.div
                key={action}
                className="px-6 py-3 rounded-full border-2 border-[#D4A017] text-[#D4A017] font-body font-bold text-xl flex items-center gap-2"
                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                animate={phase >= 5 ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.8, y: 20 }}
                transition={{ type: "spring", stiffness: 300, damping: 20, delay: i * 0.1 }}
              >
                {action}
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="absolute -bottom-24 left-0 right-0 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 6 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8 }}
        >
          <p className="text-[2vw] font-body text-[#5C3A21] bg-[#FDF6EC]/80 backdrop-blur inline-block px-8 py-3 rounded-full border border-[#D4A017]/20">
            Personalized daily content for your faith tradition
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}