import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { elementAnimations, charVariants, charContainerVariants, sceneTransitions } from '../../../lib/video/animations';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 200),
      setTimeout(() => setPhase(2), 1000),
      setTimeout(() => setPhase(3), 2000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const headline = "Whole-Person Care.";

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-[#0A1628] text-white"
      {...sceneTransitions.fadeBlur}
    >
      <motion.div
        className="absolute inset-0 opacity-40 mix-blend-overlay"
        style={{
          backgroundImage: `url(${import.meta.env.BASE_URL}images/wellness.jpg)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        transition={{ duration: 4, ease: 'easeOut' }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628] via-[#0A1628]/50 to-transparent" />

      <div className="relative z-10 text-center px-8">
        <motion.div
          initial="hidden"
          animate={phase >= 1 ? "visible" : "hidden"}
          variants={charContainerVariants}
          className="overflow-hidden flex justify-center space-x-2"
        >
          {headline.split(' ').map((word, i) => (
            <motion.div key={i} className="flex">
              {word.split('').map((char, j) => (
                <motion.span key={j} variants={charVariants} className="text-6xl md:text-8xl font-bold font-display text-[#00B4A0]">
                  {char}
                </motion.span>
              ))}
            </motion.div>
          ))}
        </motion.div>

        <motion.p
          className="text-2xl md:text-3xl mt-8 text-[#EFF6FF] font-body max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          Feel better. Live healthier.
        </motion.p>
      </div>
    </motion.div>
  );
}