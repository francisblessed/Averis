import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500), // Mind
      setTimeout(() => setPhase(3), 2500), // Body
      setTimeout(() => setPhase(4), 3500), // Nutrition
      setTimeout(() => setPhase(5), 4500), // Spirit
      setTimeout(() => setPhase(6), 5500), // Community
      setTimeout(() => setPhase(7), 6500), // Caption
      setTimeout(() => setPhase(8), 8500), // Exit drift
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const domains = [
    { name: "Mind", color: "#7B5EA7", value: 85, phase: 2 },
    { name: "Body", color: "#00897B", value: 70, phase: 3 },
    { name: "Nutrition", color: "#4A7C3F", value: 60, phase: 4 },
    { name: "Spirit", color: "#D4A017", value: 90, phase: 5 },
    { name: "Community", color: "#2E6DA4", value: 75, phase: 6 },
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100, filter: 'blur(5px)' }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="w-full max-w-6xl px-12 flex flex-col items-center">
        
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: -20 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-16 text-center"
        >
          <h2 className="text-[3.5vw] font-display text-[#3D1F0A] font-bold">
            Your 5-Domain Wellness Map
          </h2>
          <div className="w-24 h-1 bg-[#D4A017] mx-auto mt-4 rounded-full" />
        </motion.div>

        <div className="flex justify-center items-end gap-8 mb-20 w-full h-[30vh]">
          {domains.map((domain, i) => {
            const radius = 60;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset = circumference - (domain.value / 100) * circumference;
            
            return (
              <motion.div 
                key={domain.name} 
                className="flex flex-col items-center relative"
                initial={{ opacity: 0, y: 50 }}
                animate={phase >= domain.phase ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
              >
                <div className="relative w-40 h-40 flex items-center justify-center mb-6">
                  {/* Background Ring */}
                  <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      stroke={`${domain.color}20`}
                      strokeWidth="12"
                      fill="transparent"
                    />
                  </svg>
                  
                  {/* Foreground Ring */}
                  <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                    <motion.circle
                      cx="80"
                      cy="80"
                      r={radius}
                      stroke={domain.color}
                      strokeWidth="12"
                      fill="transparent"
                      strokeLinecap="round"
                      initial={{ strokeDasharray: circumference, strokeDashoffset: circumference }}
                      animate={phase >= domain.phase ? { strokeDashoffset } : { strokeDashoffset: circumference }}
                      transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
                    />
                  </svg>
                  
                  {/* Value */}
                  <motion.div
                    className="absolute inset-0 flex items-center justify-center text-3xl font-display font-bold"
                    style={{ color: domain.color }}
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={phase >= domain.phase ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.5 }}
                    transition={{ duration: 0.5, delay: 0.8 }}
                  >
                    {domain.value}%
                  </motion.div>
                </div>
                
                {/* Label */}
                <motion.div
                  className="text-2xl font-body font-semibold tracking-wide uppercase px-4 py-2 rounded-full border-2"
                  style={{ color: domain.color, borderColor: `${domain.color}40`, backgroundColor: `${domain.color}10` }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={phase >= domain.phase ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                  transition={{ duration: 0.5, delay: 1 }}
                >
                  {domain.name}
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          className="bg-[#00897B] text-[#FDF6EC] px-10 py-4 rounded-full text-[2vw] font-body tracking-wider shadow-xl"
          initial={{ opacity: 0, scale: 0.9, y: 30 }}
          animate={phase >= 7 ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.9, y: 30 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
        >
          See your whole health at a glance
        </motion.div>
      </div>
      
      {/* Background drift elements */}
      <motion.div 
        className="absolute w-[40vw] h-[40vw] rounded-full border border-[#D4A017]/10 -left-[10vw] -bottom-[10vw] z-[-1]"
        animate={{ scale: [1, 1.1, 1], rotate: [0, 90, 180] }}
        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
      />
      <motion.div 
        className="absolute w-[30vw] h-[30vw] rounded-full border border-[#00897B]/10 -right-[5vw] -top-[10vw] z-[-1]"
        animate={{ scale: [1.1, 1, 1.1], rotate: [180, 90, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
      />
    </motion.div>
  );
}