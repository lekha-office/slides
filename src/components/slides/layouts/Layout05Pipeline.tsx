import React from 'react';
import { motion } from 'motion/react';
import { EditableText, GoldCornerBrackets, SPRING_CONFIG } from '../SlideMotifs';
import type { SlideLayoutProps } from './types';

/**
 * Layout 05 — Input -> Gate -> Output Pipeline
 * 3 horizontal connected columns with dark/gold header strips + full-width Deep Royal Navy
 * core principle strip at the bottom.
 */
export const Layout05Pipeline: React.FC<SlideLayoutProps> = ({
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

  const headerStyles = [
    'bg-[#161B45] text-[#FFFFFF]',
    'bg-[#B6975B] text-[#161B45]',
    'bg-[#161B45] text-[#F4E6C3]',
  ];

  const stripVisible = revealStep > items.length;

  return (
    <div className="w-full h-full flex flex-col justify-between gap-8 pt-2">
      {/* 3 Connected Pipeline Columns */}
      <div className="flex-1 grid grid-cols-[1fr_56px_1fr_56px_1fr] items-stretch">
        {items.map((item, idx) => {
          const isVisible = idx < revealStep;
          const isGate = idx === 1;

          return (
            <React.Fragment key={item.id}>
              <motion.div
                initial={intensity === 'off' ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: isVisible ? 1 : 0.08, y: isVisible ? 0 : 16 }}
                transition={{
                  ...SPRING_CONFIG[intensity],
                  delay: intensity === 'off' ? 0 : idx * 0.14,
                }}
                className={`relative flex flex-col border-2 shadow-md overflow-hidden ${
                  isGate
                    ? 'bg-[#ECE4D2] border-[#B6975B]'
                    : 'bg-[#FFFFFF] border-[#D7CEBC]'
                }`}
              >
                {/* Header Strip */}
                <div className={`px-8 py-5 font-kh-display font-bold ${headerStyles[idx]}`}>
                  <EditableText
                    value={item.badge || `ដំណាក់កាលទី ${idx + 1}`}
                    onChange={(val) => updateItem(idx, { badge: val })}
                    editable={editable}
                    style={{ fontSize: `${Math.round(24 * fontScale)}px` }}
                  />
                </div>

                {/* Card Body */}
                <div className="relative flex-1 p-8">
                  <GoldCornerBrackets
                    color={isGate ? '#8A6D3B' : '#B6975B'}
                    inset={10}
                    size={15}
                  />
                  <EditableText
                    as="h3"
                    value={item.title}
                    onChange={(val) => updateItem(idx, { title: val })}
                    editable={editable}
                    multiline
                    className="kh-heading font-extrabold text-[#161B45] mb-5"
                    style={{ fontSize: `${Math.round(30 * fontScale)}px` }}
                  />
                  {item.bullets && item.bullets.length > 0 ? (
                    <ul className="space-y-4">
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
                      className="kh-body text-[#333754]"
                      style={{ fontSize: `${Math.round(25 * fontScale)}px`, lineHeight: 1.78 }}
                    />
                  )}
                </div>
              </motion.div>

              {/* Connecting Arrow */}
              {idx < items.length - 1 && (
                <div className="flex items-center justify-center" aria-hidden="true">
                  <svg width="46" height="32" viewBox="0 0 46 32" fill="none">
                    <motion.path
                      d="M2 16 H40 M30 6 L42 16 L30 26"
                      stroke="#B6975B"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={intensity === 'off' ? { pathLength: 1 } : { pathLength: 0 }}
                      animate={{ pathLength: isVisible ? 1 : 0 }}
                      transition={{ duration: 0.45, delay: idx * 0.14 + 0.2 }}
                    />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Bottom Full-Width Deep Royal Navy Core Principle Strip */}
      <motion.div
        initial={intensity === 'off' ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: stripVisible ? 1 : 0.1, y: 0 }}
        transition={{ ...SPRING_CONFIG[intensity], delay: intensity === 'off' ? 0 : 0.36 }}
        className="relative bg-[#161B45] text-[#F4F1EA] border-2 border-[#B6975B] px-12 py-6 shadow-lg"
      >
        <EditableText
          value={
            slide.corePrinciple ||
            'គោលការណ៍ស្នូល៖ មនុស្សជាអ្នកកំណត់គោលដៅ ត្រួតពិនិត្យគុណភាព និងទទួលខុសត្រូវលើលទ្ធផលចុងក្រោយ។'
          }
          onChange={(val) => onUpdateSlide?.((p) => ({ ...p, corePrinciple: val }))}
          editable={editable}
          className="kh-heading font-bold text-[#F4E6C3] text-center"
          style={{ fontSize: `${Math.round(28 * fontScale)}px`, lineHeight: 1.5 }}
        />
      </motion.div>
    </div>
  );
};
