import React from 'react';
import {
  BookOpen,
  FileDown,
  FileUp,
  Menu,
  Play,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { toKhmerDigits } from '../../utils/khmer';

interface StudioHeaderProps {
  slideCount: number;
  hasRealCover: boolean;
  onToggleMobileRail: () => void;
  onOpenPdfModal: () => void;
  onOpenExportModal: () => void;
  onOpenPresenter: () => void;
}

/**
 * Clean Khmer Executive Studio Header + Sleek Textbook CTA Ribbon.
 * Respects single-line control discipline and clear visual hierarchy.
 */
export const StudioHeader: React.FC<StudioHeaderProps> = ({
  slideCount,
  hasRealCover,
  onToggleMobileRail,
  onOpenPdfModal,
  onOpenExportModal,
  onOpenPresenter,
}) => {
  return (
    <div className="shrink-0 no-print">
      {/* Primary Top Bar */}
      <header className="bg-[#161B45] text-[#F4F1EA] border-b-2 border-[#B6975B] px-4 py-2.5 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="បើកបញ្ជីស្លាយ"
            onClick={onToggleMobileRail}
            className="lg:hidden p-1.5 text-[#F4E6C3] hover:bg-white/10 rounded cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 border border-[#B6975B] bg-[#1E2559] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-[#B6975B]" />
          </div>
          <span className="kh-heading font-extrabold text-sm sm:text-base text-white whitespace-nowrap truncate">
            ស្លាយបង្រៀន AI — ស.ជ.រ.ម.
          </span>
        </div>

        {/* Zone 2: Clean Metadata & Action Links */}
        <nav
          aria-label="មុខងារសំខាន់"
          className="hidden md:flex items-center gap-5 text-xs kh-heading font-bold text-[#ECE4D2]"
        >
          <span className="text-[#B6975B] whitespace-nowrap kh-tabular">
            {toKhmerDigits(slideCount)} ស្លាយ • ១៦:៩
          </span>
          <button
            type="button"
            onClick={onOpenPdfModal}
            className="hover:text-[#F4E6C3] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <FileUp className="w-3.5 h-3.5 text-[#B6975B]" />
            បញ្ចូល PDF (១០៣ ទំព័រ)
          </button>
          <button
            type="button"
            onClick={onOpenExportModal}
            className="hover:text-[#F4E6C3] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <FileDown className="w-3.5 h-3.5 text-[#B6975B]" />
            រក្សាទុកជា PowerPoint (.pptx)
          </button>
          <PWAInstallButton />
        </nav>

        {/* Zone 3: Primary CTA (Classroom Presenter Mode) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenExportModal}
            aria-label="រក្សាទុកជា PowerPoint"
            className="md:hidden p-2 bg-white/10 text-[#F4E6C3] hover:bg-white/20 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenPresenter}
            className="flex items-center gap-2 px-4 py-2 bg-[#B6975B] text-[#161B45] text-xs sm:text-sm kh-heading font-extrabold hover:bg-[#c8aa6d] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
          >
            <Play className="w-4 h-4 fill-current" />
            របៀបបង្រៀន
          </button>
        </div>
      </header>

      {/* Sleek Khmer Call-to-Action Banner */}
      <div className="bg-[#ECE4D2] border-b border-[#B6975B]/70 px-4 py-2 flex flex-wrap items-center justify-between gap-3">
        <p className="kh-body text-xs sm:text-[13px] text-[#161B45] leading-snug">
          <strong className="kh-heading font-bold text-[#8A6D3B] mr-1.5">
            {hasRealCover ? 'ក្របសៀវភៅគោលរួចរាល់ ៖' : 'ចាប់ផ្តើមរហ័ស ៖'}
          </strong>
          បញ្ចូលសៀវភៅ PDF (១០៣ ទំព័រ) ដើម្បីទាញយកក្របសៀវភៅ បង្កើតស្លាយពេញលេញ ទាញយក Infographic ស្វ័យប្រវត្តិ និងរក្សាទុកជា PowerPoint (.pptx)
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPdfModal}
            className="px-3 py-1 bg-[#161B45] text-[#F4E6C3] border border-[#B6975B] text-xs kh-heading font-bold hover:bg-[#232b68] cursor-pointer whitespace-nowrap"
          >
            បញ្ចូល / បង្កើតស្លាយពី PDF
          </button>
          <button
            type="button"
            onClick={onOpenExportModal}
            className="px-3 py-1 bg-white text-[#161B45] border border-[#B6975B] text-xs kh-heading font-bold hover:bg-[#FAF6EC] cursor-pointer whitespace-nowrap"
          >
            រក្សាទុកជា PowerPoint (.pptx)
          </button>
        </div>
      </div>
    </div>
  );
};
