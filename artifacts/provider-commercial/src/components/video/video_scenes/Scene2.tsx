import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000),
      setTimeout(() => setPhase(3), 4000),
      setTimeout(() => setPhase(4), 6000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-brand-dark overflow-hidden z-10"
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100 }}
      transition={{ duration: 0.8, ease: "circOut" }}
    >
      <div className="w-full max-w-6xl grid grid-cols-2 gap-12 mt-12">
        {/* Left: Patient Card */}
        <motion.div 
          className="bg-[#1A2530] border border-brand-teal/30 p-8 rounded-2xl shadow-2xl relative overflow-hidden"
          initial={{ opacity: 0, y: 50 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8, type: "spring", stiffness: 100 }}
        >
          <div className="absolute top-0 left-0 w-full h-2 bg-brand-teal" />
          
          <div className="flex items-center gap-6 mb-8">
            <div className="w-20 h-20 rounded-full bg-brand-teal/20 flex items-center justify-center text-3xl font-bold text-brand-teal border-2 border-brand-teal/50">
              A
            </div>
            <div>
              <h3 className="text-3xl font-display font-bold text-brand-cream">Patient A</h3>
              <p className="text-brand-cream/60">Yoruba-speaking · Christian · Immigrant</p>
            </div>
          </div>

          <motion.div 
            className="bg-[#0A1628] p-4 rounded-xl mb-6 border border-brand-gold/20"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={phase >= 2 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-brand-cream/80 font-bold">Wellness Champion</span>
              <span className="text-brand-gold text-xl">⭐⭐⭐⭐</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="h-3 flex-1 bg-[#1A2530] rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-brand-gold"
                  initial={{ width: 0 }}
                  animate={phase >= 2 ? { width: '82%' } : { width: 0 }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                />
              </div>
              <span className="text-brand-gold font-bold">82 (High)</span>
            </div>
          </motion.div>

          <motion.div
            className="space-y-3"
            initial={{ opacity: 0, y: 20 }}
            animate={phase >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-sm font-bold text-brand-teal uppercase tracking-wider mb-2">Since last visit:</p>
            <div className="flex items-center gap-3 bg-brand-teal/10 p-3 rounded-lg text-brand-cream/90">
              <div className="w-2 h-2 rounded-full bg-brand-teal" />
              <span>3 yoga sessions</span>
            </div>
            <div className="flex items-center gap-3 bg-brand-teal/10 p-3 rounded-lg text-brand-cream/90">
              <div className="w-2 h-2 rounded-full bg-brand-teal" />
              <span>2 Bible study entries</span>
            </div>
            <div className="flex items-center gap-3 bg-brand-teal/10 p-3 rounded-lg text-brand-cream/90">
              <div className="w-2 h-2 rounded-full bg-brand-teal" />
              <span>1 community event</span>
            </div>
          </motion.div>
        </motion.div>

        {/* Right: SVG Radar Chart */}
        <div className="flex items-center justify-center relative">
          <motion.div
            className="relative w-96 h-96"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={phase >= 1 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.8 }}
          >
            <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
              {/* Background Web */}
              <polygon points="100,10 185,72 153,170 47,170 15,72" fill="none" stroke="rgba(253, 246, 236, 0.1)" strokeWidth="1" />
              <polygon points="100,32 164,81 140,154 60,154 36,81" fill="none" stroke="rgba(253, 246, 236, 0.1)" strokeWidth="1" />
              <polygon points="100,55 142,88 126,138 74,138 58,88" fill="none" stroke="rgba(253, 246, 236, 0.1)" strokeWidth="1" />
              <polygon points="100,77 121,95 113,122 87,122 79,95" fill="none" stroke="rgba(253, 246, 236, 0.1)" strokeWidth="1" />
              
              {/* Axis Lines */}
              <line x1="100" y1="100" x2="100" y2="10" stroke="rgba(253, 246, 236, 0.2)" strokeWidth="1" />
              <line x1="100" y1="100" x2="185" y2="72" stroke="rgba(253, 246, 236, 0.2)" strokeWidth="1" />
              <line x1="100" y1="100" x2="153" y2="170" stroke="rgba(253, 246, 236, 0.2)" strokeWidth="1" />
              <line x1="100" y1="100" x2="47" y2="170" stroke="rgba(253, 246, 236, 0.2)" strokeWidth="1" />
              <line x1="100" y1="100" x2="15" y2="72" stroke="rgba(253, 246, 236, 0.2)" strokeWidth="1" />

              {/* Dynamic Radar Path */}
              <motion.path
                d="M 100,28 L 175,76 L 140,160 L 55,150 L 30,80 Z"
                fill="rgba(0, 137, 123, 0.3)"
                stroke="#00897B"
                strokeWidth="3"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={phase >= 2 ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                transition={{ duration: 2, ease: "easeInOut" }}
              />

              {/* Data Points */}
              {phase >= 3 && [
                { cx: 100, cy: 28 },
                { cx: 175, cy: 76 },
                { cx: 140, cy: 160 },
                { cx: 55, cy: 150 },
                { cx: 30, cy: 80 }
              ].map((pt, i) => (
                <motion.circle
                  key={i}
                  cx={pt.cx}
                  cy={pt.cy}
                  r="4"
                  fill="#D4A017"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", delay: i * 0.1 }}
                />
              ))}

              {/* Labels */}
              <text x="100" y="-5" fill="#FDF6EC" fontSize="10" textAnchor="middle" fontWeight="bold">MIND</text>
              <text x="195" y="75" fill="#FDF6EC" fontSize="10" textAnchor="start" fontWeight="bold">BODY</text>
              <text x="160" y="185" fill="#FDF6EC" fontSize="10" textAnchor="start" fontWeight="bold">NUTRITION</text>
              <text x="40" y="185" fill="#D4A017" fontSize="10" textAnchor="end" fontWeight="bold">SPIRIT</text>
              <text x="5" y="75" fill="#D4A017" fontSize="10" textAnchor="end" fontWeight="bold">COMMUNITY</text>
            </svg>
          </motion.div>
        </div>
      </div>

      <motion.div 
        className="absolute bottom-16 bg-brand-dark/80 backdrop-blur-md px-8 py-4 rounded-full border border-brand-teal/50"
        initial={{ y: 50, opacity: 0 }}
        animate={phase >= 4 ? { y: 0, opacity: 1 } : { y: 50, opacity: 0 }}
        transition={{ duration: 0.8 }}
      >
        <p className="text-2xl font-display text-brand-cream">
          Know your patient <span className="text-brand-teal">before you say hello</span>
        </p>
      </motion.div>
    </motion.div>
  );
}
