import React from 'react';
import { motion } from 'motion/react';
import { Crop, ZoomIn } from 'lucide-react';
import {
  DiagonalWireframe,
  EditableText,
  GoldAccentRule,
  GoldCornerBrackets,
  SPRING_CONFIG,
} from '../SlideMotifs';
import { formatKhmerQuote, toKhmerDigits } from '../../../utils/khmer';
import type { SlideLayoutProps } from './types';

/**
 * Layout 10 — Dual Archetype:
 *   1. Closing Roadmap (`variant === 'closing-roadmap'`): Deep Royal Navy Closing Slide with
 *      Left 3-step vertical gold timeline Roadmap + Right core quote in Khmer guillemets « ... ».
 *   2. Split Infographic + Takeaways (`variant === 'split-infographic'`): 60% Left Infographic +
 *      40% Right 3-4 teaching takeaway cards.
 */
export const Layout10SplitClosing: React.FC<SlideLayoutProps> = ({
  slide,
  assets,
  editable,
  fontScale,
  intensity,
  revealStep,
  onUpdateSlide,
  onOpenLightbox,
  onOpenCropStudio,
}) => {
  const isClosing = slide.variant === 'closing-roadmap';
  const items = (slide.items ?? []).slice(0, 4);

  const updateItem = (idx: number, patch: Partial<(typeof items)[number]>) => {
    onUpdateSlide?.((prev) => ({
      ...prev,
      items: (prev.items ?? []).map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  // --- VARIANT A: DEEP ROYAL NAVY CLOSING ROADMAP ---
  if (isClosing) {
    const quoteVisible = revealStep > items.length;

    return (
      <div className="relative w-full h-full bg-[#161B45] text-[#F4F1EA] flex flex-col justify-between px-[96px] py-[74px] overflow-hidden">
        <div
          className="pointer-events-none absolute inset-[26px] border-2 border-[#B6975B]/80"
          aria-hidden="true"
        />
        <DiagonalWireframe position="top-right" opacity={0.22} />
        <DiagonalWireframe position="bottom-left" opacity={0.18} />

        {/* Header */}
        <div className="relative z-10">
          <div
            className="kh-heading font-bold text-[#B6975B] mb-2"
            style={{ fontSize: `${Math.round(21 * fontScale)}px` }}
          >
            {slide.breadcrumb}
          </div>
          <EditableText
            as="h2"
            value={slide.title}
            onChange={(val) => onUpdateSlide?.((p) => ({ ...p, title: val }))}
            editable={editable}
            className="kh-heading font-extrabold text-[#FFFFFF] mb-3"
            style={{ fontSize: `${Math.round(46 * fontScale)}px` }}
          />
          <GoldAccentRule width={300} intensity={intensity} withDot />
        </div>

        {/* Main 2-Column Closing Content */}
        <div className="relative z-10 flex-1 grid grid-cols-12 gap-12 items-center mt-6">
          {/* Left 7 Cols: 3-Step Vertical Gold Timeline Roadmap */}
          <div className="col-span-7 relative pl-12">
            {/* Vertical Gold Timeline Line */}
            <div
              className="absolute left-[18px] top-6 bottom-6 w-[3px] bg-[#B6975B]/75"
              aria-hidden="true"
            />

            <div className="space-y-8">
              {items.slice(0, 3).map((item, idx) => {
                const isVisible = idx < revealStep;
                return (
                  <motion.div
                    key={item.id}
                    initial={intensity === 'off' ? false : { opacity: 0, x: -24 }}
                    animate={{ opacity: isVisible ? 1 : 0.1, x: 0 }}
                    transition={{
                      ...SPRING_CONFIG[intensity],
                      delay: intensity === 'off' ? 0 : idx * 0.14,
                    }}
                    className="relative bg-[#1E2559]/85 border border-[#B6975B]/55 px-8 py-6"
                  >
                    {/* Gold Timeline Node */}
                    <div
                      className="absolute -left-[46px] top-7 w-[28px] h-[28px] rounded-full bg-[#B6975B] border-4 border-[#161B45] flex items-center justify-center"
                      aria-hidden="true"
                    />
                    <EditableText
                      value={item.badge || `ជំហានទី ${toKhmerDigits(idx + 1)}`}
                      onChange={(val) => updateItem(idx, { badge: val })}
                      editable={editable}
                      className="kh-heading font-bold text-[#B6975B] mb-1"
                      style={{ fontSize: `${Math.round(21 * fontScale)}px` }}
                    />
                    <EditableText
                      as="h3"
                      value={item.title}
                      onChange={(val) => updateItem(idx, { title: val })}
                      editable={editable}
                      className="kh-heading font-extrabold text-[#FFFFFF] mb-2"
                      style={{ fontSize: `${Math.round(29 * fontScale)}px` }}
                    />
                    {item.description && (
                      <EditableText
                        as="p"
                        value={item.description}
                        onChange={(val) => updateItem(idx, { description: val })}
                        editable={editable}
                        multiline
                        className="kh-body text-[#ECE4D2]"
                        style={{ fontSize: `${Math.round(23 * fontScale)}px`, lineHeight: 1.72 }}
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: Core Institutional Quote in Khmer Guillemets « ... » */}
          <motion.div
            initial={intensity === 'off' ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: quoteVisible ? 1 : 0.12, scale: 1 }}
            transition={{ ...SPRING_CONFIG[intensity], delay: intensity === 'off' ? 0 : 0.35 }}
            className="col-span-5 relative bg-[#0F1336]/90 border-2 border-[#B6975B] p-12 shadow-2xl"
          >
            <GoldCornerBrackets color="#B6975B" inset={14} size={22} />

            <div className="text-[#B6975B] font-kh-display font-extrabold text-[64px] leading-none mb-4">
              «
            </div>
            <EditableText
              as="p"
              value={formatKhmerQuote(
                slide.quoteText ||
                  'បញ្ញាសិប្បនិម្មិតជាឧបករណ៍ដ៏មានអានុភាព ប៉ុន្តែបញ្ញា និងក្រមសីលធម៌របស់មនុស្សគឺជាអ្នកដឹកនាំ។'
              )}
              onChange={(val) => onUpdateSlide?.((p) => ({ ...p, quoteText: val }))}
              editable={editable}
              multiline
              className="kh-heading font-bold text-[#FFFFFF] mb-8"
              style={{ fontSize: `${Math.round(30 * fontScale)}px`, lineHeight: 1.65 }}
            />
            <div className="w-24 h-[3px] bg-[#B6975B] mb-5" />
            <EditableText
              value={slide.quoteAuthor || 'សាលាជាតិរដ្ឋបាលមូលដ្ឋាន • ក្រសួងមហាផ្ទៃ'}
              onChange={(val) => onUpdateSlide?.((p) => ({ ...p, quoteAuthor: val }))}
              editable={editable}
              className="kh-body text-[#F4E6C3]"
              style={{ fontSize: `${Math.round(22 * fontScale)}px` }}
            />
          </motion.div>
        </div>
      </div>
    );
  }

  // --- VARIANT B: 60/40 SPLIT INFOGRAPHIC + TEACHING TAKEAWAYS ---
  const asset = slide.infographic?.assetId ? assets[slide.infographic.assetId] : undefined;
  const caption = slide.infographic?.caption || 'រូបភាព Infographic ពីសៀវភៅគោល';

  return (
    <div className="w-full h-full grid grid-cols-12 gap-10 items-stretch pt-2">
      {/* Left 7 Cols (~60%): Infographic Showcase */}
      <motion.div
        initial={intensity === 'off' ? false : { opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={SPRING_CONFIG[intensity]}
        className="col-span-7 relative bg-[#FFFFFF] border-2 border-[#B6975B] p-4 shadow-md flex flex-col"
      >
        <GoldCornerBrackets color="#B6975B" inset={10} size={16} />
        <div className="relative flex-1 bg-[#FAF8F3] flex items-center justify-center overflow-hidden">
          {asset ? (
            <>
              <img
                src={asset.dataUrl}
                alt={caption}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain"
              />
              {onOpenLightbox && (
                <button
                  type="button"
                  aria-label="ពង្រីកមើលរូបភាព"
                  onClick={() =>
                    onOpenLightbox(asset.dataUrl, caption, slide.infographic?.sourcePage)
                  }
                  className="absolute top-4 right-4 flex items-center gap-2 bg-[#161B45]/90 text-[#F4E6C3] border border-[#B6975B] px-4 py-2 font-kh-display font-bold text-[19px] cursor-pointer"
                >
                  <ZoomIn className="w-5 h-5 text-[#B6975B]" />
                  ពង្រីក
                </button>
              )}
            </>
          ) : (
            <div className="text-center p-10">
              <p className="kh-heading font-bold text-[#161B45] text-[28px] mb-3">
                តំបន់បង្ហាញ Infographic ពីសៀវភៅគោល
              </p>
              <p className="kh-body text-[#333754] text-[22px] mb-6">
                ជ្រើសរើសទំព័រណាមួយពីសៀវភៅ PDF ដើម្បីកាត់ដាក់ក្នុងស្លាយនេះ
              </p>
              {editable && onOpenCropStudio && (
                <button
                  type="button"
                  onClick={() => onOpenCropStudio('infographic')}
                  className="inline-flex items-center gap-2 bg-[#161B45] text-[#F4E6C3] px-6 py-3 font-kh-display font-bold text-[21px] hover:bg-[#232c6b] cursor-pointer"
                >
                  <Crop className="w-5 h-5 text-[#B6975B]" />
                  កាត់ Infographic ពី PDF
                </button>
              )}
            </div>
          )}
        </div>
        <div className="pt-3 px-3 flex items-center justify-between text-[#8A6D3B] kh-body text-[20px]">
          <span className="truncate">{caption}</span>
          {slide.infographic?.sourcePage && (
            <span className="shrink-0 font-bold ml-4">
              ទំព័រ {toKhmerDigits(slide.infographic.sourcePage)}
            </span>
          )}
        </div>
      </motion.div>

      {/* Right 5 Cols (~40%): 3-4 Teaching Takeaways */}
      <div className="col-span-5 flex flex-col justify-center gap-5">
        {items.map((item, idx) => {
          const isVisible = idx < revealStep;
          return (
            <motion.div
              key={item.id}
              initial={intensity === 'off' ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: isVisible ? 1 : 0.1, x: 0 }}
              transition={{ ...SPRING_CONFIG[intensity], delay: idx * 0.12 }}
              className={`relative px-8 py-6 border-2 shadow-sm ${
                idx === 0
                  ? 'bg-[#ECE4D2] border-[#B6975B]'
                  : 'bg-[#FFFFFF] border-[#D8CEBC]'
              }`}
            >
              <GoldCornerBrackets color="#B6975B" inset={9} size={14} />
              <div className="flex items-start gap-4">
                <span className="shrink-0 w-10 h-10 rounded-full bg-[#161B45] text-[#F4E6C3] flex items-center justify-center font-kh-display font-bold text-[21px]">
                  {toKhmerDigits(idx + 1)}
                </span>
                <div className="flex-1">
                  <EditableText
                    as="h3"
                    value={item.title}
                    onChange={(val) => updateItem(idx, { title: val })}
                    editable={editable}
                    className="kh-heading font-bold text-[#161B45]"
                    style={{ fontSize: `${Math.round(27 * fontScale)}px` }}
                  />
                  {item.description && (
                    <EditableText
                      as="p"
                      value={item.description}
                      onChange={(val) => updateItem(idx, { description: val })}
                      editable={editable}
                      multiline
                      className="kh-body text-[#333754] mt-1"
                      style={{ fontSize: `${Math.round(23 * fontScale)}px`, lineHeight: 1.72 }}
                    />
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
