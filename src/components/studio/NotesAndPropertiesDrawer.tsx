import React from 'react';
import { BookMarked, MessageSquare, Plus, Trash2 } from 'lucide-react';
import type { SlideData } from '../../types/slide';
import { toKhmerDigits } from '../../utils/khmer';

interface NotesAndPropertiesDrawerProps {
  slide: SlideData;
  onUpdateSlide: (updater: (s: SlideData) => SlideData) => void;
}

/**
 * Teacher Notes, Discussion Question, Textbook Citation, and Quick Card/Variant Inspector.
 */
export const NotesAndPropertiesDrawer: React.FC<NotesAndPropertiesDrawerProps> = ({
  slide,
  onUpdateSlide,
}) => {
  const canManageItems =
    slide.layout === 2 ||
    slide.layout === 3 ||
    slide.layout === 5 ||
    slide.layout === 6 ||
    slide.layout === 8 ||
    slide.layout === 10;

  const handleAddItem = () => {
    const count = slide.items?.length ?? 0;
    if (count >= 4) return;
    onUpdateSlide((prev) => ({
      ...prev,
      items: [
        ...(prev.items ?? []),
        {
          id: `item-${Date.now()}`,
          badge: `ចំណុចទី ${toKhmerDigits(count + 1)}`,
          title: `ចំណុចថ្មីទី ${toKhmerDigits(count + 1)}`,
          description: 'ចុចលើស្លាយដើម្បីកែសម្រួលខ្លឹមសារ',
          bullets: ['ចំណុចសំខាន់ទី ១', 'ចំណុចសំខាន់ទី ២'],
        },
      ],
    }));
  };

  const handleRemoveLastItem = () => {
    const count = slide.items?.length ?? 0;
    if (count <= 1) return;
    onUpdateSlide((prev) => ({
      ...prev,
      items: (prev.items ?? []).slice(0, -1),
    }));
  };

  return (
    <section
      aria-label="កំណត់ចំណាំគ្រូបង្រៀន និងព័ត៌មានស្លាយ"
      className="shrink-0 bg-[#FFFFFF] border-t border-[#D8CEBC] px-4 py-3 grid grid-cols-1 lg:grid-cols-12 gap-4"
    >
      {/* Left 6 Cols: Teacher Speaker Notes */}
      <div className="lg:col-span-6">
        <label className="flex items-center gap-1.5 kh-heading font-bold text-xs text-[#161B45] mb-1">
          <MessageSquare className="w-3.5 h-3.5 text-[#8A6D3B]" />
          កំណត់ចំណាំគ្រូបង្រៀន (Speaker Notes — ភ្ជាប់ចូល PowerPoint ដោយស្វ័យប្រវត្តិ)
        </label>
        <textarea
          rows={2}
          value={slide.speakerNotes}
          onChange={(e) => onUpdateSlide((p) => ({ ...p, speakerNotes: e.target.value }))}
          autoComplete="off"
          spellCheck={false}
          className="w-full px-3 py-1.5 text-xs kh-body bg-[#FAF8F3] border border-[#D8CEBC] text-[#161B45] focus:outline-none focus:border-[#B6975B] resize-none"
        />
      </div>

      {/* Middle 3 Cols: Discussion Question + Page Ref */}
      <div className="lg:col-span-3 space-y-1.5">
        <div>
          <label className="flex items-center gap-1.5 kh-heading font-bold text-xs text-[#161B45] mb-1">
            <BookMarked className="w-3.5 h-3.5 text-[#8A6D3B]" />
            ទំព័រយោងសៀវភៅគោល
          </label>
          <input
            type="text"
            value={slide.sourcePages ?? ''}
            onChange={(e) => onUpdateSlide((p) => ({ ...p, sourcePages: e.target.value }))}
            placeholder="ឧ. ទំព័រ ១៥–២១"
            autoComplete="off"
            spellCheck={false}
            className="w-full px-2.5 py-1 text-xs kh-body bg-[#FAF8F3] border border-[#D8CEBC] text-[#161B45]"
          />
        </div>
        <input
          type="text"
          value={slide.discussionQuestion ?? ''}
          onChange={(e) => onUpdateSlide((p) => ({ ...p, discussionQuestion: e.target.value }))}
          placeholder="សំណួរពិភាក្សាថ្នាក់រៀន..."
          autoComplete="off"
          spellCheck={false}
          aria-label="សំណួរពិភាក្សាថ្នាក់រៀន"
          className="w-full px-2.5 py-1 text-xs kh-body bg-[#FAF8F3] border border-[#D8CEBC] text-[#161B45]"
        />
      </div>

      {/* Right 3 Cols: Variant, Cover/Infographic Zoom & Card Controls */}
      <div className="lg:col-span-3 flex flex-col justify-between gap-2">
        <div className="kh-heading font-bold text-xs text-[#8A6D3B]">
          គ្រប់គ្រងធាតុស្លាយ
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {slide.layout === 1 && slide.variant !== 'divider' && (
            <div className="w-full space-y-1">
              <div className="flex items-center justify-between text-[11px] kh-body text-[#333754]">
                <span>ពង្រីក/បង្រួមក្របសៀវភៅ</span>
                <span className="font-bold kh-tabular text-[#161B45]">
                  {toKhmerDigits(Math.round((slide.coverZoom ?? 1) * 100))}%
                </span>
              </div>
              <input
                type="range"
                aria-label="ពង្រីក ឬបង្រួមក្របសៀវភៅ"
                min={0.9}
                max={1.45}
                step={0.05}
                value={slide.coverZoom ?? 1}
                onChange={(e) =>
                  onUpdateSlide((p) => ({ ...p, coverZoom: Number(e.target.value) }))
                }
                className="w-full accent-[#161B45]"
              />
            </div>
          )}

          {slide.layout === 7 && (
            <div className="w-full space-y-1">
              <div className="flex items-center justify-between text-[11px] kh-body text-[#333754]">
                <span>ពង្រីករូបភាព Infographic</span>
                <span className="font-bold kh-tabular text-[#161B45]">
                  {toKhmerDigits(Math.round((slide.infographic?.zoom ?? 1) * 100))}%
                </span>
              </div>
              <input
                type="range"
                aria-label="ពង្រីករូបភាព Infographic"
                min={1}
                max={1.6}
                step={0.05}
                value={slide.infographic?.zoom ?? 1}
                onChange={(e) =>
                  onUpdateSlide((p) => ({
                    ...p,
                    infographic: {
                      assetId: p.infographic?.assetId ?? '',
                      caption: p.infographic?.caption ?? 'រូបភាព Infographic',
                      sourcePage: p.infographic?.sourcePage,
                      fit: p.infographic?.fit ?? 'contain',
                      zoom: Number(e.target.value),
                    },
                  }))
                }
                className="w-full accent-[#161B45]"
              />
            </div>
          )}

          {slide.layout === 4 && (
            <span className="text-[11px] kh-body text-[#333754]">
              ចុចផ្ទាល់លើបន្ទះ 3D ឬកាតកំណត់ចំណាំដើម្បីកែអក្សរ
            </span>
          )}

          {slide.layout === 9 && (
            <button
              type="button"
              onClick={() =>
                onUpdateSlide((p) => ({
                  ...p,
                  variant: p.variant === 'kpi' ? 'table' : 'kpi',
                }))
              }
              className="px-2.5 py-1.5 bg-[#ECE4D2] border border-[#B6975B] text-[11px] kh-heading font-bold text-[#161B45] cursor-pointer"
            >
              ប្តូរ៖ {slide.variant === 'kpi' ? 'តារាងប្រៀបធៀប' : 'ស្ថិតិ KPI'}
            </button>
          )}

          {slide.layout === 10 && (
            <button
              type="button"
              onClick={() =>
                onUpdateSlide((p) => ({
                  ...p,
                  variant:
                    p.variant === 'closing-roadmap' ? 'split-infographic' : 'closing-roadmap',
                }))
              }
              className="px-2.5 py-1.5 bg-[#ECE4D2] border border-[#B6975B] text-[11px] kh-heading font-bold text-[#161B45] cursor-pointer"
            >
              ប្តូរ៖{' '}
              {slide.variant === 'closing-roadmap' ? 'បំបែក Infographic' : 'ផែនទីបិទបញ្ចប់'}
            </button>
          )}

          {canManageItems && (
            <>
              <button
                type="button"
                onClick={handleAddItem}
                disabled={(slide.items?.length ?? 0) >= 4}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-[#FAF8F3] border border-[#D8CEBC] hover:border-[#B6975B] text-[11px] kh-heading font-bold text-[#161B45] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                បន្ថែមកាត
              </button>
              <button
                type="button"
                onClick={handleRemoveLastItem}
                disabled={(slide.items?.length ?? 0) <= 1}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-[#FAF8F3] border border-[#D8CEBC] hover:border-red-400 text-[11px] kh-heading font-bold text-[#161B45] disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                លុបកាតចុងក្រោយ
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
