import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { sceneTransitions } from '@/lib/video';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 2500),
      setTimeout(() => setPhase(4), 3800),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-[#0A1628] overflow-hidden"
      {...sceneTransitions.clipCircle}
    >
      <div className="absolute inset-0 grid grid-cols-2">
        {/* Left Side: Patient */}
        <motion.div
          className="relative h-full w-full"
          initial={{ x: '-10%', opacity: 0 }}
          animate={{ x: '0%', opacity: 1 }}
          transition={{ duration: 1.2, ease: 'circOut' }}
        >
          <img
            src={`${import.meta.env.BASE_URL}images/patient-match.jpg`}
            alt="Patient"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#0A1628]/60 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1628]/80 to-transparent" />
        </motion.div>

        {/* Right Side: Provider */}
        <motion.div
          className="relative h-full w-full"
          initial={{ x: '10%', opacity: 0 }}
          animate={{ x: '0%', opacity: 1 }}
          transition={{ duration: 1.2, ease: 'circOut', delay: 0.2 }}
        >
          <img
            src={`${import.meta.env.BASE_URL}images/diverse-providers.jpg`}
            alt="Provider"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#0A1628]/60 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-l from-[#0A1628]/80 to-transparent" />
        </motion.div>
      </div>

      {/* The Match Line */}
      <motion.div
        className="absolute top-1/2 left-0 w-full h-[2px] bg-[#E87040]"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={phase >= 1 ? { scaleX: 1, opacity: 0.8 } : { scaleX: 0, opacity: 0 }}
        transition={{ duration: 1.5, ease: 'easeInOut' }}
        style={{ transformOrigin: 'center' }}
      />
      
      {/* Central Connect Node */}
      <motion.div
        className="absolute top-1/2 left-1/2 w-8 h-8 -mt-4 -ml-4 bg-[#00B4A0] rounded-full border-4 border-[#0A1628] shadow-[0_0_30px_rgba(0,180,160,0.8)]"
        initial={{ scale: 0, opacity: 0 }}
        animate={phase >= 2 ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
      />
      
      <motion.div
        className="absolute top-1/2 left-1/2 w-24 h-24 -mt-12 -ml-12 border border-[#00B4A0] rounded-full"
        initial={{ scale: 0, opacity: 0 }}
        animate={phase >= 2 ? { scale: [1, 2, 1], opacity: [0, 0.5, 0] } : { scale: 0, opacity: 0 }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
      />

      {/* Text Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-24 z-20">
        <motion.h2
          className="text-[3vw] font-display font-bold text-white tracking-tight"
          initial={{ y: 30, opacity: 0 }}
          animate={phase >= 3 ? { y: 0, opacity: 1 } : { y: 30, opacity: 0 }}
          transition={{ duration: 0.8, ease: 'circOut' }}
        >
          Shared language. Shared values.
        </motion.h2>
        <motion.p
          className="text-[1.5vw] text-white/80 mt-4"
          initial={{ y: 20, opacity: 0 }}
          animate={phase >= 3 ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }}
          transition={{ duration: 0.8, ease: 'circOut', delay: 0.2 }}
        >
          Connecting you with the patients who need your specific expertise.
        </motion.p>
      </div>
    </motion.div>
  );
}
