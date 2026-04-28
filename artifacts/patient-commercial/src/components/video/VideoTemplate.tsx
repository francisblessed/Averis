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
        
        {/* Background 2: Cream Teal */}
        <motion.div 
          className="absolute inset-0"
          animate={{ opacity: showCreamTealBg ? 0.4 : 0, scale: showCreamTealBg ? 1 : 1.05 }}
          transition={{ duration: 1.5, ease: 'easeInOut' }}
        >
          <img src={`${import.meta.env.BASE_URL}images/bg-cream-teal.png`} alt="" className="w-full h-full object-cover mix-blend-multiply" />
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