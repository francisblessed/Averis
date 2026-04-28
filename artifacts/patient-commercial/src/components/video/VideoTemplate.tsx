import { motion, AnimatePresence } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';
import { Scene4 } from './video_scenes/Scene4';
import { Scene5 } from './video_scenes/Scene5';
import { Scene6 } from './video_scenes/Scene6';
import { Scene7 } from './video_scenes/Scene7';

const SCENE_DURATIONS = {
  scene1: 8000,
  scene2: 10000,
  scene3: 8000,
  scene4: 8000,
  scene5: 8000,
  scene6: 10000,
  scene7: 8000,
};

export default function VideoTemplate() {
  const { currentScene } = useVideoPlayer({ durations: SCENE_DURATIONS });

  const getBackgroundColor = (scene: number) => {
    switch (scene) {
      case 0: return 'var(--color-bg-dark)';
      case 1: return 'var(--color-bg-light)';
      case 2: return 'var(--color-bg-light)';
      case 3: return 'var(--color-bg-dark)';
      case 4: return 'var(--color-bg-light)';
      case 5: return 'var(--color-secondary)';
      case 6: return 'var(--color-bg-dark)';
      default: return 'var(--color-bg-dark)';
    }
  };

  const showBrownGoldBg = currentScene === 0 || currentScene === 3 || currentScene === 6;
  const showCreamTealBg = currentScene === 1 || currentScene === 2 || currentScene === 4 || currentScene === 5;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#3D1F0A]">
      <motion.div 
        className="absolute inset-0"
        animate={{ backgroundColor: getBackgroundColor(currentScene) }}
        transition={{ duration: 1, ease: 'easeInOut' }}
      />
      
      <div className="absolute inset-0 overflow-hidden">
        {/* Background 1: Brown Gold */}
        <motion.div 
          className="absolute inset-0"
          animate={{ opacity: showBrownGoldBg ? 0.3 : 0, scale: showBrownGoldBg ? 1.05 : 1 }}
          transition={{ duration: 1.5, ease: 'easeInOut' }}
        >
          <img src={`${import.meta.env.BASE_URL}images/bg-brown-gold.png`} alt="" className="w-full h-full object-cover" />
          <motion.div 
            className="absolute inset-0 bg-gradient-to-t from-[#3D1F0A] to-transparent" 
            animate={{ opacity: [0.5, 0.8, 0.5] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
        
        {/* Background 2: CSS animated wave (cream/teal/coral) */}
        <motion.div
          className="absolute inset-0"
          animate={{ opacity: showCreamTealBg ? 0.55 : 0 }}
          transition={{ duration: 1.5, ease: 'easeInOut' }}
        >
          <svg className="w-full h-full" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="creamBase" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDF6EC" />
                <stop offset="60%" stopColor="#F5EFE0" />
                <stop offset="100%" stopColor="#EDE6D6" />
              </linearGradient>
            </defs>
            <rect width="1280" height="720" fill="url(#creamBase)" />
            <motion.path d="M-100,200 Q200,100 500,200 T1100,180 T1400,200" stroke="#00897B" strokeWidth="60" fill="none" strokeOpacity="0.18"
              animate={{ d: ["M-100,200 Q200,100 500,200 T1100,180 T1400,200","M-100,230 Q200,130 500,230 T1100,210 T1400,230","M-100,200 Q200,100 500,200 T1100,180 T1400,200"] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
            <motion.path d="M-100,320 Q300,200 600,320 T1200,300 T1400,320" stroke="#00897B" strokeWidth="100" fill="none" strokeOpacity="0.12"
              animate={{ d: ["M-100,320 Q300,200 600,320 T1200,300 T1400,320","M-100,350 Q300,230 600,350 T1200,330 T1400,350","M-100,320 Q300,200 600,320 T1200,300 T1400,320"] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} />
            <motion.path d="M-100,480 Q250,380 550,480 T1150,460 T1400,480" stroke="#D4542A" strokeWidth="70" fill="none" strokeOpacity="0.15"
              animate={{ d: ["M-100,480 Q250,380 550,480 T1150,460 T1400,480","M-100,460 Q250,360 550,460 T1150,440 T1400,460","M-100,480 Q250,380 550,480 T1150,460 T1400,480"] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }} />
            <motion.path d="M-100,580 Q300,480 620,580 T1250,560 T1400,580" stroke="#D4A017" strokeWidth="40" fill="none" strokeOpacity="0.2"
              animate={{ d: ["M-100,580 Q300,480 620,580 T1250,560 T1400,580","M-100,600 Q300,500 620,600 T1250,580 T1400,600","M-100,580 Q300,480 620,580 T1250,560 T1400,580"] }}
              transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 2 }} />
          </svg>
        </motion.div>
      </div>

      <AnimatePresence initial={false} mode="wait">
        {currentScene === 0 && <Scene1 key="s1" />}
        {currentScene === 1 && <Scene2 key="s2" />}
        {currentScene === 2 && <Scene3 key="s3" />}
        {currentScene === 3 && <Scene4 key="s4" />}
        {currentScene === 4 && <Scene5 key="s5" />}
        {currentScene === 5 && <Scene6 key="s6" />}
        {currentScene === 6 && <Scene7 key="s7" />}
      </AnimatePresence>
    </div>
  );
}