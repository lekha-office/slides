import React, { useState } from 'react';
import {
  Crop,
  Eye,
  LayoutGrid,
  Loader2,
  Minus,
  Plus,
  Redo2,
  Sparkles,
  Undo2,
  Wand2,
} from 'lucide-react';
import type {
  AnimationIntensity,
  SlideData,
  SlideLayoutId,
  TransitionPreset,
} from '../../types/slide';
import { LAYOUT_METADATA, toKhmerDigits } from '../../utils/khmer';

interface SlideEditorToolbarProps {
  slide: SlideData;
  isFirstSlide: boolean;
  canUndo: boolean;
  canRedo: boolean;
  fontScale: number;
  globalTransition: TransitionPreset;
  animationIntensity: AnimationIntensity;
  clickToReveal: boolean;
  isAiBusy: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSwitchLayout: (layout: SlideLayoutId) => void;
  onToggleCoverMode: () => void;
  onToggleCoverOverlay: () => void;
  onChangeTransition: (t: TransitionPreset) => void;
  onChangeIntensity: (i: AnimationIntensity) => void;
  onChangeFontScale: (scale: number) => void;
  onToggleClickToReveal: () => void;
  onOpenCropStudio: (target: 'cover' | 'infographic') => void;
  onAiAction: (action: 'polish' | 'simplify' | 'split' | 'notes') => void;
}

/**
 * Contextual Per-Slide WYSIWYG Editing Toolbar positioned cleanly above the 16:9 slide canvas.
 */
export const SlideEditorToolbar: React.FC<SlideEditorToolbarProps> = ({
  slide,
  isFirstSlide,
  canUndo,
  canRedo,
  fontScale,
  globalTransition,
  animationIntensity,
  clickToReveal,
  isAiBusy,
  onUndo,
  onRedo,
  onSwitchLayout,
  onToggleCoverMode,
  onToggleCoverOverlay,
  onChangeTransition,
  onChangeIntensity,
  onChangeFontScale,
  onToggleClickToReveal,
  onOpenCropStudio,
  onAiAction,
}) => {
  const [showAiMenu, setShowAiMenu] = useState(false);

  return (
    <div className="shrink-0 bg-[#FFFFFF] border-b border-[#D8CEBC] px-3 py-1.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-1.5 text-xs">
      {/* Left Controls: Undo/Redo + Layout Switcher + Slide 1 Cover Mode */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center border border-[#D8CEBC] bg-[#FAF8F3]">
          <button
            type="button"
            aria-label="ត្រឡប់ក្រោយ (Undo)"
            onClick={onUndo}
            disabled={!canUndo}
            title="ត្រឡប់ក្រោយ (Ctrl+Z)"
            className="p-1.5 text-[#161B45] hover:bg-[#ECE4D2] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="ធ្វើឡើងវិញ (Redo)"
            onClick={onRedo}
            disabled={!canRedo}
            title="ធ្វើឡើងវិញ (Ctrl+Y)"
            className="p-1.5 text-[#161B45] border-l border-[#D8CEBC] hover:bg-[#ECE4D2] disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Layout Selector (1-10) */}
        <div className="flex items-center gap-1 border border-[#D8CEBC] bg-[#FAF8F3] px-1.5 py-1">
          <LayoutGrid className="w-3.5 h-3.5 text-[#8A6D3B] shrink-0" />
          <select
            aria-label="ជ្រើសរើសទម្រង់ស្លាយ"
            value={slide.layout}
            onChange={(e) => onSwitchLayout(Number(e.target.value) as SlideLayoutId)}
            className="bg-transparent kh-heading font-bold text-[#161B45] focus:outline-none cursor-pointer max-w-[148px]"
          >
            {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as SlideLayoutId[]).map((id) => (
              <option key={id} value={id}>
                {LAYOUT_METADATA[id].shortKm}
              </option>
            ))}
          </select>
        </div>

        {/* Slide 1 Cover Display Mode Switcher */}
        {isFirstSlide && slide.layout === 1 && slide.variant !== 'divider' && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleCoverMode}
              className="px-2 py-1 bg-[#161B45] text-[#F4E6C3] border border-[#B6975B] kh-heading font-bold hover:bg-[#232b68] cursor-pointer whitespace-nowrap"
            >
              {slide.coverMode === 'full' ? 'ក្របអមចំណងជើង' : 'ក្របពេញអេក្រង់'}
            </button>
            {slide.coverMode === 'full' && (
              <button
                type="button"
                onClick={onToggleCoverOverlay}
                className="px-2 py-1 bg-[#ECE4D2] border border-[#B6975B] text-[#161B45] kh-heading font-bold cursor-pointer whitespace-nowrap"
              >
                {slide.coverShowOverlayText !== false ? 'លាក់អក្សរ' : 'បង្ហាញអក្សរ'}
              </button>
            )}
          </div>
        )}

        {/* PDF Infographic / Cover Crop Studio Button */}
        <button
          type="button"
          onClick={() =>
            onOpenCropStudio(isFirstSlide && slide.layout === 1 ? 'cover' : 'infographic')
          }
          title="ជ្រើសរើស/កាត់ Infographic ពីសៀវភៅ PDF"
          className="flex items-center gap-1 px-2 py-1 bg-[#ECE4D2] border border-[#B6975B] text-[#161B45] kh-heading font-bold hover:bg-[#e3d7be] cursor-pointer whitespace-nowrap"
        >
          <Crop className="w-3.5 h-3.5 text-[#8A6D3B] shrink-0" />
          {isFirstSlide && slide.layout === 1 ? 'កាត់ក្រប PDF' : 'កាត់ Infographic PDF'}
        </button>
      </div>

      {/* Right Controls: Font Booster, Animation, Transition, Click-to-Reveal, AI Edit */}
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Classroom Font Booster A- / A+ */}
        <div className="flex items-center border border-[#D8CEBC] bg-[#FAF8F3]">
          <button
            type="button"
            aria-label="បង្រួមទំហំអក្សរ"
            onClick={() => onChangeFontScale(fontScale - 0.05)}
            disabled={fontScale <= 0.9}
            className="px-1.5 py-1 text-[#161B45] font-bold hover:bg-[#ECE4D2] disabled:opacity-40 cursor-pointer flex items-center"
          >
            <Minus className="w-3 h-3" />
            <span>A</span>
          </button>
          <span className="px-1 text-[11px] kh-heading font-bold text-[#8A6D3B] kh-tabular border-x border-[#D8CEBC]">
            {toKhmerDigits(Math.round(fontScale * 100))}%
          </span>
          <button
            type="button"
            aria-label="ពង្រីកទំហំអក្សរ"
            onClick={() => onChangeFontScale(fontScale + 0.05)}
            disabled={fontScale >= 1.25}
            className="px-1.5 py-1 text-[#161B45] font-bold hover:bg-[#ECE4D2] disabled:opacity-40 cursor-pointer flex items-center"
          >
            <span>A</span>
            <Plus className="w-3 h-3" />
          </button>
        </div>

        {/* Transition Selector */}
        <select
          aria-label="បែបផែនប្តូរស្លាយ"
          value={globalTransition}
          onChange={(e) => onChangeTransition(e.target.value as TransitionPreset)}
          className="px-1.5 py-1 border border-[#D8CEBC] bg-[#FAF8F3] kh-heading font-bold text-[#161B45] cursor-pointer"
        >
          <option value="glide">ប្តូរ៖ Glide</option>
          <option value="flip3d">ប្តូរ៖ 3D Flip</option>
          <option value="zoom">ប្តូរ៖ Zoom</option>
          <option value="curtain">ប្តូរ៖ Curtain</option>
        </select>

        {/* Animation Intensity */}
        <select
          aria-label="កម្រិតចលនា"
          value={animationIntensity}
          onChange={(e) => onChangeIntensity(e.target.value as AnimationIntensity)}
          className="px-1.5 py-1 border border-[#D8CEBC] bg-[#FAF8F3] kh-heading font-bold text-[#161B45] cursor-pointer"
        >
          <option value="energetic">ចលនា៖ រស់រវើក</option>
          <option value="executive">ចលនា៖ ផ្លូវការ</option>
          <option value="off">ចលនា៖ បិទ</option>
        </select>

        {/* Click-to-Reveal Toggle */}
        <button
          type="button"
          onClick={onToggleClickToReveal}
          title="បង្ហាញម្តងមួយជំហានពេលបង្រៀន"
          className={`flex items-center gap-1 px-2 py-1 border kh-heading font-bold cursor-pointer whitespace-nowrap ${
            clickToReveal
              ? 'bg-[#161B45] text-[#F4E6C3] border-[#B6975B]'
              : 'bg-[#FAF8F3] text-[#161B45] border-[#D8CEBC] hover:bg-[#ECE4D2]'
          }`}
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          ម្តងមួយជំហាន
        </button>

        {/* Ask Gemini AI to Polish / Simplify / Split */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAiMenu((v) => !v)}
            disabled={isAiBusy}
            className="flex items-center gap-1 px-2.5 py-1 bg-[#161B45] text-[#F4E6C3] border border-[#B6975B] kh-heading font-bold hover:bg-[#232b68] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isAiBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B6975B]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#B6975B]" />
            )}
            កែដោយ AI
          </button>

          {showAiMenu && !isAiBusy && (
            <div className="absolute right-0 mt-1.5 w-60 bg-white border-2 border-[#B6975B] shadow-xl z-40 py-1">
              {[
                { key: 'polish' as const, label: 'កែលម្អភាសាខ្មែរផ្លូវការ' },
                { key: 'simplify' as const, label: 'បង្រួមឱ្យស្រួលអានលើអេក្រង់' },
                { key: 'split' as const, label: 'បំបែកជា ២ ស្លាយ (១/២, ២/២)' },
                { key: 'notes' as const, label: 'បន្ថែមកំណត់ចំណាំគ្រូ & សំណួរ' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setShowAiMenu(false);
                    onAiAction(opt.key);
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-xs kh-heading font-bold text-[#161B45] hover:bg-[#ECE4D2] flex items-center gap-2 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5 text-[#8A6D3B] shrink-0" />
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
