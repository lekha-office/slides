import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Crop } from 'lucide-react';
import {
  DiagonalWireframe,
  EditableText,
  GoldAccentRule,
  GoldCornerBrackets,
  SPRING_CONFIG,
} from '../SlideMotifs';
import type { SlideLayoutProps } from './types';

/**
 * Layout 01 — Official Book Cover Slide (Split & Full-Canvas Modes) + Part/Chapter Dividers.
 */
export const Layout01CoverDivider: React.FC<SlideLayoutProps> = ({
  slide,
  assets,
  editable,
  fontScale,
  intensity,
  onUpdateSlide,
  onOpenCropStudio,
}) => {
  const isDivider = slide.variant === 'divider';
  const coverAsset = slide.infographic?.assetId ? assets[slide.infographic.assetId] : undefined;
  const coverMode = slide.coverMode ?? 'split';
  const showOverlay = slide.coverShowOverlayText !== false;
  const coverZoom = slide.coverZoom ?? 1;

  const updateField = <K extends keyof typeof slide>(field: K, value: (typeof slide)[K]) => {
    onUpdateSlide?.((prev) => ({ ...prev, [field]: value }));
  };

  // --- PART / CHAPTER DIVIDER VARIANT ---
  if (isDivider) {
    return (
      <div className="relative w-full h-full bg-[#161B45] text-[#F4F1EA] flex flex-col justify-center px-[130px] overflow-hidden">
        {/* Double Gold Perimeter Frame */}
        <div
          className="pointer-events-none absolute inset-[34px] border-2 border-[#B6975B]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-[48px] border border-[#B6975B]/45"
          aria-hidden="true"
        />
        <DiagonalWireframe position="top-right" opacity={0.22} />
        <DiagonalWireframe position="bottom-left" opacity={0.18} />

        <motion.div
          initial={intensity === 'off' ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_CONFIG[intensity]}
          className="relative z-10 max-w-[1380px]"
        >
          <EditableText
            value={slide.section}
            onChange={(val) => updateField('section', val)}
            editable={editable}
            className="kh-heading font-bold tracking-wide text-[#B6975B] mb-6"
            style={{ fontSize: `${Math.round(28 * fontScale)}px` }}
          />
          <EditableText
            as="h1"
            value={slide.title}
            onChange={(val) => updateField('title', val)}
            editable={editable}
            multiline
            className="kh-heading font-extrabold text-[#FFFFFF] mb-8"
            style={{ fontSize: `${Math.round(64 * fontScale)}px`, lineHeight: 1.4 }}
          />
          <div className="mb-8">
            <GoldAccentRule width={420} intensity={intensity} withDot />
          </div>
          {slide.subtitle && (
            <EditableText
              value={slide.subtitle}
              onChange={(val) => updateField('subtitle', val)}
              editable={editable}
              multiline
              className="kh-body text-[#ECE4D2] max-w-[1160px]"
              style={{ fontSize: `${Math.round(30 * fontScale)}px`, lineHeight: 1.75 }}
            />
          )}
        </motion.div>
      </div>
    );
  }

  // Stylized Book Cover Fallback when PDF cover hasn't been extracted yet
  const renderStylizedBookMockup = () => (
    <div className="relative w-full h-full bg-gradient-to-br from-[#1C2359] via-[#161B45] to-[#0D1130] flex flex-col justify-between p-10 text-center overflow-hidden">
      <div className="absolute inset-4 border-2 border-[#B6975B]/80 pointer-events-none" />
      <div className="absolute inset-7 border border-[#B6975B]/40 pointer-events-none" />
      <div className="relative z-10 pt-4">
        <div className="mx-auto w-20 h-20 rounded-full border-2 border-[#B6975B] bg-[#161B45] flex items-center justify-center mb-4">
          <BookOpen className="w-10 h-10 text-[#B6975B]" />
        </div>
        <div className="kh-heading text-[#B6975B] font-bold text-[20px]">
          ក្រសួងមហាផ្ទៃ
        </div>
        <div className="kh-heading text-[#F4F1EA] font-semibold text-[18px] mt-1">
          សាលាជាតិរដ្ឋបាលមូលដ្ឋាន
        </div>
      </div>

      <div className="relative z-10 my-auto px-4">
        <div className="w-24 h-[2px] bg-[#B6975B] mx-auto mb-5" />
        <div className="kh-heading text-white font-extrabold text-[27px] leading-[1.5]">
          សៀវភៅគោលស្តីពី
        </div>
        <div className="kh-heading text-[#F4E6C3] font-extrabold text-[28px] leading-[1.55] mt-2">
          «មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI) សម្រាប់ការងារប្រចាំថ្ងៃប្រកបដោយប្រសិទ្ធភាព»
        </div>
        <div className="w-24 h-[2px] bg-[#B6975B] mx-auto mt-5" />
      </div>

      <div className="relative z-10 pb-4">
        <div className="kh-body text-[#ECE4D2] text-[18px]">
          រៀបចំដោយ៖ លោក លី ពៅមណីរត្ន
        </div>
        <div className="kh-heading text-[#B6975B] font-bold text-[20px] mt-1">
          ឆ្នាំ២០២៦
        </div>
      </div>
    </div>
  );

  // --- MODE 2: FULL-CANVAS BOOK COVER ---
  if (coverMode === 'full') {
    return (
      <div className="relative w-full h-full bg-[#161B45] text-[#F4F1EA] flex items-center justify-center overflow-hidden">
        <div
          className="pointer-events-none absolute inset-[26px] border border-[#B6975B]/55"
          aria-hidden="true"
        />
        <DiagonalWireframe position="top-right" opacity={0.2} />
        <DiagonalWireframe position="bottom-left" opacity={0.2} />

        {/* Atmospheric radial backdrop */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(182,151,91,0.18) 0%, rgba(22,27,69,0.92) 68%)',
          }}
        />

        {/* Centered Full-Height Book Cover */}
        <motion.div
          initial={intensity === 'off' ? false : { opacity: 0, scale: 0.94, rotateY: -8 }}
          animate={{ opacity: 1, scale: 1, rotateY: 0 }}
          transition={SPRING_CONFIG[intensity]}
          className="relative z-10 h-[960px] aspect-[0.71] p-[6px] bg-gradient-to-br from-[#D8BC82] via-[#B6975B] to-[#8A6D3B] shadow-[0_32px_90px_rgba(0,0,0,0.65)] overflow-hidden"
        >
          <div className="relative w-full h-full bg-[#0F1336] overflow-hidden">
            {coverAsset ? (
              <img
                src={coverAsset.dataUrl}
                alt="ក្របមុខសៀវភៅគោលផ្លូវការ"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain transition-transform duration-300"
                style={{ transform: `scale(${coverZoom})` }}
              />
            ) : (
              renderStylizedBookMockup()
            )}
            {intensity !== 'off' && (
              <div
                className="pointer-events-none absolute inset-y-0 w-[160px] bg-gradient-to-r from-transparent via-[#F9F7F2]/30 to-transparent animate-gold-shimmer"
                aria-hidden="true"
              />
            )}
          </div>
        </motion.div>

        {/* Optional Bottom Overlay Strip */}
        {showOverlay && (
          <div className="absolute bottom-[46px] left-[76px] right-[76px] z-20 flex items-end justify-between pointer-events-auto">
            <div className="bg-[#161B45]/90 border border-[#B6975B]/70 px-8 py-4 max-w-[620px]">
              <EditableText
                value={slide.presenter || 'វគ្គបណ្តុះបណ្តាលមន្ត្រីរដ្ឋបាល'}
                onChange={(val) => updateField('presenter', val)}
                editable={editable}
                className="kh-heading font-bold text-[#F4F1EA]"
                style={{ fontSize: `${Math.round(22 * fontScale)}px` }}
              />
              <EditableText
                value={slide.dateLabel || 'ឆ្នាំ២០២៦'}
                onChange={(val) => updateField('dateLabel', val)}
                editable={editable}
                className="kh-body text-[#B6975B] mt-1"
                style={{ fontSize: `${Math.round(20 * fontScale)}px` }}
              />
            </div>

            {editable && onOpenCropStudio && (
              <button
                type="button"
                onClick={() => onOpenCropStudio('cover')}
                className="flex items-center gap-2 bg-[#B6975B] text-[#161B45] px-5 py-3 rounded font-kh-display font-bold text-[20px] shadow-lg hover:bg-[#c8aa6d] transition-colors cursor-pointer"
              >
                <Crop className="w-5 h-5" />
                ប្តូរ ឬកាត់ក្របសៀវភៅ
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // --- MODE 1 (DEFAULT): HERITAGE BOOK-COVER SPLIT (42% Cover Left / 58% Metadata Right) ---
  return (
    <div className="relative w-full h-full bg-[#161B45] text-[#F4F1EA] flex items-center overflow-hidden">
      {/* Double Gold Perimeter Frame */}
      <div
        className="pointer-events-none absolute inset-[28px] border-2 border-[#B6975B]/85"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-[40px] border border-[#B6975B]/35"
        aria-hidden="true"
      />
      <DiagonalWireframe position="top-right" opacity={0.22} />
      <DiagonalWireframe position="bottom-left" opacity={0.18} />

      {/* LEFT 42%: Uncropped Official Book Cover in Antique Gold Bezel */}
      <div className="relative z-10 w-[42%] h-full flex flex-col items-center justify-center pl-[74px] pr-[36px]">
        <motion.div
          initial={
            intensity === 'off' ? false : { opacity: 0, x: -30, rotateY: -12, scale: 0.94 }
          }
          animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
          transition={
            intensity === 'off'
              ? { duration: 0 }
              : { type: 'spring', stiffness: 200, damping: 22, delay: 0.08 }
          }
          style={{ perspective: 1200 }}
          className="relative w-full max-w-[600px] aspect-[0.71] p-[7px] bg-gradient-to-br from-[#DFC58E] via-[#B6975B] to-[#7D612D] shadow-[0_28px_72px_rgba(0,0,0,0.6)]"
        >
          <div className="relative w-full h-full bg-[#0F1336] overflow-hidden">
            {coverAsset ? (
              <img
                src={coverAsset.dataUrl}
                alt="ក្របមុខសៀវភៅគោលផ្លូវការ"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
                style={{ transform: `scale(${coverZoom})` }}
              />
            ) : (
              renderStylizedBookMockup()
            )}
            {/* Gold shimmer sweep on reveal */}
            {intensity !== 'off' && (
              <div
                className="pointer-events-none absolute inset-y-0 w-[140px] bg-gradient-to-r from-transparent via-[#F9F7F2]/30 to-transparent animate-gold-shimmer"
                aria-hidden="true"
              />
            )}
          </div>
          {/* Subtle book spine edge shadow */}
          <div
            className="pointer-events-none absolute inset-y-[7px] left-[7px] w-[14px] bg-gradient-to-r from-black/35 to-transparent"
            aria-hidden="true"
          />
        </motion.div>
      </div>

      {/* RIGHT 58%: Editable Institutional Metadata, Title, Subtitle, Author & Presenter */}
      <div className="relative z-10 w-[58%] h-full flex flex-col justify-center pl-[44px] pr-[96px]">
        <motion.div
          initial={intensity === 'off' ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_CONFIG[intensity]}
        >
          <EditableText
            value={slide.institution || 'ក្រសួងមហាផ្ទៃ — សាលាជាតិរដ្ឋបាលមូលដ្ឋាន (ស.ជ.រ.ម.)'}
            onChange={(val) => updateField('institution', val)}
            editable={editable}
            className="kh-heading font-bold text-[#B6975B] tracking-wide mb-5"
            style={{ fontSize: `${Math.round(26 * fontScale)}px` }}
          />

          <EditableText
            as="h1"
            value={slide.title}
            onChange={(val) => updateField('title', val)}
            editable={editable}
            multiline
            className="kh-heading font-extrabold text-[#FFFFFF] mb-5"
            style={{ fontSize: `${Math.round(62 * fontScale)}px`, lineHeight: 1.38 }}
          />

          {slide.subtitle && (
            <EditableText
              value={slide.subtitle}
              onChange={(val) => updateField('subtitle', val)}
              editable={editable}
              multiline
              className="kh-heading font-semibold text-[#ECE4D2] mb-8"
              style={{ fontSize: `${Math.round(34 * fontScale)}px`, lineHeight: 1.5 }}
            />
          )}

          <div className="mb-9">
            <GoldAccentRule width={340} intensity={intensity} withDot />
          </div>

          {/* Institutional Metadata Card with Gold Inner Corner Brackets */}
          <div className="relative bg-[#1E2559]/75 border border-[#B6975B]/45 px-10 py-8">
            <GoldCornerBrackets color="#B6975B" inset={10} size={16} />
            <div className="space-y-3">
              <EditableText
                value={slide.author || 'រៀបចំដោយ៖ លោក លី ពៅមណីរត្ន'}
                onChange={(val) => updateField('author', val)}
                editable={editable}
                className="kh-heading font-bold text-[#F4E6C3]"
                style={{ fontSize: `${Math.round(28 * fontScale)}px` }}
              />
              <EditableText
                value={slide.presenter || 'វគ្គបណ្តុះបណ្តាលមន្ត្រីរដ្ឋបាលថ្នាក់ជាតិ និងថ្នាក់ក្រោមជាតិ'}
                onChange={(val) => updateField('presenter', val)}
                editable={editable}
                className="kh-body text-[#F4F1EA]"
                style={{ fontSize: `${Math.round(24 * fontScale)}px` }}
              />
              <EditableText
                value={slide.dateLabel || 'ឆ្នាំ២០២៦ • រាជធានីភ្នំពេញ'}
                onChange={(val) => updateField('dateLabel', val)}
                editable={editable}
                className="kh-body text-[#B6975B]"
                style={{ fontSize: `${Math.round(22 * fontScale)}px` }}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
