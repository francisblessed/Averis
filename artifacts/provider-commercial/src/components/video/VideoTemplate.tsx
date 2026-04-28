import { AnimatePresence, motion } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video/hooks';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';
import { Scene4 } from './video_scenes/Scene4';
import { Scene5 } from './video_scenes/Scene5';
import { Scene6 } from './video_scenes/Scene6';
import { Scene7 } from './video_scenes/Scene7';

const SCENE_DURATIONS = { 
  intro: 8000, 
  snapshot: 10000, 
  careplan: 12000, 
  ai: 10000, 
  rx: 10000,
  billing: 12000,
  outro: 13000
};

export default function VideoTemplate() {
  const { currentScene } = useVideoPlayer({ durations: SCENE_DURATIONS });

  return (
    <div className="relative w-full h-screen overflow-hidden bg-brand-dark">
      {/* Persistent Background Motion */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {/* We use an image or video generated earlier */}
        {currentScene === 3 && (
          <motion.img
            src={`${import.meta.env.BASE_URL}images/ai-nodes.png`}
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
          />
        )}
        
        {/* Video ambient background */}
        <motion.video
          src={`${import.meta.env.BASE_URL}videos/provider-ambient.mp4`}
          className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-lighten"
          autoPlay
          muted
          loop
          playsInline
        />

        <motion.div 
          className="absolute w-[800px] h-[800px] rounded-full opacity-10 blur-[80px]"
          style={{ background: 'radial-gradient(circle, var(--color-brand-gold), transparent)' }}
          animate={{ 
            x: ['-20%', '50%', '10%'], 
            y: ['10%', '60%', '20%'],
            scale: [1, 1.2, 0.8]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }} 
        />
        <motion.div 
          className="absolute w-[600px] h-[600px] rounded-full opacity-10 blur-[80px] right-0 bottom-0"
          style={{ background: 'radial-gradient(circle, var(--color-brand-teal), transparent)' }}
          animate={{ 
            x: ['20%', '-40%', '0%'], 
            y: ['-10%', '-50%', '10%'] 
          }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }} 
        />
      </div>

      <AnimatePresence initial={false} mode="wait">
        {currentScene === 0 && <Scene1 key="intro" />}
        {currentScene === 1 && <Scene2 key="snapshot" />}
        {currentScene === 2 && <Scene3 key="careplan" />}
        {currentScene === 3 && <Scene4 key="ai" />}
        {currentScene === 4 && <Scene5 key="rx" />}
        {currentScene === 5 && <Scene6 key="billing" />}
        {currentScene === 6 && <Scene7 key="outro" />}
      </AnimatePresence>
    </div>
  );
}
