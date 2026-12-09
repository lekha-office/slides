import React from 'react';
import { motion } from 'motion/react';
import { DiagonalWireframe, EditableText, GoldAccentRule } from './SlideMotifs';
import { Layout01CoverDivider } from './layouts/Layout01CoverDivider';
import { Layout02Cascading } from './layouts/Layout02Cascading';
import { Layout03Staircase } from './layouts/Layout03Staircase';
import { Layout04Architecture } from './layouts/Layout04Architecture';
import { Layout05Pipeline } from './layouts/Layout05Pipeline';
import { Layout06Pillars } from './layouts/Layout06Pillars';
import { Layout07Infographic } from './layouts/Layout07Infographic';
import { Layout08Process } from './layouts/Layout08Process';
import { Layout09TableKpi } from './layouts/Layout09TableKpi';
import { Layout10SplitClosing } from './layouts/Layout10SplitClosing';
import type { SlideLayoutProps } from './layouts/types';
import { formatSlideNumber } from '../../utils/khmer';

/**
 * Renders any slide at the strict 1920x1080 Khmer Executive Heritage-Modern coordinate canvas.
 * Full-bleed dark layouts (Layout 01 & Layout 10 Closing) manage their own framing;
 * Content layouts (02-09 & 10 Split) share the Warm Ivory (#F9F7F2) heritage chrome,
 * diagonal gold wireframe, header breadcrumb, gold underline reveal, and Khmer pagination.
 */
export const SlideRenderer: React.FC<SlideLayoutProps> = (props) => {
  const { slide, slideIndex, editable, fontScale, intensity, onUpdateSlide } = props;

  // Full-bleed dark slides
  if (slide.layout === 1) {
    return (
      <div className="relative w-[1920px] h-[1080px] overflow-hidden select-none">
        <Layout01CoverDivider {...props} />
        {/* Omit pagination on Slide 1 Cover, show on Chapter Dividers */}
        {slideIndex > 0 && (
          <div
            className="absolute bottom-[44px] right-[68px] kh-heading font-bold text-[#B6975B] kh-tabular"
            style={{ fontSize: `${Math.round(24 * fontScale)}px` }}
          >
            {formatSlideNumber(slideIndex + 1)}
          </div>
        )}
      </div>
    );
  }

  if (slide.layout === 10 && slide.variant === 'closing-roadmap') {
    return (
      <div className="relative w-[1920px] h-[1080px] overflow-hidden select-none">
        <Layout10SplitClosing {...props} />
        <div
          className="absolute bottom-[40px] right-[64px] kh-heading font-bold text-[#B6975B] kh-tabular z-20"
          style={{ fontSize: `${Math.round(24 * fontScale)}px` }}
        >
          {formatSlideNumber(slideIndex + 1)}
        </div>
      </div>
    );
  }

  // Standard Warm Ivory Content Slide Frame
  const renderBody = () => {
    switch (slide.layout) {
      case 2:
        return <Layout02Cascading {...props} />;
      case 3:
        return <Layout03Staircase {...props} />;
      case 4:
        return <Layout04Architecture {...props} />;
      case 5:
        return <Layout05Pipeline {...props} />;
      case 6:
        return <Layout06Pillars {...props} />;
      case 7:
        return <Layout07Infographic {...props} />;
      case 8:
        return <Layout08Process {...props} />;
      case 9:
        return <Layout09TableKpi {...props} />;
      case 10:
      default:
        return <Layout10SplitClosing {...props} />;
    }
  };

  return (
    <div className="relative w-[1920px] h-[1080px] bg-[#F9F7F2] text-[#161B45] flex flex-col px-[84px] pt-[56px] pb-[62px] overflow-hidden select-none">
      {/* Subtle Top Perimeter Hairline Accent */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 h-[8px] bg-gradient-to-r from-[#161B45] via-[#B6975B] to-[#161B45]"
        aria-hidden="true"
      />
      {/* Motif 2: Top-Right Architectural Wireframe */}
      <DiagonalWireframe position="top-right" opacity={0.18} />

      {/* Header Zone: Breadcrumb + Title + Subtitle + Gold Rule */}
      <header className="relative z-10 shrink-0 mb-7">
        <div className="flex items-center justify-between gap-6 mb-2">
          <EditableText
            value={slide.breadcrumb || slide.section}
            onChange={(val) => onUpdateSlide?.((p) => ({ ...p, breadcrumb: val }))}
            editable={editable}
            className="kh-heading font-bold text-[#8A6D3B] tracking-wide"
            style={{ fontSize: `${Math.round(20 * fontScale)}px` }}
          />
          {slide.sourcePages && (
            <span
              className="kh-body text-[#8A6D3B]/85 whitespace-nowrap"
              style={{ fontSize: `${Math.round(19 * fontScale)}px` }}
            >
              សៀវភៅគោល៖ {slide.sourcePages}
            </span>
          )}
        </div>

        <motion.div
          initial={intensity === 'off' ? false : { opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: intensity === 'energetic' ? 0.35 : 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <EditableText
            as="h2"
            value={slide.title}
            onChange={(val) => onUpdateSlide?.((p) => ({ ...p, title: val }))}
            editable={editable}
            className="kh-heading font-extrabold text-[#161B45]"
            style={{ fontSize: `${Math.round(44 * fontScale)}px`, lineHeight: 1.4 }}
          />
        </motion.div>

        <div className="mt-2 flex items-center gap-6">
          <GoldAccentRule width={220} intensity={intensity} withDot />
          {slide.subtitle && (
            <EditableText
              value={slide.subtitle}
              onChange={(val) => onUpdateSlide?.((p) => ({ ...p, subtitle: val }))}
              editable={editable}
              className="kh-body text-[#333754] flex-1 truncate"
              style={{ fontSize: `${Math.round(23 * fontScale)}px`, lineHeight: 1.55 }}
            />
          )}
        </div>
      </header>

      {/* Main Content Slot */}
      <div className="relative z-10 flex-1 min-h-0">{renderBody()}</div>

      {/* Footer Zone: Institutional Mark + Khmer Numeral Pagination (Motif 7) */}
      <footer className="relative z-10 shrink-0 mt-5 pt-3 border-t border-[#B6975B]/30 flex items-center justify-between">
        <span
          className="kh-body text-[#333754]/75"
          style={{ fontSize: `${Math.round(19 * fontScale)}px` }}
        >
          សាលាជាតិរដ្ឋបាលមូលដ្ឋាន (ស.ជ.រ.ម.) • មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI)
        </span>
        <span
          className="kh-heading font-extrabold text-[#161B45] kh-tabular"
          style={{ fontSize: `${Math.round(24 * fontScale)}px` }}
        >
          {formatSlideNumber(slideIndex + 1)}
        </span>
      </footer>
    </div>
  );
};
