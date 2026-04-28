import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene7() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500), // Lines
      setTimeout(() => setPhase(3), 2500), // Lines 2
      setTimeout(() => setPhase(4), 3500), // Lines 3
      setTimeout(() => setPhase(5), 4500), // Accent line
      setTimeout(() => setPhase(6), 5500), // URL
      setTimeout(() => setPhase(7), 6500), // Ticker
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const insurances = ["Aetna", "Cigna", "United HC", "Medicare", "Oscar", "Beacon", "Aetna", "Cigna", "United HC"];

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <div className="flex-1 flex flex-col items-center justify-center w-full px-12 text-center relative z-10">
        
        <motion.h1
          className="text-[5vw] font-display text-[#D4A017] font-black tracking-wider uppercase mb-12"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={phase >= 1 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
          transition={{ duration: 1, ease: "easeOut" }}
        >
          Kel Health & Wellness
        </motion.h1>

        <div className="flex flex-col gap-6 mb-16 h-[25vh]">
          {[
            { text: "Psychiatry. Therapy. Wellness.", phase: 2 },
            { text: "All in one place.", phase: 3 },
            { text: "Culturally matched to you.", phase: 4 },
          ].map((line, i) => (
            <motion.div
              key={i}
              className="text-[3vw] font-display text-white italic"
              initial={{ opacity: 0, y: 20 }}
              animate={phase >= line.phase ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              {line.text}
            </motion.div>
          ))}
        </div>

        <motion.div
          className="w-32 h-1 bg-[#D4A017] rounded-full mb-16"
          initial={{ scaleX: 0 }}
          animate={phase >= 5 ? { scaleX: 1, opacity: [0.5, 1, 0.5] } : { scaleX: 0 }}
          transition={{ 
            scaleX: { duration: 0.8, ease: "easeOut" },
            opacity: { duration: 2, repeat: Infinity, ease: "easeInOut", delay: 0.8 }
          }}
          style={{ originX: 0.5 }}
        />

        <motion.div
          className="text-[2.5vw] font-body text-[#FDF6EC] font-bold tracking-widest uppercase border border-[#D4A017]/30 px-8 py-3 rounded-full bg-[#3D1F0A]/50"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 6 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8 }}
        >
          kelhealthandwellness.com
        </motion.div>

      </div>

      {/* Insurance Ticker */}
      <motion.div
        className="w-full bg-[#FDF6EC] py-6 border-t border-[#D4A017]/30 overflow-hidden relative z-10"
        initial={{ y: "100%" }}
        animate={phase >= 7 ? { y: 0 } : { y: "100%" }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="flex whitespace-nowrap">
          <motion.div
            className="flex gap-16 px-8 items-center text-[#3D1F0A] font-body font-bold text-2xl tracking-wider uppercase opacity-70"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          >
            {insurances.map((ins, i) => (
              <div key={i} className="flex items-center gap-16">
                <span>{ins}</span>
                {i < insurances.length - 1 && <span className="w-2 h-2 rounded-full bg-[#D4A017]" />}
              </div>
            ))}
          </motion.div>
        </div>
      </motion.div>

      {/* Floating particles */}
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={`p-${i}`}
          className="absolute w-1.5 h-1.5 rounded-full bg-[#D4A017]"
          style={{
            left: `${Math.random() * 100}vw`,
            top: `${Math.random() * 100}vh`,
            opacity: Math.random() * 0.5 + 0.1
          }}
          animate={{
            y: [0, Math.random() * -100 - 50],
            opacity: [0, Math.random() * 0.5 + 0.1, 0],
          }}
          transition={{
            duration: Math.random() * 5 + 5,
            repeat: Infinity,
            delay: Math.random() * 5,
            ease: "linear"
          }}
        />
      ))}
    </motion.div>
  );
}