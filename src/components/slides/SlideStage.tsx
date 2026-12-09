import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  AnimationIntensity,
  AssetRecord,
  SlideData,
  TransitionPreset,
} from '../../types/slide';
import { SlideRenderer } from './SlideRenderer';

interface SlideStageProps {
  slide: SlideData;
  slideIndex: number;
  assets: Record<string, AssetRecord>;
  editable: boolean;
  fontScale: number;
  intensity: AnimationIntensity;
  transition: TransitionPreset;
  revealStep: number;
  onUpdateSlide?: (updater: (s: SlideData) => SlideData) => void;
  onOpenLightbox?: (dataUrl: string, caption: string, sourcePage?: number) => void;
  onOpenCropStudio?: (target: 'cover' | 'infographic') => void;
  className?: string;
}

function getTransitionVariants(preset: TransitionPreset, intensity: AnimationIntensity) {
  if (intensity === 'off') {
    return {
      initial: { opacity: 1 },
      animate: { opacity: 1 },
      exit: { opacity: 1 },
      transition: { duration: 0 },
    };
  }
  const duration = intensity === 'energetic' ? 0.42 : 0.34;
  switch (preset) {
    case 'flip3d':
      return {
        initial: { opacity: 0, rotateY: 22, scale: 0.94 },
        animate: { opacity: 1, rotateY: 0, scale: 1 },
        exit: { opacity: 0, rotateY: -22, scale: 0.94 },
        transition: { duration, ease: [0.16, 1, 0.3, 1] as const },
      };
    case 'zoom':
      return {
        initial: { opacity: 0, scale: 1.06 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.95 },
        transition: { duration, ease: [0.16, 1, 0.3, 1] as const },
      };
    case 'curtain':
      return {
        initial: { opacity: 0, clipPath: 'inset(0% 50% 0% 50%)' },
        animate: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' },
        exit: { opacity: 0, clipPath: 'inset(0% 0% 0% 0%)' },
        transition: { duration: duration + 0.08, ease: [0.22, 1, 0.36, 1] as const },
      };
    case 'glide':
    default:
      return {
        initial: { opacity: 0, x: 48 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -36 },
        transition: { duration, ease: [0.16, 1, 0.3, 1] as const },
      };
  }
}

/**
 * Responsive 16:9 Stage that scales the exact 1920x1080 coordinate slide cleanly
 * to fit any viewport, editor pane, or fullscreen classroom projector without distortion.
 */
export const SlideStage: React.FC<SlideStageProps> = ({
  slide,
  slideIndex,
  assets,
  editable,
  fontScale,
  intensity,
  transition,
  revealStep,
  onUpdateSlide,
  onOpenLightbox,
  onOpenCropStudio,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const s = Math.min(rect.width / 1920, rect.height / 1080);
      setScale(s);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const activePreset = slide.transition ?? transition;
  const effectiveIntensity = editable ? 'off' : intensity;
  const motionCfg = getTransitionVariants(activePreset, editable ? 'executive' : intensity);
  const stageTransition = editable ? { duration: 0.15, ease: [0.16, 1, 0.3, 1] as const } : motionCfg.transition;

  return (
    <div
      ref={containerRef}
      data-testid="slide-stage"
      className={`relative w-full h-full flex items-center justify-center overflow-hidden ${className}`}
      style={{ perspective: 1800 }}
    >
      <div
        className="relative shadow-[0_18px_60px_rgba(22,27,69,0.22)] ring-1 ring-[#161B45]/15 bg-[#161B45] overflow-hidden"
        style={{
          width: `${Math.round(1920 * scale)}px`,
          height: `${Math.round(1080 * scale)}px`,
        }}
      >
        <div
          style={{
            width: '1920px',
            height: '1080px',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={editable ? { opacity: 0 } : motionCfg.initial}
              animate={editable ? { opacity: 1 } : motionCfg.animate}
              exit={editable ? { opacity: 0 } : motionCfg.exit}
              transition={stageTransition}
              className="w-[1920px] h-[1080px]"
            >
              <SlideRenderer
                slide={slide}
                slideIndex={slideIndex}
                assets={assets}
                editable={editable}
                fontScale={fontScale}
                intensity={effectiveIntensity}
                revealStep={revealStep}
                onUpdateSlide={onUpdateSlide}
                onOpenLightbox={onOpenLightbox}
                onOpenCropStudio={onOpenCropStudio}
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
