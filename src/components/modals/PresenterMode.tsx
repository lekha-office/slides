import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  Grid,
  Maximize2,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  Timer,
  X,
  ZoomIn,
} from 'lucide-react';
import type { AssetRecord, DeckState } from '../../types/slide';
import { SlideStage } from '../slides/SlideStage';
import { formatSlideNumber, getRevealStepCount, toKhmerDigits } from '../../utils/khmer';

interface PresenterModeProps {
  isOpen: boolean;
  deck: DeckState;
  assets: Record<string, AssetRecord>;
  initialIndex: number;
  onClose: (finalSlideId: string) => void;
  onOpenLightbox: (dataUrl: string, caption: string, sourcePage?: number) => void;
}

/**
 * Classroom Presenter Mode (របៀបបង្រៀន):
 * Fullscreen 16:9 stage with keyboard navigation (←/→/Space, F, N, L, G, Z, Esc),
 * Click-to-Reveal step-by-step disclosure, Teacher Notes Drawer, Laser Spotlight cursor,
 * Quick Classroom Exercise Timer, and Slide Grid Overview.
 */
export const PresenterMode: React.FC<PresenterModeProps> = ({
  isOpen,
  deck,
  assets,
  initialIndex,
  onClose,
  onOpenLightbox,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [clickToReveal, setClickToReveal] = useState(deck.clickToReveal);
  const [revealStep, setRevealStep] = useState(deck.clickToReveal ? 1 : Number.POSITIVE_INFINITY);
  const [showNotes, setShowNotes] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [laserEnabled, setLaserEnabled] = useState(false);
  const [laserPos, setLaserPos] = useState({ x: -200, y: -200 });

  // Classroom Quick Timer (for group exercises)
  const [showTimer, setShowTimer] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(300); // 5 minutes default
  const [timerRunning, setTimerRunning] = useState(false);

  const slide = deck.slides[currentIndex] ?? deck.slides[0];
  const maxSteps = slide ? getRevealStepCount(slide) : 1;

  useEffect(() => {
    if (!isOpen) return;
    setCurrentIndex(initialIndex);
    setClickToReveal(deck.clickToReveal);
    setRevealStep(deck.clickToReveal ? 1 : Number.POSITIVE_INFINITY);
    setShowGrid(false);
  }, [isOpen, initialIndex, deck.clickToReveal]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const goToSlide = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(deck.slides.length - 1, idx));
      setCurrentIndex(clamped);
      setRevealStep(clickToReveal ? 1 : Number.POSITIVE_INFINITY);
    },
    [deck.slides.length, clickToReveal]
  );

  const handleNext = useCallback(() => {
    if (clickToReveal && revealStep < maxSteps) {
      setRevealStep((s) => s + 1);
      return;
    }
    if (currentIndex < deck.slides.length - 1) {
      goToSlide(currentIndex + 1);
    }
  }, [clickToReveal, revealStep, maxSteps, currentIndex, deck.slides.length, goToSlide]);

  const handlePrev = useCallback(() => {
    if (clickToReveal && revealStep > 1 && Number.isFinite(revealStep)) {
      setRevealStep((s) => s - 1);
      return;
    }
    if (currentIndex > 0) {
      goToSlide(currentIndex - 1);
    }
  }, [clickToReveal, revealStep, currentIndex, goToSlide]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleZoomCurrentInfographic = useCallback(() => {
    const asset = slide?.infographic?.assetId ? assets[slide.infographic.assetId] : undefined;
    if (asset) {
      onOpenLightbox(
        asset.dataUrl,
        slide.infographic?.caption || slide.title,
        slide.infographic?.sourcePage
      );
    }
  }, [slide, assets, onOpenLightbox]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Escape') {
        if (showGrid) {
          setShowGrid(false);
        } else {
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
          onClose(slide?.id ?? deck.selectedSlideId);
        }
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'n') {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === 'l') {
        setLaserEnabled((v) => !v);
      } else if (e.key.toLowerCase() === 'g') {
        setShowGrid((v) => !v);
      } else if (e.key.toLowerCase() === 'z') {
        handleZoomCurrentInfographic();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    handleNext,
    handlePrev,
    showGrid,
    onClose,
    slide,
    deck.selectedSlideId,
    toggleFullscreen,
    handleZoomCurrentInfographic,
  ]);

  if (!isOpen || !slide) return null;

  const mins = Math.floor(timerSeconds / 60);
  const secs = timerSeconds % 60;
  const formattedTimer = `${toKhmerDigits(String(mins).padStart(2, '0'))}:${toKhmerDigits(
    String(secs).padStart(2, '0')
  )}`;

  return (
    <div
      className={`fixed inset-0 z-[60] bg-[#0B0E24] flex flex-col select-none ${
        laserEnabled ? 'cursor-none' : ''
      }`}
      onPointerMove={(e) => {
        if (laserEnabled) setLaserPos({ x: e.clientX, y: e.clientY });
      }}
      role="dialog"
      aria-modal="true"
      aria-label="របៀបបង្រៀនពេញអេក្រង់"
    >
      {/* Subtle Laser Pointer / Spotlight Cursor */}
      {laserEnabled && (
        <div
          className="pointer-events-none fixed z-[80] -translate-x-1/2 -translate-y-1/2"
          style={{ left: laserPos.x, top: laserPos.y }}
          aria-hidden="true"
        >
          <div className="w-20 h-20 rounded-full border border-[#B6975B]/70 bg-[#B6975B]/15 flex items-center justify-center shadow-[0_0_28px_rgba(239,68,68,0.45)]">
            <div className="w-3.5 h-3.5 rounded-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.95)]" />
          </div>
        </div>
      )}

      {/* Main Presentation Stage + Optional Notes Drawer */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="flex-1 min-w-0 p-3 sm:p-5 flex items-center justify-center relative">
          <SlideStage
            slide={slide}
            slideIndex={currentIndex}
            assets={assets}
            editable={false}
            fontScale={deck.fontScale}
            intensity={deck.animationIntensity}
            transition={deck.globalTransition}
            revealStep={clickToReveal ? revealStep : Number.POSITIVE_INFINITY}
            onOpenLightbox={onOpenLightbox}
          />
        </div>

        {/* Teacher Notes Side Drawer */}
        {showNotes && (
          <aside className="w-80 lg:w-96 bg-[#161B45] border-l-2 border-[#B6975B] text-[#F4F1EA] p-5 flex flex-col gap-4 overflow-y-auto studio-scroll">
            <div className="flex items-center justify-between border-b border-[#B6975B]/40 pb-3">
              <span className="kh-heading font-bold text-sm text-[#B6975B]">
                កំណត់ចំណាំគ្រូបង្រៀន (ស្លាយ {formatSlideNumber(currentIndex + 1)})
              </span>
              <button
                type="button"
                aria-label="បិទកំណត់ចំណាំគ្រូ"
                onClick={() => setShowNotes(false)}
                className="text-[#ECE4D2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {slide.sourcePages && (
              <div className="text-xs kh-heading font-bold text-[#F4E6C3] bg-white/10 px-3 py-2 border border-[#B6975B]/40">
                ប្រភព៖ {slide.sourcePages} នៃសៀវភៅគោល
              </div>
            )}

            <div className="kh-body text-sm text-[#F4F1EA] leading-relaxed whitespace-pre-wrap">
              {slide.speakerNotes}
            </div>

            {slide.discussionQuestion && (
              <div className="p-3.5 bg-[#0F1336] border border-[#B6975B]/60">
                <div className="kh-heading font-bold text-xs text-[#B6975B] mb-1.5">
                  សំណួរពិភាក្សាថ្នាក់រៀន
                </div>
                <p className="kh-body text-sm text-[#F4E6C3]">{slide.discussionQuestion}</p>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Presenter Control Bar */}
      <div className="shrink-0 bg-[#161B45] border-t border-[#B6975B]/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-white">
        {/* Left: Slide Navigation & Reveal Step */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="ស្លាយមុន"
            onClick={handlePrev}
            disabled={currentIndex === 0 && (!clickToReveal || revealStep <= 1)}
            className="p-2 bg-white/10 hover:bg-white/20 disabled:opacity-40 rounded cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="kh-heading font-bold text-sm px-2 text-[#F4E6C3] kh-tabular">
            {formatSlideNumber(currentIndex + 1)} / {formatSlideNumber(deck.slides.length)}
          </span>
          <button
            type="button"
            aria-label="ស្លាយបន្ទាប់"
            onClick={handleNext}
            disabled={
              currentIndex >= deck.slides.length - 1 &&
              (!clickToReveal || revealStep >= maxSteps)
            }
            className="p-2 bg-white/10 hover:bg-white/20 disabled:opacity-40 rounded cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !clickToReveal;
              setClickToReveal(next);
              setRevealStep(next ? 1 : Number.POSITIVE_INFINITY);
            }}
            className={`ml-2 flex items-center gap-1.5 px-3 py-1.5 text-xs kh-heading font-bold rounded border cursor-pointer whitespace-nowrap ${
              clickToReveal
                ? 'bg-[#B6975B] text-[#161B45] border-[#B6975B]'
                : 'bg-white/10 text-[#F4F1EA] border-white/20 hover:bg-white/20'
            }`}
          >
            <Eye className="w-4 h-4" />
            បង្ហាញម្តងមួយជំហាន
            {clickToReveal && (
              <span className="kh-tabular">
                ({toKhmerDigits(Math.min(revealStep, maxSteps))}/{toKhmerDigits(maxSteps)})
              </span>
            )}
          </button>
        </div>

        {/* Center: Classroom Tools */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs kh-heading font-bold rounded cursor-pointer whitespace-nowrap ${
              showNotes ? 'bg-[#B6975B] text-[#161B45]' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <MessageSquareText className="w-4 h-4" />
            កំណត់ចំណាំគ្រូ (N)
          </button>

          <button
            type="button"
            onClick={() => setLaserEnabled((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs kh-heading font-bold rounded cursor-pointer whitespace-nowrap ${
              laserEnabled ? 'bg-red-600 text-white' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <Crosshair className="w-4 h-4" />
            ឡាស៊ែរ (L)
          </button>

          <button
            type="button"
            onClick={() => setShowTimer((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs kh-heading font-bold rounded cursor-pointer whitespace-nowrap ${
              showTimer ? 'bg-[#B6975B] text-[#161B45]' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <Timer className="w-4 h-4" />
            ម៉ោងលំហាត់
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs kh-heading font-bold rounded cursor-pointer whitespace-nowrap ${
              showGrid ? 'bg-[#B6975B] text-[#161B45]' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <Grid className="w-4 h-4" />
            មើលស្លាយទាំងអស់ (G)
          </button>

          {slide.infographic?.assetId && assets[slide.infographic.assetId] && (
            <button
              type="button"
              onClick={handleZoomCurrentInfographic}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs kh-heading font-bold rounded bg-white/10 hover:bg-white/20 cursor-pointer whitespace-nowrap"
            >
              <ZoomIn className="w-4 h-4" />
              ពង្រីករូប (Z)
            </button>
          )}
        </div>

        {/* Right: Fullscreen & Exit */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="ពេញអេក្រង់"
            onClick={toggleFullscreen}
            className="p-2 bg-white/10 hover:bg-white/20 rounded cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen?.().catch(() => {});
              }
              onClose(slide.id);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#B6975B] text-[#161B45] text-xs kh-heading font-bold rounded cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            ចាកចេញ (Esc)
          </button>
        </div>
      </div>

      {/* Floating Classroom Exercise Timer */}
      {showTimer && (
        <div className="fixed top-5 right-5 z-[75] bg-[#161B45] border-2 border-[#B6975B] px-5 py-3.5 shadow-2xl text-white flex items-center gap-4">
          <div>
            <div className="kh-heading text-[11px] text-[#B6975B] font-bold">
              នាឡិកាកំណត់ម៉ោងលំហាត់ក្រុម
            </div>
            <div className="kh-heading font-extrabold text-2xl text-[#F4E6C3] kh-tabular">
              {formattedTimer}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={timerRunning ? 'ផ្អាកនាឡិកា' : 'ចាប់ផ្តើមនាឡិកា'}
              onClick={() => setTimerRunning((r) => !r)}
              className="p-2 bg-[#B6975B] text-[#161B45] rounded cursor-pointer"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              aria-label="កំណត់ ៥ នាទីឡើងវិញ"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(300);
              }}
              className="p-2 bg-white/10 hover:bg-white/20 rounded cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setTimerSeconds((s) => s + 60)}
              className="px-2 py-1 text-xs kh-heading bg-white/10 hover:bg-white/20 rounded cursor-pointer"
            >
              +១នាទី
            </button>
          </div>
        </div>
      )}

      {/* Slide Grid Overview Overlay (Press G) */}
      {showGrid && (
        <div className="fixed inset-0 z-[75] bg-[#0B0E24]/95 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4 text-white">
            <h3 className="kh-heading font-bold text-lg text-[#F4E6C3]">
              ទិដ្ឋភាពស្លាយទាំងអស់ ({toKhmerDigits(deck.slides.length)} ស្លាយ)
            </h3>
            <button
              type="button"
              onClick={() => setShowGrid(false)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#B6975B] text-[#161B45] kh-heading font-bold text-xs rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
              បិទ
            </button>
          </div>
          <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 studio-scroll">
            {deck.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  goToSlide(idx);
                  setShowGrid(false);
                }}
                className={`text-left p-3.5 border-2 transition-all cursor-pointer ${
                  idx === currentIndex
                    ? 'bg-[#1E2559] border-[#B6975B]'
                    : 'bg-[#161B45] border-white/15 hover:border-[#B6975B]/70'
                }`}
              >
                <div className="flex items-center justify-between text-xs kh-heading font-bold text-[#B6975B] mb-1.5">
                  <span>ស្លាយ {formatSlideNumber(idx + 1)}</span>
                  <span className="truncate max-w-[140px]">{s.section}</span>
                </div>
                <div className="kh-heading font-bold text-sm text-white line-clamp-2">
                  {s.title}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
