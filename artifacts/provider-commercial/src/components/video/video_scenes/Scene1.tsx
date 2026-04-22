import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { sceneTransitions, elementAnimations } from '@/lib/video';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1000),
      setTimeout(() => setPhase(3), 1800),
      setTimeout(() => setPhase(4), 3200),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-[#0A1628]"
      {...sceneTransitions.fadeBlur}
    >
      {/* Background Image */}
      <motion.div
        className="absolute inset-0 z-0 opacity-40 mix-blend-overlay"
        animate={{ scale: [1.1, 1], filter: ['blur(10px)', 'blur(0px)'] }}
        transition={{ duration: 4, ease: 'easeOut' }}
      >
        <img
          src={`${import.meta.env.BASE_URL}images/provider-hero.jpg`}
          alt="Provider"
          className="w-full h-full object-cover"
        />
      </motion.div>

      {/* Decorative Elements */}
      <motion.div
        className="absolute w-[60vw] h-[60vw] rounded-full border border-[#00B4A0]/20"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1.2, opacity: 1 }}
        transition={{ duration: 3, ease: 'easeOut' }}
      />

      {/* Content */}
      <div className="relative z-10 text-center px-12 max-w-4xl mx-auto flex flex-col items-center justify-center">
        <motion.div
          className="h-[2px] bg-[#E87040] mb-8"
          initial={{ width: 0 }}
          animate={{ width: phase >= 1 ? '100px' : 0 }}
          transition={{ duration: 0.8, ease: 'circOut' }}
        />

        <h1 className="text-[5vw] font-bold text-white leading-[1.1] font-display tracking-tight text-center">
          <motion.span
            className="block"
            initial={{ y: 50, opacity: 0, rotateX: -30 }}
            animate={phase >= 2 ? { y: 0, opacity: 1, rotateX: 0 } : { y: 50, opacity: 0, rotateX: -30 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            style={{ transformPerspective: 1000 }}
          >
            Your patients are
          </motion.span>
          <motion.span
            className="block text-[#00B4A0]"
            initial={{ y: 50, opacity: 0, rotateX: -30 }}
            animate={phase >= 3 ? { y: 0, opacity: 1, rotateX: 0 } : { y: 50, opacity: 0, rotateX: -30 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            style={{ transformPerspective: 1000 }}
          >
            already looking for you.
          </motion.span>
        </h1>
      </div>
    </motion.div>
  );
}
