import React from 'react';
import { motion } from 'motion/react';
import { EditableText, GoldCornerBrackets, SPRING_CONFIG } from '../SlideMotifs';
import { toKhmerDigits } from '../../../utils/khmer';
import type { SlideLayoutProps } from './types';

/**
 * Layout 02 — 4-Level Cascading Framework + Side Note
 * 4 indented stepped cards connected by downward gold arrows (Level 4 highlighted in Warm Parchment)
 * linked to a right-hand corner-bracketed Note Card.
 */
export const Layout02Cascading: React.FC<SlideLayoutProps> = ({
  slide,
  editable,
  fontScale,
  intensity,
  revealStep,
  onUpdateSlide,
}) => {
  const items = (slide.items ?? []).slice(0, 4);

  const updateItem = (idx: number, patch: Partial<(typeof items)[number]>) => {
    onUpdateSlide?.((prev) => ({
      ...prev,
      items: (prev.items ?? []).map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const noteVisible = revealStep > items.length;

  return (
    <div className="w-full h-full grid grid-cols-12 gap-9 items-center">
      {/* Left 7 columns: 4 Indented Cascading Cards */}
      <div className="col-span-7 flex flex-col justify-center gap-2">
        {items.map((item, idx) => {
          const isVisible = idx < revealStep;
          const isHighlighted = item.highlight || idx === items.length - 1;
          const indentPx = idx * 30;
          const staggerDelay = intensity === 'off' ? 0 : editable ? idx * 0.04 : idx * 0.1;

          return (
            <React.Fragment key={item.id}>
              <motion.div
                initial={intensity === 'off' ? false : { opacity: 0, x: -24 }}
                animate={{ opacity: isVisible ? 1 : 0.08, x: isVisible ? 0 : -12 }}
                transition={{
                  ...SPRING_CONFIG[intensity],
                  delay: staggerDelay,
                }}
                style={{ marginLeft: `${indentPx}px` }}
                className={`relative px-7 py-3.5 border transition-shadow ${
                  isHighlighted
                    ? 'bg-[#ECE4D2] border-[#B6975B] shadow-md'
                    : 'bg-[#FFFFFF] border-[#D8CEBC] shadow-sm'
                }`}
              >
                <GoldCornerBrackets
                  color={isHighlighted ? '#8A6D3B' : '#B6975B'}
                  inset={8}
                  size={12}
                />
                <div className="flex items-start gap-4">
                  <div
                    className={`shrink-0 px-3.5 py-1 font-kh-display font-bold text-center ${
                      isHighlighted
                        ? 'bg-[#161B45] text-[#F4E6C3]'
                        : 'bg-[#F9F7F2] text-[#8A6D3B] border border-[#B6975B]/50'
                    }`}
                    style={{ fontSize: `${Math.round(19 * fontScale)}px` }}
                  >
                    <EditableText
                      value={item.badge || `កម្រិតទី ${toKhmerDigits(idx + 1)}`}
                      onChange={(val) => updateItem(idx, { badge: val })}
                      editable={editable}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <EditableText
                      as="h3"
                      value={item.title}
                      onChange={(val) => updateItem(idx, { title: val })}
                      editable={editable}
                      className="kh-heading font-bold text-[#161B45]"
                      style={{ fontSize: `${Math.round(26 * fontScale)}px`, lineHeight: 1.38 }}
                    />
                    {item.description && (
                      <EditableText
                        as="p"
                        value={item.description}
                        onChange={(val) => updateItem(idx, { description: val })}
                        editable={editable}
                        multiline
                        className="kh-body text-[#333754] mt-0.5"
                        style={{ fontSize: `${Math.round(22 * fontScale)}px`, lineHeight: 1.58 }}
                      />
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Connecting downward gold arrow */}
              {idx < items.length - 1 && (
                <div
                  style={{ marginLeft: `${indentPx + 42}px` }}
                  className="h-3.5 flex items-center"
                  aria-hidden="true"
                >
                  <svg width="22" height="16" viewBox="0 0 24 18" fill="none">
                    <motion.path
                      d="M12 0 V14 M6 9 L12 15 L18 9"
                      stroke="#B6975B"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={intensity === 'off' ? { pathLength: 1 } : { pathLength: 0 }}
                      animate={{ pathLength: isVisible ? 1 : 0 }}
                      transition={{ duration: 0.3, delay: staggerDelay + 0.08 }}
                    />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Right 5 columns: Corner-Bracketed Note Card */}
      <motion.div
        initial={intensity === 'off' ? false : { opacity: 0, x: 24 }}
        animate={{ opacity: noteVisible ? 1 : 0.1, x: noteVisible ? 0 : 14 }}
        transition={{
          ...SPRING_CONFIG[intensity],
          delay: intensity === 'off' ? 0 : editable ? 0.12 : 0.3,
        }}
        className="col-span-5 relative bg-[#161B45] text-[#F4F1EA] p-10 shadow-xl"
      >
        <GoldCornerBrackets color="#B6975B" inset={14} size={22} />

        <div
          className="kh-heading font-bold text-[#B6975B] mb-4"
          style={{ fontSize: `${Math.round(22 * fontScale)}px` }}
        >
          កំណត់ចំណាំសំខាន់ • Note
        </div>

        <EditableText
          as="h3"
          value={slide.sideNoteTitle || 'ចំណុចសង្ខេបស្នូល'}
          onChange={(val) => onUpdateSlide?.((p) => ({ ...p, sideNoteTitle: val }))}
          editable={editable}
          className="kh-heading font-extrabold text-[#FFFFFF] mb-5"
          style={{ fontSize: `${Math.round(32 * fontScale)}px` }}
        />

        <div className="w-24 h-[3px] bg-[#B6975B] mb-6" />

        <EditableText
          as="p"
          value={
            slide.sideNoteBody ||
            'រាល់កម្រិតទាំង ៤ មានទំនាក់ទំនងគាំទ្រគ្នាទៅវិញទៅមក ដើម្បីធានាការប្រើប្រាស់ AI ប្រកបដោយប្រសិទ្ធភាព។'
          }
          onChange={(val) => onUpdateSlide?.((p) => ({ ...p, sideNoteBody: val }))}
          editable={editable}
          multiline
          className="kh-body text-[#F4F1EA] mb-6"
          style={{ fontSize: `${Math.round(25 * fontScale)}px`, lineHeight: 1.78 }}
        />

        {slide.sideNoteBullets && slide.sideNoteBullets.length > 0 && (
          <ul className="space-y-4 border-t border-[#B6975B]/35 pt-6">
            {slide.sideNoteBullets.map((b, bIdx) => (
              <li key={bIdx} className="flex items-start gap-3">
                <span className="text-[#B6975B] font-bold mt-1">•</span>
                <EditableText
                  value={b}
                  onChange={(val) =>
                    onUpdateSlide?.((p) => ({
                      ...p,
                      sideNoteBullets: (p.sideNoteBullets ?? []).map((x, j) =>
                        j === bIdx ? val : x
                      ),
                    }))
                  }
                  editable={editable}
                  className="kh-body text-[#ECE4D2] flex-1"
                  style={{ fontSize: `${Math.round(24 * fontScale)}px`, lineHeight: 1.72 }}
                />
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </div>
  );
};
