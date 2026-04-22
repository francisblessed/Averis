import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { sceneTransitions } from '@/lib/video';

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1000),
      setTimeout(() => setPhase(3), 1600),
      setTimeout(() => setPhase(4), 2200),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-[#0A1628]"
      {...sceneTransitions.slideLeft}
    >
      <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/provider-hero.jpg)`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'blur(20px)' }} />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-12 grid grid-cols-2 gap-16 items-center">
        {/* UI Mockup Stack */}
        <div className="relative h-[60vh]">
          {/* Card 1 */}
          <motion.div
            className="absolute top-10 left-0 w-full bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md shadow-2xl"
            initial={{ y: 100, opacity: 0, rotateZ: -5 }}
            animate={phase >= 1 ? { y: 0, opacity: 1, rotateZ: -2 } : { y: 100, opacity: 0, rotateZ: -5 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-[#E87040]/20" />
              <div>
                <div className="w-32 h-3 bg-white/20 rounded-full mb-2" />
                <div className="w-24 h-2 bg-white/10 rounded-full" />
              </div>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full mb-2" />
            <div className="w-3/4 h-2 bg-white/10 rounded-full" />
          </motion.div>

          {/* Card 2 */}
          <motion.div
            className="absolute top-32 left-8 w-full bg-[#111D32] border border-[#00B4A0]/30 p-6 rounded-2xl shadow-[0_20px_40px_rgba(0,180,160,0.1)] z-10"
            initial={{ y: 100, opacity: 0, rotateZ: 5 }}
            animate={phase >= 2 ? { y: 0, opacity: 1, rotateZ: 2 } : { y: 100, opacity: 0, rotateZ: 5 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="text-white font-bold">New Patient Request</div>
              <div className="px-3 py-1 bg-[#00B4A0]/20 text-[#00B4A0] rounded-full text-xs font-bold">MATCH</div>
            </div>
            <div className="flex gap-2 mb-4">
              <span className="px-2 py-1 bg-white/5 rounded text-xs text-white/60">Anxiety</span>
              <span className="px-2 py-1 bg-white/5 rounded text-xs text-white/60">Bilingual</span>
            </div>
            <div className="w-full h-10 bg-[#00B4A0] rounded-lg flex items-center justify-center text-white font-bold mt-4">
              Accept Patient
            </div>
          </motion.div>
        </div>

        {/* Text Content */}
        <div>
          <motion.h2
            className="text-[3.5vw] font-display font-bold text-white leading-tight mb-6"
            initial={{ opacity: 0, x: 30 }}
            animate={phase >= 3 ? { opacity: 1, x: 0 } : { opacity: 0, x: 30 }}
            transition={{ duration: 0.8, ease: 'circOut' }}
          >
            Grow your practice <span className="text-[#00B4A0]">on your terms.</span>
          </motion.h2>

          <div className="space-y-6">
            <motion.div
              className="flex items-start gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={phase >= 4 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.6, ease: 'circOut' }}
            >
              <div className="w-8 h-8 rounded-full bg-[#00B4A0]/20 flex items-center justify-center shrink-0 mt-1">
                <div className="w-2 h-2 rounded-full bg-[#00B4A0]" />
              </div>
              <p className="text-[1.2vw] text-white/70">Set your own availability and caseload capacity.</p>
            </motion.div>

            <motion.div
              className="flex items-start gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={phase >= 4 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.6, ease: 'circOut', delay: 0.1 }}
            >
              <div className="w-8 h-8 rounded-full bg-[#E87040]/20 flex items-center justify-center shrink-0 mt-1">
                <div className="w-2 h-2 rounded-full bg-[#E87040]" />
              </div>
              <p className="text-[1.2vw] text-white/70">Receive highly curated patient matches directly.</p>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
