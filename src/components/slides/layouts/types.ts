import type { AnimationIntensity, AssetRecord, SlideData } from '../../../types/slide';

export interface SlideLayoutProps {
  slide: SlideData;
  slideIndex: number; // 0-based
  assets: Record<string, AssetRecord>;
  editable: boolean;
  fontScale: number;
  intensity: AnimationIntensity;
  revealStep: number; // Infinity when all steps visible
  onUpdateSlide?: (updater: (s: SlideData) => SlideData) => void;
  onOpenLightbox?: (dataUrl: string, caption: string, sourcePage?: number) => void;
  onOpenCropStudio?: (target: 'cover' | 'infographic') => void;
}
