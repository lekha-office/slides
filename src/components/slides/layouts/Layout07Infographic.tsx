import React from 'react';
import { motion } from 'motion/react';
import { Crop, ZoomIn } from 'lucide-react';
import { EditableText, GoldCornerBrackets, SPRING_CONFIG } from '../SlideMotifs';
import { toKhmerDigits } from '../../../utils/khmer';
import type { SlideLayoutProps } from './types';

/**
 * Layout 07 — Full-Canvas Book Infographic Showcase
 * Dedicates ~80% of the slide canvas to the extracted book infographic inside a gold frame,
 * with click-to-zoom classroom lightbox and source citation strip.
 */
export const Layout07Infographic: React.FC<SlideLayoutProps> = ({
  slide,
  assets,
  editable,
  fontScale,
  intensity,
  onUpdateSlide,
  onOpenLightbox,
  onOpenCropStudio,
}) => {
  const asset = slide.infographic?.assetId ? assets[slide.infographic.assetId] : undefined;
  const caption =
    slide.infographic?.caption ||
    'រូបភាព Infographic ដើមពីសៀវភៅគោល — ចុចដើម្បីពង្រីកមើលច្បាស់ក្នុងថ្នាក់រៀន';
  const sourcePage = slide.infographic?.sourcePage;

  const renderBuiltInHierarchyVisual = () => (
    <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-b from-[#FAF8F3] to-[#F3EDE0]">
      <div className="w-full max-w-[1380px] grid grid-cols-12 gap-8 items-center">
        {/* Left: 5-Layer AI Hierarchy Concentric Visual */}
        <div className="col-span-7 flex flex-col gap-3">
          {[
            { num: '៥', label: 'បញ្ញាសិប្បនិម្មិតបែបភ្នាក់ងារ (Agentic AI)', bg: '#161B45', text: '#F4E6C3' },
            { num: '៤', label: 'បញ្ញាសិប្បនិម្មិតបង្កើតថ្មី (Generative AI & LLMs)', bg: '#222A63', text: '#FFFFFF' },
            { num: '៣', label: 'ការសិក្សាស៊ីជម្រៅ (Deep Learning)', bg: '#8A6D3B', text: '#FFFFFF' },
            { num: '២', label: 'ការសិក្សារបស់ម៉ាស៊ីន (Machine Learning)', bg: '#B6975B', text: '#161B45' },
            { num: '១', label: 'បញ្ញាសិប្បនិម្មិតទូទៅ (Artificial Intelligence)', bg: '#ECE4D2', text: '#161B45' },
          ].map((layer, idx) => (
            <div
              key={layer.num}
              style={{
                backgroundColor: layer.bg,
                color: layer.text,
                marginLeft: `${idx * 24}px`,
                marginRight: `${idx * 24}px`,
              }}
              className="px-7 py-4 border border-[#B6975B]/70 shadow-sm flex items-center justify-between"
            >
              <span className="kh-heading font-extrabold text-[24px]">ស្រទាប់ទី {layer.num}</span>
              <span className="kh-body font-bold text-[24px]">{layer.label}</span>
            </div>
          ))}
        </div>

        {/* Right: Global AI Ecosystem Breakdown */}
        <div className="col-span-5 bg-white border-2 border-[#B6975B] p-8 shadow-md">
          <div className="kh-heading font-extrabold text-[#161B45] text-[27px] mb-4">
            ប្រព័ន្ធអេកូឡូស៊ីឧបករណ៍ AI ក្នុងសៀវភៅគោល
          </div>
          <div className="space-y-4">
            {[
              { region: 'សហរដ្ឋអាមេរិក (US)', count: '៤៦ ឧបករណ៍', pct: 62, color: '#161B45' },
              { region: 'សាធារណរដ្ឋប្រជាមានិតចិន (China)', count: '១៨ ឧបករណ៍', pct: 24, color: '#8A6D3B' },
              { region: 'សហភាពអឺរ៉ុប (Europe)', count: '១០ ឧបករណ៍', pct: 14, color: '#B6975B' },
              { region: 'ស្នាដៃកូនខ្មែរ (Cambodia)', count: '១១ ឧបករណ៍', pct: 32, color: '#2F5D50' },
            ].map((row) => (
              <div key={row.region}>
                <div className="flex justify-between kh-body text-[21px] text-[#161B45] mb-1">
                  <span>{row.region}</span>
                  <span className="font-bold kh-tabular">{row.count}</span>
                </div>
                <div className="w-full h-3 bg-[#ECE4D2] overflow-hidden">
                  <div className="h-full" style={{ width: `${row.pct}%`, backgroundColor: row.color }} />
                </div>
              </div>
            ))}
          </div>
          {editable && onOpenCropStudio && (
            <button
              type="button"
              onClick={() => onOpenCropStudio('infographic')}
              className="mt-6 w-full flex items-center justify-center gap-2 bg-[#161B45] text-[#F4E6C3] py-3.5 px-5 font-kh-display font-bold text-[21px] hover:bg-[#232b68] transition-colors cursor-pointer"
            >
              <Crop className="w-5 h-5 text-[#B6975B]" />
              ជ្រើសរើស/កាត់ Infographic ដើមពីសៀវភៅ PDF
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full h-full flex flex-col gap-5">
      {/* Main 82% Infographic Frame */}
      <motion.div
        initial={intensity === 'off' ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={SPRING_CONFIG[intensity]}
        className="relative flex-1 min-h-0 bg-[#FFFFFF] border-2 border-[#B6975B] p-4 shadow-lg overflow-hidden group"
      >
        <GoldCornerBrackets color="#B6975B" inset={10} size={18} />

        {asset ? (
          <div className="relative w-full h-full flex items-center justify-center bg-[#FAF8F3] overflow-hidden">
            <img
              src={asset.dataUrl}
              alt={caption}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain transition-transform duration-300"
              style={{ transform: `scale(${slide.infographic?.zoom ?? 1})` }}
            />

            {/* Classroom Lightbox Trigger */}
            {onOpenLightbox && (
              <button
                type="button"
                aria-label="ពង្រីកមើល Infographic ពេញអេក្រង់"
                onClick={() => onOpenLightbox(asset.dataUrl, caption, sourcePage)}
                className="absolute top-5 right-5 flex items-center gap-2 bg-[#161B45]/90 text-[#F4E6C3] border border-[#B6975B] px-5 py-2.5 font-kh-display font-bold text-[20px] shadow-md hover:bg-[#161B45] transition-opacity cursor-pointer"
              >
                <ZoomIn className="w-5 h-5 text-[#B6975B]" />
                ពង្រីកមើលច្បាស់
              </button>
            )}
          </div>
        ) : (
          renderBuiltInHierarchyVisual()
        )}
      </motion.div>

      {/* Bottom Source & Caption Strip */}
      <div className="shrink-0 flex items-center justify-between gap-6 bg-[#ECE4D2] border border-[#B6975B]/70 px-8 py-4">
        <EditableText
          value={caption}
          onChange={(val) =>
            onUpdateSlide?.((p) => ({
              ...p,
              infographic: {
                assetId: p.infographic?.assetId ?? '',
                caption: val,
                sourcePage: p.infographic?.sourcePage,
                fit: p.infographic?.fit ?? 'contain',
                zoom: p.infographic?.zoom ?? 1,
              },
            }))
          }
          editable={editable}
          className="kh-body text-[#161B45] font-medium flex-1"
          style={{ fontSize: `${Math.round(23 * fontScale)}px` }}
        />
        <div
          className="shrink-0 kh-heading font-bold text-[#8A6D3B] whitespace-nowrap"
          style={{ fontSize: `${Math.round(22 * fontScale)}px` }}
        >
          ប្រភព៖ សៀវភៅគោល{' '}
          {sourcePage ? `ទំព័រ ${toKhmerDigits(sourcePage)}` : slide.sourcePages || 'ឆ្នាំ២០២៦'}
        </div>
      </div>
    </div>
  );
};
