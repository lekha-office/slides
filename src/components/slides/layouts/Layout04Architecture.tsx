import React from 'react';
import { motion } from 'motion/react';
import {
  BeveledHexPlaque,
  EditableText,
  GoldCornerBrackets,
  SPRING_CONFIG,
} from '../SlideMotifs';
import type { SlideLayoutProps } from './types';

/**
 * Layout 04 — 2-Layer Architecture Stack + Side Note
 * Top white beveled hexagonal plaque + bottom Deep Royal Navy 3D beveled plaque
 * connected via gold architectural bracket lines to a right-hand Note Card.
 */
export const Layout04Architecture: React.FC<SlideLayoutProps> = ({
  slide,
  editable,
  fontScale,
  intensity,
  revealStep,
  onUpdateSlide,
}) => {
  const items = (slide.items ?? []).slice(0, 2);
  const topLayer = items[0] ?? {
    id: 'l4-top',
    badge: 'ស្រទាប់លើ',
    title: 'ស្រទាប់គោលនយោបាយ និងការអនុវត្ត',
    description: 'យុទ្ធសាស្ត្រជាតិ និងការអនុវត្តក្នុងសេវាសាធារណៈ',
  };
  const bottomLayer = items[1] ?? {
    id: 'l4-bot',
    badge: 'ស្រទាប់គ្រឹះ',
    title: 'ស្រទាប់ហេដ្ឋារចនាសម្ព័ន្ធ និងអភិបាលកិច្ច',
    description: 'ទិន្នន័យ សុវត្ថិភាព និងក្រមសីលធម៌ AI',
  };

  const updateItem = (idx: number, patch: Partial<typeof topLayer>) => {
    onUpdateSlide?.((prev) => {
      const next = [...(prev.items ?? [topLayer, bottomLayer])];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, items: next };
    });
  };

  const noteVisible = revealStep > 2;

  return (
    <div className="w-full h-full grid grid-cols-12 gap-6 items-center">
      {/* Left 7 cols: 2-Layer 3D Beveled Hexagonal Plaques */}
      <div className="col-span-7 flex flex-col gap-12 justify-center">
        {/* Top White Plaque */}
        <motion.div
          initial={intensity === 'off' ? false : { opacity: 0, y: -26 }}
          animate={{ opacity: revealStep >= 1 ? 1 : 0.1, y: 0 }}
          transition={SPRING_CONFIG[intensity]}
        >
          <BeveledHexPlaque dark={false}>
            <EditableText
              value={topLayer.badge || 'ស្រទាប់ទី ១'}
              onChange={(val) => updateItem(0, { badge: val })}
              editable={editable}
              className="kh-heading font-bold text-[#8A6D3B] mb-2"
              style={{ fontSize: `${Math.round(22 * fontScale)}px` }}
            />
            <EditableText
              as="h3"
              value={topLayer.title}
              onChange={(val) => updateItem(0, { title: val })}
              editable={editable}
              multiline
              className="kh-heading font-extrabold text-[#161B45] mb-3"
              style={{ fontSize: `${Math.round(33 * fontScale)}px` }}
            />
            <EditableText
              as="p"
              value={topLayer.description || ''}
              onChange={(val) => updateItem(0, { description: val })}
              editable={editable}
              multiline
              className="kh-body text-[#333754]"
              style={{ fontSize: `${Math.round(25 * fontScale)}px`, lineHeight: 1.78 }}
            />
          </BeveledHexPlaque>
        </motion.div>

        {/* Bottom Deep Royal Navy 3D Beveled Plaque */}
        <motion.div
          initial={intensity === 'off' ? false : { opacity: 0, y: 26 }}
          animate={{ opacity: revealStep >= 2 ? 1 : 0.1, y: 0 }}
          transition={{ ...SPRING_CONFIG[intensity], delay: intensity === 'off' ? 0 : 0.14 }}
        >
          <BeveledHexPlaque dark={true}>
            <EditableText
              value={bottomLayer.badge || 'ស្រទាប់ទី ២'}
              onChange={(val) => updateItem(1, { badge: val })}
              editable={editable}
              className="kh-heading font-bold text-[#B6975B] mb-2"
              style={{ fontSize: `${Math.round(22 * fontScale)}px` }}
            />
            <EditableText
              as="h3"
              value={bottomLayer.title}
              onChange={(val) => updateItem(1, { title: val })}
              editable={editable}
              multiline
              className="kh-heading font-extrabold text-[#FFFFFF] mb-3"
              style={{ fontSize: `${Math.round(33 * fontScale)}px` }}
            />
            <EditableText
              as="p"
              value={bottomLayer.description || ''}
              onChange={(val) => updateItem(1, { description: val })}
              editable={editable}
              multiline
              className="kh-body text-[#F4F1EA]"
              style={{ fontSize: `${Math.round(25 * fontScale)}px`, lineHeight: 1.78 }}
            />
          </BeveledHexPlaque>
        </motion.div>
      </div>

      {/* Middle 1 col: SVG Bracket Connector Lines */}
      <div className="col-span-1 flex items-center justify-center h-[520px]" aria-hidden="true">
        <svg width="84" height="520" viewBox="0 0 84 520" fill="none">
          <motion.path
            d="M0 120 H42 V400 H0 M42 260 H82"
            stroke="#B6975B"
            strokeWidth="3"
            initial={intensity === 'off' ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.75, delay: 0.15 }}
          />
          <circle cx="42" cy="260" r="6" fill="#161B45" stroke="#B6975B" strokeWidth="3" />
        </svg>
      </div>

      {/* Right 4 cols: Corner-Bracketed Side Note Card */}
      <motion.div
        initial={intensity === 'off' ? false : { opacity: 0, x: 28 }}
        animate={{ opacity: noteVisible ? 1 : 0.1, x: noteVisible ? 0 : 16 }}
        transition={{ ...SPRING_CONFIG[intensity], delay: intensity === 'off' ? 0 : 0.28 }}
        className="col-span-4 relative bg-[#ECE4D2] border-2 border-[#B6975B] p-10 shadow-md"
      >
        <GoldCornerBrackets color="#8A6D3B" inset={12} size={18} />
        <EditableText
          as="h3"
          value={slide.sideNoteTitle || 'ទិសដៅអនុវត្តស្នូល'}
          onChange={(val) => onUpdateSlide?.((p) => ({ ...p, sideNoteTitle: val }))}
          editable={editable}
          className="kh-heading font-extrabold text-[#161B45] mb-4"
          style={{ fontSize: `${Math.round(30 * fontScale)}px` }}
        />
        <div className="w-20 h-[3px] bg-[#8A6D3B] mb-5" />
        <EditableText
          as="p"
          value={slide.sideNoteBody || ''}
          onChange={(val) => onUpdateSlide?.((p) => ({ ...p, sideNoteBody: val }))}
          editable={editable}
          multiline
          className="kh-body text-[#333754] mb-6"
          style={{ fontSize: `${Math.round(24 * fontScale)}px`, lineHeight: 1.78 }}
        />
        {slide.sideNoteBullets && slide.sideNoteBullets.length > 0 && (
          <ul className="space-y-3 border-t border-[#B6975B]/40 pt-5">
            {slide.sideNoteBullets.map((b, bIdx) => (
              <li key={bIdx} className="flex items-start gap-3">
                <span className="text-[#8A6D3B] font-bold">•</span>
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
                  className="kh-body text-[#161B45] flex-1"
                  style={{ fontSize: `${Math.round(23 * fontScale)}px`, lineHeight: 1.7 }}
                />
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </div>
  );
};
