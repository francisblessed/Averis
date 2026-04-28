import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2500),
      setTimeout(() => setPhase(3), 3500),
      setTimeout(() => setPhase(4), 4500),
      setTimeout(() => setPhase(5), 7000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const title = "KEL HEALTH & WELLNESS";

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.8 }}
    >
      <div className="relative text-center w-full px-20 flex flex-col items-center">
        <motion.div 
          className="flex justify-center overflow-hidden mb-6"
          initial={{ y: 20 }}
          animate={{ y: phase >= 2 ? -20 : 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 
            className="text-[4vw] font-display text-[#D4A017] tracking-widest uppercase flex space-x-2"
          >
            {title.split('').map((char, i) => (
              <motion.span 
                key={i} 
                className="inline-block"
                initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
                animate={phase >= 1 ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 20, filter: 'blur(10px)' }}
                transition={{ duration: 0.8, delay: i * 0.05 + 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                {char === ' ' ? '\u00A0' : char}
              </motion.span>
            ))}
          </h1>
        </motion.div>

        <div className="relative w-full flex justify-center mb-8 h-[2px]">
          {phase >= 3 && (
            <motion.div 
              className="absolute h-full bg-[#D4A017]"
              initial={{ width: "0%" }}
              animate={{ width: phase >= 5 ? "0%" : "30%" }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            />
          )}
        </div>

        <motion.div
          className="overflow-hidden"
          initial={{ height: 0, opacity: 0 }}
          animate={phase >= 2 ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-[2.5vw] font-display text-white italic text-[#FDF6EC]">
            Different Voices. One Standard of Care.
          </p>
        </motion.div>

        <motion.div
          className="absolute bottom-[-15vh]"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 4 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-[1.5vw] font-body text-[#D4A017] uppercase tracking-widest bg-[#3D1F0A]/50 px-6 py-2 rounded-full border border-[#D4A017]/30">
            Meet your Patient Dashboard
          </p>
        </motion.div>
      </div>

      {/* Floating particles */}
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-[#D4A017]"
          style={{
            left: `${Math.random() * 100}vw`,
            top: `${Math.random() * 100}vh`,
            opacity: Math.random() * 0.5 + 0.2
          }}
          animate={{
            y: [0, Math.random() * -100 - 50],
            x: [0, Math.random() * 50 - 25],
            opacity: [0, Math.random() * 0.5 + 0.2, 0],
            scale: [0, Math.random() + 0.5, 0]
          }}
          transition={{
            duration: Math.random() * 4 + 4,
            repeat: Infinity,
            delay: Math.random() * 4,
            ease: "linear"
          }}
        />
      ))}
    </motion.div>
  );
}