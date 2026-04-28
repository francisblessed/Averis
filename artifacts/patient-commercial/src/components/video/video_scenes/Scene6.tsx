import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene6() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500), // Provider Card
      setTimeout(() => setPhase(3), 2500), // Rx Card
      setTimeout(() => setPhase(4), 3500), // Rx Details
      setTimeout(() => setPhase(5), 4500), // Follow up
      setTimeout(() => setPhase(6), 6000), // Caption
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center z-10"
      initial={{ opacity: 0, clipPath: 'circle(0% at 50% 50%)' }}
      animate={{ opacity: 1, clipPath: 'circle(150% at 50% 50%)' }}
      exit={{ opacity: 0, clipPath: 'circle(0% at 50% 50%)' }}
      transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Background graphic */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-[-1]">
        <svg className="absolute w-[100vw] h-[100vw] text-[#FDF6EC]/5 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="0.5" fill="none" />
          <circle cx="50" cy="50" r="30" stroke="currentColor" strokeWidth="0.5" fill="none" />
          <circle cx="50" cy="50" r="20" stroke="currentColor" strokeWidth="0.5" fill="none" />
          <path d="M10 50 h80 M50 10 v80" stroke="currentColor" strokeWidth="0.5" />
        </svg>
      </div>

      <div className="w-full max-w-5xl px-12 relative flex flex-col items-center">
        
        <motion.div
          className="bg-white/10 backdrop-blur-md p-6 rounded-2xl flex items-center gap-6 mb-10 w-3/4 border border-white/20 shadow-2xl"
          initial={{ opacity: 0, y: -40 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: -40 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
        >
          <div className="w-20 h-20 rounded-full bg-[#FDF6EC] flex items-center justify-center text-[#00897B] text-3xl font-display font-bold">
            DO
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-white mb-1">Dr. Osuagwu, MD FAPA</div>
            <div className="text-[#FDF6EC]/80 font-body uppercase tracking-widest text-sm font-bold bg-white/10 inline-block px-3 py-1 rounded-full">
              Wellness Rx Issued
            </div>
          </div>
        </motion.div>

        <motion.div
          className="bg-[#FDF6EC] w-full p-12 rounded-[2.5rem] shadow-2xl border-l-[16px] border-[#D4A017] relative overflow-hidden"
          initial={{ opacity: 0, y: 50, rotateX: -20 }}
          animate={phase >= 3 ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 0, y: 50, rotateX: -20 }}
          transition={{ type: "spring", stiffness: 150, damping: 20 }}
          style={{ perspective: "1000px" }}
        >
          {/* Rx watermark */}
          <div className="absolute -right-10 -bottom-10 text-[15rem] font-display font-black text-[#3D1F0A]/5 leading-none">
            Rx
          </div>

          <div className="grid grid-cols-3 gap-8 relative z-10">
            {[
              { label: "Domain", value: "Spirit", color: "#D4A017" },
              { label: "Service", value: "Yoga/Breathwork", color: "#00897B" },
              { label: "Valid", value: "90 days", color: "#3D1F0A" },
            ].map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -20 }}
                animate={phase >= 4 ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
              >
                <div className="text-[#5C3A21] font-body text-sm uppercase tracking-widest mb-2 font-bold">{item.label}</div>
                <div className="text-3xl font-display font-bold" style={{ color: item.color }}>{item.value}</div>
              </motion.div>
            ))}
          </div>

          <motion.div
            className="mt-12 pt-8 border-t border-[#5C3A21]/10 flex items-center gap-4 relative z-10"
            initial={{ opacity: 0, y: 20 }}
            animate={phase >= 5 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-12 h-12 rounded-full bg-[#00897B]/10 flex items-center justify-center">
              <svg className="w-6 h-6 text-[#00897B]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-[#3D1F0A] font-body text-xl font-bold">30-day follow-up scheduled</div>
          </motion.div>
        </motion.div>

        <motion.div
          className="absolute -bottom-[12vh] left-0 right-0 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 6 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8 }}
        >
          <p className="text-[2.2vw] font-display text-white italic drop-shadow-lg">
            Your care plan extends beyond the appointment
          </p>
        </motion.div>

      </div>
    </motion.div>
  );
}