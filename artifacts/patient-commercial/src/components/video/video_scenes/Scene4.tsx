import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1000), // Card 1
      setTimeout(() => setPhase(3), 1500), // Card 2
      setTimeout(() => setPhase(4), 2000), // Card 3
      setTimeout(() => setPhase(5), 2500), // Points
      setTimeout(() => setPhase(6), 4000), // Badge & Streak
      setTimeout(() => setPhase(7), 5000), // Caption
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const activities = [
    { title: "Morning Yoga", icon: "🧘‍♀️", pts: "+12 pts", color: "#00897B", phase: 2 },
    { title: "Daily Devotional", icon: "📖", pts: "+10 pts", color: "#D4A017", phase: 3 },
    { title: "Support Group", icon: "🫂", pts: "+8 pts", color: "#2E6DA4", phase: 4 },
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      transition={{ duration: 0.8 }}
    >
      <div className="w-full max-w-5xl flex gap-16 px-12">
        
        {/* Left column: Activity logs */}
        <div className="flex-1 flex flex-col justify-end gap-6 h-[60vh]">
          {activities.map((act, i) => (
            <motion.div
              key={i}
              className="bg-[#FDF6EC] p-6 rounded-2xl flex items-center justify-between shadow-xl"
              initial={{ opacity: 0, y: 50, x: -20 }}
              animate={phase >= act.phase ? { opacity: 1, y: 0, x: 0 } : { opacity: 0, y: 50, x: -20 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center text-3xl" style={{ backgroundColor: `${act.color}20` }}>
                  {act.icon}
                </div>
                <div className="text-2xl font-body font-bold text-[#3D1F0A]">{act.title}</div>
              </div>
              
              <motion.div 
                className="text-2xl font-display font-black text-[#4A7C3F]"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={phase >= 5 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.5 }}
                transition={{ type: "spring", stiffness: 400, damping: 15, delay: i * 0.2 }}
              >
                {act.pts}
              </motion.div>
            </motion.div>
          ))}
        </div>

        {/* Right column: Rewards */}
        <div className="flex-1 flex flex-col justify-center gap-8 h-[60vh] pl-10 border-l-2 border-[#5C3A21]/30">
          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
            animate={phase >= 6 ? { opacity: 1, scale: 1, rotate: 0 } : { opacity: 0, scale: 0.8, rotate: -10 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
          >
            <div className="absolute -inset-4 bg-[#D4A017]/20 blur-xl rounded-full" />
            <div className="bg-gradient-to-br from-[#D4A017] to-[#8A6A0B] p-8 rounded-3xl shadow-2xl relative border border-[#FDF6EC]/30">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-4xl">⭐</span>
                <span className="text-[#FDF6EC] font-body font-bold uppercase tracking-widest">Level Up</span>
              </div>
              <h3 className="text-4xl font-display font-black text-white mb-2">Wellness Builder</h3>
              <div className="text-2xl text-[#FDF6EC]/80 font-mono">847 pts</div>
            </div>
          </motion.div>

          <motion.div
            className="bg-[#5C3A21] p-6 rounded-2xl flex items-center gap-6 border border-[#8C6A51]/30"
            initial={{ opacity: 0, x: 50 }}
            animate={phase >= 6 ? { opacity: 1, x: 0 } : { opacity: 0, x: 50 }}
            transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.3 }}
          >
            <motion.div 
              className="text-5xl"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              🔥
            </motion.div>
            <div>
              <div className="text-3xl font-display font-bold text-[#FDF6EC]">14-Day Streak</div>
              <div className="text-[#D4A017] font-body text-xl">Keep it up!</div>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="absolute bottom-[10vh] left-0 right-0 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 7 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8 }}
        >
          <p className="text-[2.5vw] font-display text-[#D4A017] italic drop-shadow-md">
            Log your activities. Earn rewards.
          </p>
        </motion.div>

      </div>
    </motion.div>
  );
}