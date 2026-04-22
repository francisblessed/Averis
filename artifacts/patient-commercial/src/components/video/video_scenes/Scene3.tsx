import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { sceneTransitions } from '../../../lib/video/animations';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 200),
      setTimeout(() => setPhase(2), 800),
      setTimeout(() => setPhase(3), 1600),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center bg-[#0A1628]"
      {...sceneTransitions.clipCircle}
    >
      <motion.div
        className="absolute inset-0 opacity-50 mix-blend-luminosity"
        style={{
          backgroundImage: `url(${import.meta.env.BASE_URL}images/community.jpg)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 30%'
        }}
        initial={{ scale: 1.1, opacity: 0 }}
        animate={{ scale: 1, opacity: 0.5 }}
        transition={{ duration: 4, ease: 'easeOut' }}
      />
      <div className="absolute inset-0 bg-[#0A1628]/60" />

      <div className="relative z-10 text-center px-8 w-full max-w-5xl">
        <motion.div
          className="inline-block px-6 py-2 rounded-full bg-[#E87040]/20 text-[#E87040] font-bold tracking-widest text-sm uppercase mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.6 }}
        >
          Culturally Affirming Care
        </motion.div>

        <motion.h2
          className="text-5xl md:text-7xl font-bold font-display text-white leading-tight mb-8"
          initial={{ opacity: 0, y: 30 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          Different Voices.<br />
          <span className="text-[#00B4A0]">One Standard of Care.</span>
        </motion.h2>
      </div>
    </motion.div>
  );
}