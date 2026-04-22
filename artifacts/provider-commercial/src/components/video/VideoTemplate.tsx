import { AnimatePresence, motion } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';
import { Scene4 } from './video_scenes/Scene4';
import { Scene5 } from './video_scenes/Scene5';

const SCENE_DURATIONS = { 
  hook: 4500, 
  match: 4500, 
  trust: 4000, 
  grow: 4500, 
  outro: 5000 
};

export default function VideoTemplate() {
  const { currentScene } = useVideoPlayer({ durations: SCENE_DURATIONS });

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0A1628]">
      {/* Persistent Background Motion */}
      <div className="absolute inset-0 pointer-events-none">
        <motion.div 
          className="absolute w-[800px] h-[800px] rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #00B4A0, transparent)' }}
          animate={{ 
            x: ['-20%', '50%', '10%'], 
            y: ['10%', '60%', '20%'],
            scale: [1, 1.2, 0.8]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }} 
        />
        <motion.div 
          className="absolute w-[600px] h-[600px] rounded-full opacity-10 blur-3xl right-0 bottom-0"
          style={{ background: 'radial-gradient(circle, #E87040, transparent)' }}
          animate={{ 
            x: ['20%', '-40%', '0%'], 
            y: ['-10%', '-50%', '10%'] 
          }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }} 
        />
      </div>

      <AnimatePresence initial={false} mode="popLayout">
        {currentScene === 0 && <Scene1 key="hook" />}
        {currentScene === 1 && <Scene2 key="match" />}
        {currentScene === 2 && <Scene3 key="trust" />}
        {currentScene === 3 && <Scene4 key="grow" />}
        {currentScene === 4 && <Scene5 key="outro" />}
      </AnimatePresence>
    </div>
  );
}
