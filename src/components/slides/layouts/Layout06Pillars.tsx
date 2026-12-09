import React from 'react';
import { motion } from 'motion/react';
import {
  EditableText,
  GoldCornerBrackets,
  IconLensFrame,
  SPRING_CONFIG,
} from '../SlideMotifs';
import { toKhmerDigits } from '../../../utils/khmer';
import type { SlideLayoutProps } from './types';

/**
 * Layout 06 — 3-Column Icon Lens Pillars
 * 3 circular magnifying-glass icon lenses alternating Deep Royal Navy / Antique Gold strokes
 * positioned above 3 corner-bracketed institutional pillar cards.
 */
export const Layout06Pillars: React.FC<SlideLayoutProps> = ({
  slide,
  editable,
  fontScale,
  intensity,
  revealStep,
  onUpdateSlide,
}) => {
  const items = (slide.items ?? []).slice(0, 3);

  const updateItem = (idx: number, patch: Partial<(typeof items)[number]>) => {
    onUpdateSlide?.((prev) => ({
      ...prev,
      items: (prev.items ?? []).map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  return (
    <div className="w-full h-full grid grid-cols-3 gap-10 items-stretch pt-4 pb-2">
      {items.map((item, idx) => {
        const isVisible = idx < revealStep;
        const isGold = idx % 2 === 1;

        return (
          <motion.div
            key={item.id}
            initial={intensity === 'off' ? false : { opacity: 0, y: 34 }}
            animate={{ opacity: isVisible ? 1 : 0.08, y: isVisible ? 0 : 20 }}
            transition={{
              ...SPRING_CONFIG[intensity],
              delay: intensity === 'off' ? 0 : idx * 0.13,
            }}
            className="flex flex-col items-center"
          >
            {/* Circular Magnifying-Lens Icon Motif */}
            <div className="relative z-20 -mb-11">
              <IconLensFrame
                iconName={item.iconName ?? (idx === 0 ? 'shield' : idx === 1 ? 'brain' : 'users')}
                variant={isGold ? 'gold' : 'navy'}
              />
            </div>

            {/* Pillar Card */}
            <div
              className={`relative flex-1 w-full pt-16 pb-9 px-9 border-2 shadow-md flex flex-col ${
                isGold
                  ? 'bg-[#ECE4D2] border-[#B6975B]'
                  : 'bg-[#FFFFFF] border-[#D8CEBC]'
              }`}
            >
              <GoldCornerBrackets
                color={isGold ? '#8A6D3B' : '#B6975B'}
                inset={12}
                size={18}
              />

              <div className="text-center mb-5">
                <EditableText
                  value={item.badge || `សសរស្តម្ភទី ${toKhmerDigits(idx + 1)}`}
                  onChange={(val) => updateItem(idx, { badge: val })}
                  editable={editable}
                  className="kh-heading font-bold text-[#8A6D3B] mb-2"
                  style={{ fontSize: `${Math.round(21 * fontScale)}px` }}
                />
                <EditableText
                  as="h3"
                  value={item.title}
                  onChange={(val) => updateItem(idx, { title: val })}
                  editable={editable}
                  multiline
                  className="kh-heading font-extrabold text-[#161B45]"
                  style={{ fontSize: `${Math.round(30 * fontScale)}px` }}
                />
                <div className="w-16 h-[3px] bg-[#B6975B] mx-auto mt-4" />
              </div>

              {item.bullets && item.bullets.length > 0 ? (
                <ul className="space-y-4 mt-2 flex-1">
                  {item.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-3">
                      <span className="text-[#8A6D3B] font-bold mt-1">•</span>
                      <EditableText
                        value={bullet}
                        onChange={(val) =>
                          updateItem(idx, {
                            bullets: (item.bullets ?? []).map((x, j) =>
                              j === bIdx ? val : x
                            ),
                          })
                        }
                        editable={editable}
                        multiline
                        className="kh-body text-[#333754] flex-1"
                        style={{ fontSize: `${Math.round(24 * fontScale)}px`, lineHeight: 1.78 }}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <EditableText
                  as="p"
                  value={item.description || ''}
                  onChange={(val) => updateItem(idx, { description: val })}
                  editable={editable}
                  multiline
                  className="kh-body text-[#333754] text-center"
                  style={{ fontSize: `${Math.round(25 * fontScale)}px`, lineHeight: 1.78 }}
                />
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};
