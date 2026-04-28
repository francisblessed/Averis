import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene5() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1000), // Card 1
      setTimeout(() => setPhase(3), 1400), // Card 2
      setTimeout(() => setPhase(4), 1800), // Card 3
      setTimeout(() => setPhase(5), 2200), // Card 4
      setTimeout(() => setPhase(6), 3500), // Switches toggle
      setTimeout(() => setPhase(7), 4500), // Caption
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const team = [
    { role: "Psychiatrist", access: "Access: Full care plan", color: "#7B5EA7", phase: 2, toggled: true },
    { role: "Therapist", access: "Access: Full care plan", color: "#7B5EA7", phase: 3, toggled: true },
    { role: "Nutritionist", access: "Access: Goals only", color: "#00897B", phase: 4, toggled: false },
    { role: "Yoga Partner", access: "Access: Goals only", color: "#00897B", phase: 5, toggled: false },
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, scale: 1.05 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, filter: 'blur(10px)' }}
      transition={{ duration: 0.8 }}
    >
      <div className="w-full max-w-6xl px-12 relative">
        <motion.h2
          className="text-[4vw] font-display font-bold text-[#3D1F0A] text-center mb-16"
          initial={{ opacity: 0, y: -30 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: -30 }}
          transition={{ duration: 0.8 }}
        >
          Your Integrated Care Team
        </motion.h2>

        <div className="grid grid-cols-2 gap-8 mb-20">
          {team.map((member, i) => (
            <motion.div
              key={i}
              className="bg-white p-8 rounded-3xl shadow-xl border border-[#F5EAE0] flex items-center justify-between"
              initial={{ opacity: 0, y: 40, x: i % 2 === 0 ? -20 : 20 }}
              animate={phase >= member.phase ? { opacity: 1, y: 0, x: 0 } : { opacity: 0, y: 40, x: i % 2 === 0 ? -20 : 20 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
            >
              <div>
                <div className="text-3xl font-display font-bold text-[#3D1F0A] mb-3">{member.role}</div>
                <div 
                  className="inline-block px-4 py-1 rounded-full text-sm font-body font-bold uppercase tracking-wider"
                  style={{ backgroundColor: `${member.color}20`, color: member.color }}
                >
                  {member.access}
                </div>
              </div>
              
              {/* Toggle Switch */}
              <div className="w-20 h-10 bg-[#E2E8F0] rounded-full relative overflow-hidden flex items-center p-1">
                <motion.div 
                  className="absolute inset-0 bg-[#00897B]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: (phase >= 6 && member.toggled) || (!member.toggled && phase >= 1) ? 1 : 0 }}
                  transition={{ duration: 0.3 }}
                />
                <motion.div 
                  className="w-8 h-8 bg-white rounded-full shadow-sm relative z-10"
                  initial={{ x: 0 }}
                  animate={{ x: (phase >= 6 && member.toggled) || (!member.toggled && phase >= 1) ? 40 : 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="absolute -bottom-[5vh] left-0 right-0 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 7 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8 }}
        >
          <div className="inline-block bg-[#3D1F0A] text-[#FDF6EC] px-10 py-4 rounded-full text-[2vw] font-body tracking-wider shadow-2xl">
            You control exactly who sees what. Always.
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}