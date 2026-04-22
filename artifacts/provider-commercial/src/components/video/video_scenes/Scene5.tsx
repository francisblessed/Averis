import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { sceneTransitions } from '@/lib/video';

export function Scene5() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 2000),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center bg-[#0A1628]"
      {...sceneTransitions.morphExpand}
    >
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute inset-0 opacity-20 mix-blend-screen"
          style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/diverse-providers.jpg)`, backgroundSize: 'cover', backgroundPosition: 'center' }}
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628] via-[#0A1628]/80 to-[#0A1628]/40" />
      </div>

      <div className="relative z-10 text-center flex flex-col items-center">
        <motion.div
          className="flex items-center gap-4 mb-8"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={phase >= 1 ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          <div className="w-16 h-16 bg-gradient-to-br from-[#00B4A0] to-[#E87040] rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-xl">
            K
          </div>
          <span className="text-4xl font-display font-bold text-white tracking-tight">Kel Health</span>
        </motion.div>

        <motion.h1
          className="text-[4vw] font-display font-bold text-white mb-4"
          initial={{ y: 20, opacity: 0 }}
          animate={phase >= 2 ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }}
          transition={{ duration: 0.8, ease: 'circOut' }}
        >
          Join the Kel network.
        </motion.h1>

        <motion.div
          className="h-[1px] w-24 bg-[#00B4A0] my-6"
          initial={{ width: 0 }}
          animate={phase >= 3 ? { width: 96 } : { width: 0 }}
          transition={{ duration: 0.8, ease: 'easeInOut' }}
        />

        <motion.p
          className="text-[1.5vw] text-[#E87040] font-medium tracking-wide"
          initial={{ opacity: 0 }}
          animate={phase >= 3 ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 1, ease: 'circOut' }}
        >
          DIFFERENT VOICES. ONE STANDARD OF CARE.
        </motion.p>
      </div>
    </motion.div>
  );
}
