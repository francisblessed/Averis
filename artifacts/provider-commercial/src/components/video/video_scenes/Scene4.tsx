import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const TypewriterText = ({ text, delay = 0, isActive = false }: { text: string, delay?: number, isActive: boolean }) => {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    if (!isActive) return;
    
    let i = 0;
    const t = setTimeout(() => {
      const interval = setInterval(() => {
        setDisplayed(text.substring(0, i + 1));
        i++;
        if (i >= text.length) clearInterval(interval);
      }, 50);
      return () => clearInterval(interval);
    }, delay * 1000);
    
    return () => clearTimeout(t);
  }, [text, delay, isActive]);

  return <span>{displayed}{isActive && displayed.length < text.length ? '│' : ''}</span>;
};

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000), // Card 1 typing
      setTimeout(() => setPhase(3), 3500), // Card 1 done, Card 2 typing
      setTimeout(() => setPhase(4), 5000), // Card 2 done, Card 3 typing
      setTimeout(() => setPhase(5), 6500), // Card 3 done
      setTimeout(() => setPhase(6), 7500), // CPT
      setTimeout(() => setPhase(7), 8500), // Caption
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: "blur(10px)" }}
      transition={{ duration: 0.8 }}
    >
      <div className="w-full max-w-5xl relative z-10">
        
        {/* Header */}
        <motion.div 
          className="flex justify-center mb-10"
          initial={{ y: -30, opacity: 0 }}
          animate={phase >= 1 ? { y: 0, opacity: 1 } : { y: -30, opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="bg-gradient-to-r from-purple-900 to-indigo-900 border border-purple-500/50 px-6 py-2 rounded-full flex items-center gap-3 shadow-[0_0_30px_rgba(168,85,247,0.4)]">
            <span className="text-purple-300">✦</span>
            <span className="text-brand-cream font-display font-bold text-xl tracking-wider">Kel AI</span>
          </div>
        </motion.div>

        {/* AI Cards */}
        <div className="grid grid-cols-3 gap-6">
          {/* Card 1: SOAP */}
          <motion.div 
            className="bg-[#111827] border border-white/10 rounded-2xl p-6 relative overflow-hidden"
            initial={{ opacity: 0, y: 30 }}
            animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 0.5 }}
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-purple-500/50" />
            <h3 className="text-brand-cream font-bold mb-4">SOAP Note</h3>
            
            <div className="h-32 text-brand-cream/70 text-sm font-mono leading-relaxed bg-[#0A0F18] p-4 rounded-xl border border-white/5 relative">
              {phase >= 2 && phase < 3 ? (
                <div className="text-purple-400">
                  <TypewriterText text="Generating SOAP note draft from session transcript..." isActive={true} />
                </div>
              ) : phase >= 3 ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p><span className="text-brand-teal">S:</span> Patient reports decreased anxiety...</p>
                  <p><span className="text-brand-teal">O:</span> Alert, oriented x4, appropriate affect...</p>
                  <p><span className="text-brand-teal">A:</span> GAD, improving with current regimen...</p>
                  <p><span className="text-brand-teal">P:</span> Continue current meds, follow up 4 wks.</p>
                </motion.div>
              ) : null}
            </div>

            <motion.div 
              className="mt-4 flex items-center gap-2 text-brand-gold text-xs font-bold bg-brand-gold/10 p-2 rounded"
              initial={{ opacity: 0 }}
              animate={phase >= 3 ? { opacity: 1 } : { opacity: 0 }}
            >
              <span>Draft — Provider Review Required</span>
            </motion.div>
          </motion.div>

          {/* Card 2: Care Plan */}
          <motion.div 
            className="bg-[#111827] border border-white/10 rounded-2xl p-6 relative overflow-hidden"
            initial={{ opacity: 0, y: 30 }}
            animate={phase >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 0.5 }}
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500/50" />
            <h3 className="text-brand-cream font-bold mb-4">Care Plan</h3>
            
            <div className="h-32 text-brand-cream/70 text-sm font-mono leading-relaxed bg-[#0A0F18] p-4 rounded-xl border border-white/5 relative">
              {phase >= 3 && phase < 4 ? (
                <div className="text-indigo-400">
                  <TypewriterText text="Generating Care Plan draft based on assessment..." isActive={true} />
                </div>
              ) : phase >= 4 ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                  <div className="flex justify-between items-center bg-white/5 p-1 rounded">
                    <span>Mind Focus</span> <span className="text-brand-teal text-xs">Generated</span>
                  </div>
                  <div className="flex justify-between items-center bg-white/5 p-1 rounded">
                    <span>Spirit Focus</span> <span className="text-brand-teal text-xs">Generated</span>
                  </div>
                  <div className="flex justify-between items-center bg-white/5 p-1 rounded">
                    <span>90-Day Timeline</span> <span className="text-brand-teal text-xs">Generated</span>
                  </div>
                </motion.div>
              ) : null}
            </div>

            <motion.div 
              className="mt-4 flex items-center gap-2 text-brand-gold text-xs font-bold bg-brand-gold/10 p-2 rounded"
              initial={{ opacity: 0 }}
              animate={phase >= 4 ? { opacity: 1 } : { opacity: 0 }}
            >
              <span>Draft — Provider Review Required</span>
            </motion.div>
          </motion.div>

          {/* Card 3: Wellness Package */}
          <motion.div 
            className="bg-[#111827] border border-white/10 rounded-2xl p-6 relative overflow-hidden"
            initial={{ opacity: 0, y: 30 }}
            animate={phase >= 4 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 0.5 }}
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-brand-teal/50" />
            <h3 className="text-brand-cream font-bold mb-4">Wellness Package</h3>
            
            <div className="h-32 text-brand-cream/70 text-sm font-mono leading-relaxed bg-[#0A0F18] p-4 rounded-xl border border-white/5 relative">
              {phase >= 4 && phase < 5 ? (
                <div className="text-brand-teal">
                  <TypewriterText text="Assembling curated Wellness Package..." isActive={true} />
                </div>
              ) : phase >= 5 ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                  <p className="text-brand-cream">Holistic Anxiety Bundle</p>
                  <p className="text-xs text-brand-teal">Includes:</p>
                  <ul className="text-xs list-disc pl-4 text-brand-cream/60">
                    <li>2x Psychiatry Follow-ups</li>
                    <li>4x Yoga/Breathwork</li>
                    <li>Daily Guided Meditations</li>
                  </ul>
                </motion.div>
              ) : null}
            </div>

            <motion.div 
              className="mt-4 flex items-center gap-2 text-brand-gold text-xs font-bold bg-brand-gold/10 p-2 rounded"
              initial={{ opacity: 0 }}
              animate={phase >= 5 ? { opacity: 1 } : { opacity: 0 }}
            >
              <span>Draft — Provider Review Required</span>
            </motion.div>
          </motion.div>
        </div>

        {/* CPT Pop-up */}
        <motion.div 
          className="absolute -right-12 top-1/2 bg-brand-cream text-brand-dark px-6 py-4 rounded-xl shadow-2xl font-bold flex items-center gap-4"
          initial={{ scale: 0, opacity: 0, rotateZ: 10 }}
          animate={phase >= 6 ? { scale: 1, opacity: 1, rotateZ: 5 } : { scale: 0, opacity: 0, rotateZ: 10 }}
          transition={{ type: "spring", stiffness: 300, damping: 15 }}
        >
          <div className="w-10 h-10 rounded-full bg-brand-dark text-brand-cream flex items-center justify-center">CPT</div>
          <div>
            <div className="text-brand-teal text-sm">Suggested Code</div>
            <div className="text-xl">99214 — Moderate</div>
          </div>
        </motion.div>

      </div>

      <motion.div 
        className="absolute bottom-12 bg-transparent"
        initial={{ y: 20, opacity: 0 }}
        animate={phase >= 7 ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }}
        transition={{ duration: 0.8 }}
      >
        <p className="text-3xl font-display text-brand-cream font-light tracking-wide">
          <span className="font-bold text-purple-400">AI drafts.</span> You decide. Always.
        </p>
      </motion.div>
    </motion.div>
  );
}
