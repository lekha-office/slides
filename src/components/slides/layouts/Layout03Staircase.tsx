import React from 'react';
import { motion } from 'motion/react';
import {
  EditableText,
  GoldCornerBrackets,
  SPRING_CONFIG,
  StripedPedestal,
} from '../SlideMotifs';
import { toKhmerDigits } from '../../../utils/khmer';
import type { SlideLayoutProps } from './types';

/**
 * Layout 03 — 3-Tier Ascending Staircase
 * Left-low (White) -> Mid (Warm Parchment + pedestal) -> Right-high (Deep Royal Navy + pedestal)
 * crowned with an animated ascending diagonal gold arrow (↗).
 */
export const Layout03Staircase: React.FC<SlideLayoutProps> = ({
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

  const tierConfigs = [
    {
      bg: 'bg-[#FFFFFF]',
      border: 'border-[#D5CCB8]',
      titleColor: 'text-[#161B45]',
      textColor: 'text-[#333754]',
      badgeBg: 'bg-[#F9F7F2] text-[#8A6D3B] border border-[#B6975B]/55',
      pedestalHeight: 24,
      darkPedestal: false,
      bracketColor: '#B6975B',
    },
    {
      bg: 'bg-[#ECE4D2]',
      border: 'border-[#B6975B]',
      titleColor: 'text-[#161B45]',
      textColor: 'text-[#333754]',
      badgeBg: 'bg-[#FFFFFF] text-[#8A6D3B] border border-[#B6975B]',
      pedestalHeight: 118,
      darkPedestal: false,
      bracketColor: '#8A6D3B',
    },
    {
      bg: 'bg-[#161B45]',
      border: 'border-[#B6975B]',
      titleColor: 'text-[#FFFFFF]',
      textColor: 'text-[#F4F1EA]',
      badgeBg: 'bg-[#B6975B] text-[#161B45]',
      pedestalHeight: 214,
      darkPedestal: true,
      bracketColor: '#B6975B',
    },
  ];

  return (
    <div className="relative w-full h-full flex flex-col justify-end pb-4">
      {/* Ascending Diagonal Gold Arrow (↗) */}
      <svg
        className="pointer-events-none absolute top-0 left-[60px] w-[1580px] h-[240px]"
        viewBox="0 0 1580 240"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M60 210 L1490 26"
          stroke="#B6975B"
          strokeWidth="3.5"
          strokeDasharray="10 8"
          initial={intensity === 'off' ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.path
          d="M1462 12 L1500 24 L1474 52"
          stroke="#B6975B"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={intensity === 'off' ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: intensity === 'off' ? 0 : 0.72, duration: 0.25 }}
        />
      </svg>

      {/* 3 Ascending Columns */}
      <div className="relative z-10 grid grid-cols-3 gap-10 items-end">
        {items.map((item, idx) => {
          const cfg = tierConfigs[idx] ?? tierConfigs[0];
          const isVisible = idx < revealStep;

          return (
            <motion.div
              key={item.id}
              initial={intensity === 'off' ? false : { opacity: 0, y: 42 }}
              animate={{ opacity: isVisible ? 1 : 0.08, y: isVisible ? 0 : 24 }}
              transition={{
                ...SPRING_CONFIG[intensity],
                delay: intensity === 'off' ? 0 : idx * 0.14,
              }}
              className="flex flex-col"
            >
              <div
                className={`relative p-9 border-2 shadow-lg ${cfg.bg} ${cfg.border}`}
                style={{ minHeight: '420px' }}
              >
                <GoldCornerBrackets color={cfg.bracketColor} inset={12} size={18} />

                <div
                  className={`inline-block px-5 py-1.5 font-kh-display font-bold mb-5 ${cfg.badgeBg}`}
                  style={{ fontSize: `${Math.round(21 * fontScale)}px` }}
                >
                  <EditableText
                    value={item.badge || `កម្រិតទី ${toKhmerDigits(idx + 1)}`}
                    onChange={(val) => updateItem(idx, { badge: val })}
                    editable={editable}
                  />
                </div>

                <EditableText
                  as="h3"
                  value={item.title}
                  onChange={(val) => updateItem(idx, { title: val })}
                  editable={editable}
                  multiline
                  className={`kh-heading font-extrabold mb-5 ${cfg.titleColor}`}
                  style={{ fontSize: `${Math.round(31 * fontScale)}px` }}
                />

                {item.bullets && item.bullets.length > 0 ? (
                  <ul className="space-y-4">
                    {item.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-3">
                        <span className="text-[#B6975B] font-bold mt-1">•</span>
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
                          className={`kh-body flex-1 ${cfg.textColor}`}
                          style={{ fontSize: `${Math.round(24 * fontScale)}px`, lineHeight: 1.75 }}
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
                    className={`kh-body ${cfg.textColor}`}
                    style={{ fontSize: `${Math.round(25 * fontScale)}px`, lineHeight: 1.78 }}
                  />
                )}
              </div>

              {/* Subtle Vertical-Striped Pedestal */}
              <StripedPedestal height={cfg.pedestalHeight} dark={cfg.darkPedestal} />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
