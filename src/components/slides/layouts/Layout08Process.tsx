import React from 'react';
import { motion } from 'motion/react';
import { EditableText, GoldCornerBrackets, SPRING_CONFIG } from '../SlideMotifs';
import { formatSlideNumber } from '../../../utils/khmer';
import type { SlideLayoutProps } from './types';

/**
 * Layout 08 — 4-Step Horizontal Process with Star Highlight
 * 4 equal cards connected by animated gold arrows with circular Khmer numeral badges (០១-០៤).
 * Pivotal step is elevated in Warm Parchment with "☆ ចំណុចសំខាន់បំផុត" in Burnished Bronze.
 */
export const Layout08Process: React.FC<SlideLayoutProps> = ({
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

  return (
    <div className="w-full h-full flex items-center">
      <div className="w-full grid grid-cols-[1fr_44px_1fr_44px_1fr_44px_1fr] items-stretch">
        {items.map((item, idx) => {
          const isVisible = idx < revealStep;
          const isHighlighted = Boolean(item.highlight);

          return (
            <React.Fragment key={item.id}>
              <motion.div
                initial={intensity === 'off' ? false : { opacity: 0, y: 34 }}
                animate={{
                  opacity: isVisible ? 1 : 0.08,
                  y: isVisible ? (isHighlighted ? -18 : 0) : 20,
                }}
                transition={{
                  ...SPRING_CONFIG[intensity],
                  delay: intensity === 'off' ? 0 : idx * 0.12,
                }}
                className={`relative flex flex-col justify-between p-8 border-2 shadow-md min-h-[540px] ${
                  isHighlighted
                    ? 'bg-[#ECE4D2] border-[#B6975B] shadow-xl'
                    : 'bg-[#FFFFFF] border-[#D7CEBC]'
                }`}
              >
                <GoldCornerBrackets
                  color={isHighlighted ? '#8A6D3B' : '#B6975B'}
                  inset={11}
                  size={16}
                />

                <div>
                  {/* Star Highlight Callout (Motif 6) */}
                  <div className="h-[38px] mb-3 flex items-center justify-center">
                    {isHighlighted ? (
                      <span
                        className="kh-heading font-extrabold text-[#8A6D3B] tracking-wide"
                        style={{ fontSize: `${Math.round(21 * fontScale)}px` }}
                      >
                        ☆ ចំណុចសំខាន់បំផុត
                      </span>
                    ) : (
                      editable && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSlide?.((prev) => ({
                              ...prev,
                              items: (prev.items ?? []).map((it, i) => ({
                                ...it,
                                highlight: i === idx,
                              })),
                            }))
                          }
                          className="text-[17px] kh-heading text-[#8A6D3B]/60 hover:text-[#8A6D3B] cursor-pointer"
                        >
                          ☆ កំណត់ជាចំណុចសំខាន់
                        </button>
                      )
                    )}
                  </div>

                  {/* Circular Khmer Numeral Badge */}
                  <div className="flex justify-center mb-6">
                    <div
                      className={`w-[86px] h-[86px] rounded-full flex items-center justify-center font-kh-display font-extrabold border-4 shadow-sm kh-tabular ${
                        isHighlighted
                          ? 'bg-[#161B45] text-[#F4E6C3] border-[#B6975B]'
                          : 'bg-[#F9F7F2] text-[#161B45] border-[#B6975B]'
                      }`}
                      style={{ fontSize: `${Math.round(32 * fontScale)}px` }}
                    >
                      {item.badge || formatSlideNumber(idx + 1)}
                    </div>
                  </div>

                  <EditableText
                    as="h3"
                    value={item.title}
                    onChange={(val) => updateItem(idx, { title: val })}
                    editable={editable}
                    multiline
                    className="kh-heading font-extrabold text-[#161B45] text-center mb-5"
                    style={{ fontSize: `${Math.round(28 * fontScale)}px` }}
                  />

                  <div className="w-14 h-[3px] bg-[#B6975B] mx-auto mb-5" />

                  <EditableText
                    as="p"
                    value={item.description || ''}
                    onChange={(val) => updateItem(idx, { description: val })}
                    editable={editable}
                    multiline
                    className="kh-body text-[#333754] text-center"
                    style={{ fontSize: `${Math.round(24 * fontScale)}px`, lineHeight: 1.78 }}
                  />
                </div>

                {/* Bottom Step Indicator */}
                <div
                  className="pt-5 mt-5 border-t border-[#B6975B]/35 text-center kh-heading font-bold text-[#8A6D3B]"
                  style={{ fontSize: `${Math.round(20 * fontScale)}px` }}
                >
                  ជំហានទី {formatSlideNumber(idx + 1)}
                </div>
              </motion.div>

              {/* Connecting Arrow */}
              {idx < items.length - 1 && (
                <div className="flex items-center justify-center" aria-hidden="true">
                  <svg width="36" height="28" viewBox="0 0 36 28" fill="none">
                    <motion.path
                      d="M2 14 H30 M22 5 L32 14 L22 23"
                      stroke="#B6975B"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={intensity === 'off' ? { pathLength: 1 } : { pathLength: 0 }}
                      animate={{ pathLength: isVisible ? 1 : 0 }}
                      transition={{ duration: 0.4, delay: idx * 0.12 + 0.18 }}
                    />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
