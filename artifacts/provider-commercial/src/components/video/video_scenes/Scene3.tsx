import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { sceneTransitions } from '@/lib/video';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 2000),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-[#0A1628]"
      {...sceneTransitions.zoomThrough}
    >
      <div className="absolute inset-0 grid grid-cols-2">
        <div className="flex flex-col items-start justify-center pl-32 pr-12 relative z-10">
          <motion.div
            className="w-16 h-16 bg-[#00B4A0]/20 rounded-full flex items-center justify-center mb-8"
            initial={{ scale: 0, opacity: 0 }}
            animate={phase >= 1 ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            <div className="w-8 h-8 bg-[#00B4A0] rounded-full" />
          </motion.div>

          <motion.h2
            className="text-[4vw] font-display font-bold text-white leading-tight mb-6"
            initial={{ x: -50, opacity: 0 }}
            animate={phase >= 2 ? { x: 0, opacity: 1 } : { x: -50, opacity: 0 }}
            transition={{ duration: 0.8, ease: 'circOut' }}
          >
            Your expertise,<br />
            <span className="text-[#E87040]">recognized.</span>
          </motion.h2>

          <motion.p
            className="text-[1.5vw] text-white/70 max-w-md"
            initial={{ x: -30, opacity: 0 }}
            animate={phase >= 3 ? { x: 0, opacity: 1 } : { x: -30, opacity: 0 }}
            transition={{ duration: 0.8, ease: 'circOut' }}
          >
            The Kel Verification builds patient trust before the first appointment.
          </motion.p>
        </div>

        <div className="flex items-center justify-center relative z-10">
          <motion.div
            className="relative w-96 h-96"
            initial={{ scale: 0.8, opacity: 0, rotateY: -90 }}
            animate={phase >= 1 ? { scale: 1, opacity: 1, rotateY: 0 } : { scale: 0.8, opacity: 0, rotateY: -90 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            style={{ transformPerspective: 1200 }}
          >
            {/* Shield Glow */}
            <motion.div
              className="absolute inset-0 bg-[#00B4A0]/30 rounded-full blur-3xl"
              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            />
            
            <img
              src={`${import.meta.env.BASE_URL}images/trust-shield.png`}
              alt="Verification Shield"
              className="w-full h-full object-contain relative z-20 drop-shadow-2xl"
            />
          </motion.div>
        </div>
      </div>
      
      {/* Ambient background particles */}
      {Array.from({ length: 15 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-[#00B4A0]/40"
          initial={{
            x: `${Math.random() * 100}vw`,
            y: `${Math.random() * 100}vh`,
            scale: Math.random() * 1 + 0.5,
          }}
          animate={{
            y: [`${Math.random() * 100}vh`, `${Math.random() * 100 - 20}vh`],
            opacity: [0, 0.5, 0],
          }}
          transition={{
            duration: Math.random() * 5 + 5,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      ))}
    </motion.div>
  );
}
