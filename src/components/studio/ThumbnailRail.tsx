import React, { useMemo, useState } from 'react';
import { Copy, GripVertical, Plus, Search, Trash2 } from 'lucide-react';
import type { SlideData } from '../../types/slide';
import { formatSlideNumber, LAYOUT_METADATA, toKhmerDigits } from '../../utils/khmer';

interface ThumbnailRailProps {
  slides: SlideData[];
  selectedSlideId: string;
  onSelectSlide: (id: string) => void;
  onAddSlide: (afterId?: string) => void;
  onDuplicateSlide: (id: string) => void;
  onDeleteSlide: (id: string) => void;
  onReorderSlides: (fromIndex: number, toIndex: number) => void;
}

/**
 * Left Thumbnail Navigator with instant Khmer search across all slides,
 * section labels, drag-and-drop slide reordering, Add / Duplicate / Delete controls.
 */
export const ThumbnailRail: React.FC<ThumbnailRailProps> = ({
  slides,
  selectedSlideId,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onReorderSlides,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return slides
      .map((slide, originalIndex) => ({ slide, originalIndex }))
      .filter(({ slide }) => {
        if (!q) return true;
        return (
          slide.title.toLowerCase().includes(q) ||
          slide.section.toLowerCase().includes(q) ||
          (slide.subtitle?.toLowerCase().includes(q) ?? false) ||
          slide.speakerNotes.toLowerCase().includes(q)
        );
      });
  }, [slides, searchQuery]);

  return (
    <aside
      aria-label="បញ្ជីស្លាយទាំងអស់"
      className="w-64 lg:w-72 shrink-0 bg-[#FFFFFF] border-r border-[#D8CEBC] flex flex-col h-full overflow-hidden"
    >
      {/* Top Search & Add Header */}
      <div className="p-3 border-b border-[#D8CEBC] space-y-2.5 bg-[#FAF8F3]">
        <div className="flex items-center justify-between">
          <span className="kh-heading font-bold text-xs text-[#161B45]">
            ស្លាយសរុប ({toKhmerDigits(slides.length)})
          </span>
          <button
            type="button"
            onClick={() => onAddSlide(selectedSlideId)}
            className="flex items-center gap-1 px-2.5 py-1 bg-[#161B45] text-[#F4E6C3] text-xs kh-heading font-bold hover:bg-[#232b68] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#B6975B]" />
            បន្ថែមស្លាយ
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#8A6D3B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ស្វែងរកស្លាយជាភាសាខ្មែរ..."
            autoComplete="off"
            spellCheck={false}
            aria-label="ស្វែងរកស្លាយ"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs kh-body bg-white border border-[#D8CEBC] text-[#161B45] focus:outline-none focus:border-[#B6975B]"
          />
        </div>
      </div>

      {/* Scrollable Slide Cards */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 studio-scroll">
        {filteredItems.length === 0 ? (
          <div className="text-center py-8 px-3 text-xs kh-body text-[#333754]">
            មិនមានស្លាយត្រូវនឹងពាក្យស្វែងរក «{searchQuery}» ទេ។
          </div>
        ) : (
          filteredItems.map(({ slide, originalIndex }, idx) => {
            const isSelected = slide.id === selectedSlideId;
            const prevSection = idx > 0 ? filteredItems[idx - 1].slide.section : null;
            const showSectionHeader = slide.section !== prevSection;
            const isDarkSlide =
              slide.layout === 1 || (slide.layout === 10 && slide.variant === 'closing-roadmap');

            return (
              <React.Fragment key={slide.id}>
                {showSectionHeader && (
                  <div className="pt-2 pb-1 px-1 text-[11px] kh-heading font-bold text-[#8A6D3B] truncate border-b border-[#ECE4D2]">
                    {slide.section}
                  </div>
                )}

                <div
                  draggable={!searchQuery}
                  onDragStart={() => setDragIndex(originalIndex)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverIndex(originalIndex);
                  }}
                  onDragLeave={() => setDragOverIndex(null)}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== originalIndex) {
                      onReorderSlides(dragIndex, originalIndex);
                    }
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`group relative border-2 transition-all ${
                    isSelected
                      ? 'border-[#161B45] bg-[#ECE4D2]/60 shadow-sm'
                      : dragOverIndex === originalIndex
                        ? 'border-[#B6975B] bg-[#FAF6EC]'
                        : 'border-[#E6DEC8] bg-white hover:border-[#B6975B]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSlide(slide.id)}
                    className="w-full text-left p-2.5 cursor-pointer block"
                  >
                    {/* Mini 16:9 Visual Card Preview */}
                    <div
                      className={`w-full aspect-video mb-2 p-2.5 flex flex-col justify-between border overflow-hidden ${
                        isDarkSlide
                          ? 'bg-[#161B45] text-[#F4F1EA] border-[#B6975B]'
                          : 'bg-[#F9F7F2] text-[#161B45] border-[#D8CEBC]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] kh-heading font-bold text-[#B6975B]">
                        <span className="kh-tabular">{formatSlideNumber(originalIndex + 1)}</span>
                        <span className="truncate ml-2">
                          {LAYOUT_METADATA[slide.layout].shortKm}
                        </span>
                      </div>
                      <div className="kh-heading font-bold text-[11px] leading-snug line-clamp-2">
                        {slide.title}
                      </div>
                      <div className="h-[2px] w-10 bg-[#B6975B]" />
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="kh-heading font-bold text-[#161B45] truncate">
                        {formatSlideNumber(originalIndex + 1)}. {slide.title}
                      </span>
                    </div>
                  </button>

                  {/* Hover Action Strip (Reorder Handle, Duplicate, Delete) */}
                  <div className="flex items-center justify-between px-2 pb-1.5 text-[#8A6D3B]">
                    <span
                      className="flex items-center gap-1 text-[10px] kh-body opacity-75 cursor-grab"
                      title="អូសដើម្បីប្តូរលំដាប់ស្លាយ"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                      {slide.sourcePages || 'កែបាន'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`ចម្លងស្លាយទី ${originalIndex + 1}`}
                        onClick={() => onDuplicateSlide(slide.id)}
                        className="p-1 hover:bg-[#161B45] hover:text-[#F4E6C3] rounded cursor-pointer"
                        title="ចម្លងស្លាយ"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          aria-label={`លុបស្លាយទី ${originalIndex + 1}`}
                          onClick={() => onDeleteSlide(slide.id)}
                          className="p-1 hover:bg-red-700 hover:text-white rounded cursor-pointer"
                          title="លុបស្លាយ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>
    </aside>
  );
};
