/**
 * PowerPoint (.pptx) Export Engine powered by `pptxgenjs` + `html-to-image`.
 * Supports:
 *  1. Native Editable .pptx (Default) — maps all 10 layouts into editable PowerPoint shapes,
 *     text boxes, native tables, locked-aspect Cover & Book Infographics, Khmer fonts, and Speaker Notes.
 *  2. High-Res Visual .pptx — renders each 1920x1080 slide via html-to-image for 100% pixel fidelity
 *     on any machine even without Khmer fonts installed, plus native Speaker Notes.
 */

import PptxGenJS from 'pptxgenjs';
import { toPng } from 'html-to-image';
import type {
  AssetRecord,
  PptxExportMode,
  PptxFontPreset,
  SlideData,
} from '../types/slide';
import { formatKhmerQuote, formatSlideNumber, toKhmerDigits } from '../utils/khmer';

const COLORS = {
  ivory: 'F9F7F2',
  navy: '161B45',
  navyLight: '1E2559',
  gold: 'B6975B',
  parchment: 'ECE4D2',
  white: 'FFFFFF',
  bronze: '8A6D3B',
  slate: '333754',
  softIvory: 'F4F1EA',
  goldLight: 'F4E6C3',
  border: 'D7CEBC',
};

export interface PptxExportOptions {
  slides: SlideData[];
  assets: Record<string, AssetRecord>;
  mode: PptxExportMode;
  fontPreset: PptxFontPreset;
  fileName?: string;
  onProgress?: (current: number, total: number, statusKm: string) => void;
  /** Used in 'visual' mode to render a slide DOM element offscreen and capture PNG */
  renderSlideOffscreen?: (slide: SlideData, index: number) => Promise<HTMLElement | null>;
}

function getFonts(preset: PptxFontPreset): { heading: string; body: string } {
  if (preset === 'kantumruy') {
    return { heading: 'Kantumruy Pro', body: 'Hanuman' };
  }
  return { heading: 'Khmer OS Battambang', body: 'Khmer OS Siemreap' };
}

function buildSpeakerNotes(slide: SlideData): string {
  const parts: string[] = [];
  if (slide.sourcePages) {
    parts.push(`ប្រភពសៀវភៅគោល៖ ${slide.sourcePages}`);
  }
  if (slide.speakerNotes) {
    parts.push(slide.speakerNotes);
  }
  if (slide.discussionQuestion) {
    parts.push(`សំណួរពិភាក្សាថ្នាក់រៀន៖ ${slide.discussionQuestion}`);
  }
  return parts.join('\n\n');
}

function addContentSlideChrome(
  pptx: PptxGenJS,
  s: PptxGenJS.Slide,
  slide: SlideData,
  index: number,
  fonts: { heading: string; body: string }
) {
  s.background = { color: COLORS.ivory };
  // Top Navy/Gold header bar
  s.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.08,
    fill: { color: COLORS.navy },
    line: { color: COLORS.navy },
  });
  s.addShape(pptx.ShapeType.rect, {
    x: 4.0,
    y: 0,
    w: 5.333,
    h: 0.08,
    fill: { color: COLORS.gold },
    line: { color: COLORS.gold },
  });

  // Breadcrumb
  s.addText(slide.breadcrumb || slide.section, {
    x: 0.6,
    y: 0.24,
    w: 9.2,
    h: 0.3,
    fontFace: fonts.heading,
    fontSize: 12,
    bold: true,
    color: COLORS.bronze,
  });

  if (slide.sourcePages) {
    s.addText(`សៀវភៅគោល៖ ${slide.sourcePages}`, {
      x: 9.8,
      y: 0.24,
      w: 2.95,
      h: 0.3,
      align: 'right',
      fontFace: fonts.body,
      fontSize: 11,
      color: COLORS.bronze,
    });
  }

  // Slide Title
  s.addText(slide.title, {
    x: 0.6,
    y: 0.54,
    w: 12.13,
    h: 0.62,
    fontFace: fonts.heading,
    fontSize: 25,
    bold: true,
    color: COLORS.navy,
    valign: 'middle',
  });

  // Gold accent line
  s.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 1.22,
    w: 2.1,
    h: 0,
    line: { color: COLORS.gold, width: 2.2 },
  });

  if (slide.subtitle) {
    s.addText(slide.subtitle, {
      x: 2.85,
      y: 1.09,
      w: 9.85,
      h: 0.32,
      fontFace: fonts.body,
      fontSize: 14,
      color: COLORS.slate,
      valign: 'middle',
    });
  }

  // Footer hairline + institution + Khmer pagination
  s.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 7.02,
    w: 12.13,
    h: 0,
    line: { color: COLORS.gold, width: 0.75 },
  });

  s.addText('សាលាជាតិរដ្ឋបាលមូលដ្ឋាន (ស.ជ.រ.ម.) • មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI)', {
    x: 0.6,
    y: 7.08,
    w: 10.6,
    h: 0.32,
    fontFace: fonts.body,
    fontSize: 11,
    color: COLORS.slate,
  });

  s.addText(formatSlideNumber(index + 1), {
    x: 11.4,
    y: 7.06,
    w: 1.33,
    h: 0.35,
    align: 'right',
    fontFace: fonts.heading,
    fontSize: 14,
    bold: true,
    color: COLORS.navy,
  });
}

function renderNativeSlide(
  pptx: PptxGenJS,
  slide: SlideData,
  index: number,
  assets: Record<string, AssetRecord>,
  fonts: { heading: string; body: string }
) {
  const s = pptx.addSlide();
  s.addNotes(buildSpeakerNotes(slide));

  // --- LAYOUT 01: COVER OR CHAPTER DIVIDER ---
  if (slide.layout === 1) {
    s.background = { color: COLORS.navy };
    // Double gold perimeter frame
    s.addShape(pptx.ShapeType.rect, {
      x: 0.22,
      y: 0.22,
      w: 12.89,
      h: 7.06,
      fill: { transparency: 100 },
      line: { color: COLORS.gold, width: 1.8 },
    });

    if (slide.variant === 'divider') {
      s.addText(slide.section, {
        x: 0.95,
        y: 1.7,
        w: 11.4,
        h: 0.48,
        fontFace: fonts.heading,
        fontSize: 18,
        bold: true,
        color: COLORS.gold,
      });
      s.addText(slide.title, {
        x: 0.95,
        y: 2.25,
        w: 11.4,
        h: 1.6,
        fontFace: fonts.heading,
        fontSize: 36,
        bold: true,
        color: COLORS.white,
        lineSpacingMultiple: 1.35,
      });
      s.addShape(pptx.ShapeType.line, {
        x: 0.95,
        y: 4.1,
        w: 3.8,
        h: 0,
        line: { color: COLORS.gold, width: 2.5 },
      });
      if (slide.subtitle) {
        s.addText(slide.subtitle, {
          x: 0.95,
          y: 4.35,
          w: 10.6,
          h: 1.3,
          fontFace: fonts.body,
          fontSize: 19,
          color: COLORS.parchment,
          lineSpacingMultiple: 1.45,
        });
      }
      if (index > 0) {
        s.addText(formatSlideNumber(index + 1), {
          x: 11.5,
          y: 6.75,
          w: 1.2,
          h: 0.38,
          align: 'right',
          fontFace: fonts.heading,
          fontSize: 15,
          bold: true,
          color: COLORS.gold,
        });
      }
      return;
    }

    // Cover Slide (Split or Full)
    const coverAsset = slide.infographic?.assetId ? assets[slide.infographic.assetId] : undefined;
    if (slide.coverMode === 'full') {
      if (coverAsset) {
        s.addImage({
          data: coverAsset.dataUrl,
          x: 4.1,
          y: 0.42,
          w: 5.13,
          h: 6.66,
          sizing: { type: 'contain', w: 5.13, h: 6.66 },
        });
      }
      if (slide.coverShowOverlayText !== false) {
        s.addShape(pptx.ShapeType.rect, {
          x: 0.55,
          y: 6.1,
          w: 4.2,
          h: 0.95,
          fill: { color: COLORS.navyLight },
          line: { color: COLORS.gold, width: 1 },
        });
        s.addText(`${slide.presenter || ''}\n${slide.dateLabel || ''}`, {
          x: 0.72,
          y: 6.18,
          w: 3.9,
          h: 0.8,
          fontFace: fonts.body,
          fontSize: 13,
          color: COLORS.goldLight,
          lineSpacingMultiple: 1.35,
        });
      }
      return;
    }

    // Default Heritage Book-Cover Split (Left 42% Cover / Right 58% Metadata)
    s.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: 0.62,
      w: 4.42,
      h: 6.26,
      fill: { color: COLORS.navyLight },
      line: { color: COLORS.gold, width: 2.5 },
    });
    if (coverAsset) {
      s.addImage({
        data: coverAsset.dataUrl,
        x: 0.73,
        y: 0.7,
        w: 4.26,
        h: 6.1,
        sizing: { type: 'contain', w: 4.26, h: 6.1 },
      });
    } else {
      s.addText(
        `ក្រសួងមហាផ្ទៃ\nសាលាជាតិរដ្ឋបាលមូលដ្ឋាន\n\n«${slide.title}»\n\n${slide.author || ''}`,
        {
          x: 0.9,
          y: 1.2,
          w: 3.9,
          h: 5.0,
          align: 'center',
          valign: 'middle',
          fontFace: fonts.heading,
          fontSize: 17,
          bold: true,
          color: COLORS.goldLight,
          lineSpacingMultiple: 1.45,
        }
      );
    }

    s.addText(slide.institution || 'ក្រសួងមហាផ្ទៃ — សាលាជាតិរដ្ឋបាលមូលដ្ឋាន', {
      x: 5.5,
      y: 0.9,
      w: 7.2,
      h: 0.45,
      fontFace: fonts.heading,
      fontSize: 16,
      bold: true,
      color: COLORS.gold,
    });
    s.addText(slide.title, {
      x: 5.5,
      y: 1.42,
      w: 7.2,
      h: 1.65,
      fontFace: fonts.heading,
      fontSize: 32,
      bold: true,
      color: COLORS.white,
      lineSpacingMultiple: 1.35,
    });
    if (slide.subtitle) {
      s.addText(slide.subtitle, {
        x: 5.5,
        y: 3.18,
        w: 7.2,
        h: 0.85,
        fontFace: fonts.heading,
        fontSize: 20,
        bold: true,
        color: COLORS.parchment,
        lineSpacingMultiple: 1.4,
      });
    }
    s.addShape(pptx.ShapeType.line, {
      x: 5.5,
      y: 4.2,
      w: 3.0,
      h: 0,
      line: { color: COLORS.gold, width: 2.2 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 5.5,
      y: 4.55,
      w: 7.1,
      h: 2.1,
      fill: { color: COLORS.navyLight },
      line: { color: COLORS.gold, width: 1 },
    });
    s.addText(
      [
        { text: `${slide.author || 'រៀបចំដោយ៖ លោក លី ពៅមណីរត្ន'}\n`, options: { bold: true, color: COLORS.goldLight, fontSize: 18 } },
        { text: `${slide.presenter || ''}\n`, options: { color: COLORS.softIvory, fontSize: 15 } },
        { text: slide.dateLabel || 'ឆ្នាំ២០២៦', options: { color: COLORS.gold, fontSize: 14 } },
      ],
      {
        x: 5.8,
        y: 4.75,
        w: 6.5,
        h: 1.7,
        fontFace: fonts.body,
        lineSpacingMultiple: 1.5,
      }
    );
    return;
  }

  // --- LAYOUT 10 CLOSING ROADMAP ---
  if (slide.layout === 10 && slide.variant === 'closing-roadmap') {
    s.background = { color: COLORS.navy };
    s.addShape(pptx.ShapeType.rect, {
      x: 0.22,
      y: 0.22,
      w: 12.89,
      h: 7.06,
      fill: { transparency: 100 },
      line: { color: COLORS.gold, width: 1.6 },
    });
    s.addText(slide.title, {
      x: 0.65,
      y: 0.55,
      w: 12.0,
      h: 0.72,
      fontFace: fonts.heading,
      fontSize: 27,
      bold: true,
      color: COLORS.white,
    });
    const items = (slide.items ?? []).slice(0, 3);
    items.forEach((it, idx) => {
      const y = 1.55 + idx * 1.72;
      s.addShape(pptx.ShapeType.rect, {
        x: 0.75,
        y,
        w: 6.8,
        h: 1.48,
        fill: { color: COLORS.navyLight },
        line: { color: COLORS.gold, width: 1 },
      });
      s.addText(
        [
          { text: `${it.badge || `ជំហានទី ${toKhmerDigits(idx + 1)}`} • ${it.title}\n`, options: { bold: true, fontFace: fonts.heading, fontSize: 17, color: COLORS.goldLight } },
          { text: it.description || '', options: { fontFace: fonts.body, fontSize: 14, color: COLORS.softIvory } },
        ],
        { x: 0.95, y: y + 0.14, w: 6.4, h: 1.22, lineSpacingMultiple: 1.4 }
      );
    });

    s.addShape(pptx.ShapeType.rect, {
      x: 7.9,
      y: 1.55,
      w: 4.78,
      h: 4.92,
      fill: { color: '0F1336' },
      line: { color: COLORS.gold, width: 1.8 },
    });
    s.addText(formatKhmerQuote(slide.quoteText || ''), {
      x: 8.2,
      y: 1.9,
      w: 4.18,
      h: 3.3,
      fontFace: fonts.heading,
      fontSize: 18,
      bold: true,
      color: COLORS.white,
      lineSpacingMultiple: 1.5,
      valign: 'middle',
    });
    s.addText(slide.quoteAuthor || '', {
      x: 8.2,
      y: 5.45,
      w: 4.18,
      h: 0.75,
      fontFace: fonts.body,
      fontSize: 14,
      color: COLORS.gold,
    });
    s.addText(formatSlideNumber(index + 1), {
      x: 11.5,
      y: 6.72,
      w: 1.2,
      h: 0.35,
      align: 'right',
      fontFace: fonts.heading,
      fontSize: 14,
      bold: true,
      color: COLORS.gold,
    });
    return;
  }

  // --- STANDARD CONTENT SLIDES (LAYOUTS 02-09 & 10 SPLIT) ---
  addContentSlideChrome(pptx, s, slide, index, fonts);

  const items = slide.items ?? [];

  if (slide.layout === 2) {
    items.slice(0, 4).forEach((it, idx) => {
      const indent = idx * 0.22;
      const y = 1.52 + idx * 1.32;
      const hi = it.highlight || idx === 3;
      s.addShape(pptx.ShapeType.rect, {
        x: 0.6 + indent,
        y,
        w: 7.2 - indent,
        h: 1.16,
        fill: { color: hi ? COLORS.parchment : COLORS.white },
        line: { color: hi ? COLORS.gold : COLORS.border, width: 1.2 },
      });
      s.addText(
        [
          { text: `${it.badge || `កម្រិតទី ${toKhmerDigits(idx + 1)}`}៖ ${it.title}\n`, options: { bold: true, fontFace: fonts.heading, fontSize: 16, color: COLORS.navy } },
          { text: it.description || '', options: { fontFace: fonts.body, fontSize: 14, color: COLORS.slate } },
        ],
        { x: 0.78 + indent, y: y + 0.08, w: 6.84 - indent, h: 1.0, lineSpacingMultiple: 1.38 }
      );
    });
    // Right Note Card
    s.addShape(pptx.ShapeType.rect, {
      x: 8.1,
      y: 1.52,
      w: 4.62,
      h: 5.12,
      fill: { color: COLORS.navy },
      line: { color: COLORS.gold, width: 1.5 },
    });
    s.addText(slide.sideNoteTitle || 'កំណត់ចំណាំសំខាន់', {
      x: 8.38,
      y: 1.78,
      w: 4.05,
      h: 0.6,
      fontFace: fonts.heading,
      fontSize: 20,
      bold: true,
      color: COLORS.goldLight,
    });
    const noteLines = [
      slide.sideNoteBody || '',
      ...(slide.sideNoteBullets ?? []).map((b) => `• ${b}`),
    ]
      .filter(Boolean)
      .join('\n\n');
    s.addText(noteLines, {
      x: 8.38,
      y: 2.48,
      w: 4.05,
      h: 3.9,
      fontFace: fonts.body,
      fontSize: 15,
      color: COLORS.softIvory,
      lineSpacingMultiple: 1.45,
    });
    return;
  }

  if (slide.layout === 3) {
    items.slice(0, 3).forEach((it, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 2.6 - idx * 0.52;
      const h = 4.2 + idx * 0.52;
      const fill = idx === 2 ? COLORS.navy : idx === 1 ? COLORS.parchment : COLORS.white;
      const txtColor = idx === 2 ? COLORS.softIvory : COLORS.slate;
      const headColor = idx === 2 ? COLORS.white : COLORS.navy;
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w: 3.88,
        h,
        fill: { color: fill },
        line: { color: COLORS.gold, width: 1.4 },
      });
      s.addText(it.badge || `ដំណាក់កាលទី ${toKhmerDigits(idx + 1)}`, {
        x: x + 0.22,
        y: y + 0.18,
        w: 3.44,
        h: 0.35,
        fontFace: fonts.heading,
        fontSize: 13,
        bold: true,
        color: idx === 2 ? COLORS.gold : COLORS.bronze,
      });
      s.addText(it.title, {
        x: x + 0.22,
        y: y + 0.55,
        w: 3.44,
        h: 0.72,
        fontFace: fonts.heading,
        fontSize: 18,
        bold: true,
        color: headColor,
      });
      const bodyStr = it.bullets?.length
        ? it.bullets.map((b) => `• ${b}`).join('\n')
        : it.description || '';
      s.addText(bodyStr, {
        x: x + 0.22,
        y: y + 1.35,
        w: 3.44,
        h: h - 1.55,
        fontFace: fonts.body,
        fontSize: 15,
        color: txtColor,
        lineSpacingMultiple: 1.45,
      });
    });
    return;
  }

  if (slide.layout === 4) {
    items.slice(0, 2).forEach((it, idx) => {
      const isDark = idx === 1;
      const y = 1.65 + idx * 2.58;
      s.addShape(pptx.ShapeType.hexagon, {
        x: 0.6,
        y,
        w: 7.45,
        h: 2.22,
        fill: { color: isDark ? COLORS.navy : COLORS.white },
        line: { color: COLORS.gold, width: 2 },
      });
      s.addText(
        [
          { text: `${it.badge || ''}\n`, options: { fontSize: 13, bold: true, color: isDark ? COLORS.gold : COLORS.bronze, fontFace: fonts.heading } },
          { text: `${it.title}\n`, options: { fontSize: 19, bold: true, color: isDark ? COLORS.white : COLORS.navy, fontFace: fonts.heading } },
          { text: it.description || '', options: { fontSize: 14, color: isDark ? COLORS.softIvory : COLORS.slate, fontFace: fonts.body } },
        ],
        { x: 1.15, y: y + 0.2, w: 6.35, h: 1.85, lineSpacingMultiple: 1.4 }
      );
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 8.45,
      y: 1.65,
      w: 4.28,
      h: 4.8,
      fill: { color: COLORS.parchment },
      line: { color: COLORS.gold, width: 1.6 },
    });
    s.addText(slide.sideNoteTitle || 'កំណត់ចំណាំសំខាន់', {
      x: 8.7,
      y: 1.9,
      w: 3.78,
      h: 0.55,
      fontFace: fonts.heading,
      fontSize: 19,
      bold: true,
      color: COLORS.navy,
    });
    const noteBody = [
      slide.sideNoteBody || '',
      ...(slide.sideNoteBullets ?? []).map((b) => `• ${b}`),
    ]
      .filter(Boolean)
      .join('\n\n');
    s.addText(noteBody, {
      x: 8.7,
      y: 2.55,
      w: 3.78,
      h: 3.65,
      fontFace: fonts.body,
      fontSize: 15,
      color: COLORS.slate,
      lineSpacingMultiple: 1.45,
    });
    return;
  }

  if (slide.layout === 5) {
    items.slice(0, 3).forEach((it, idx) => {
      const x = 0.6 + idx * 4.14;
      const isGate = idx === 1;
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.52,
        w: 3.85,
        h: 0.55,
        fill: { color: isGate ? COLORS.gold : COLORS.navy },
      });
      s.addText(it.badge || `ជំហានទី ${toKhmerDigits(idx + 1)}`, {
        x: x + 0.16,
        y: 1.56,
        w: 3.53,
        h: 0.48,
        fontFace: fonts.heading,
        fontSize: 15,
        bold: true,
        color: isGate ? COLORS.navy : COLORS.white,
        valign: 'middle',
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: 2.07,
        w: 3.85,
        h: 3.72,
        fill: { color: isGate ? COLORS.parchment : COLORS.white },
        line: { color: isGate ? COLORS.gold : COLORS.border, width: 1.2 },
      });
      s.addText(it.title, {
        x: x + 0.18,
        y: 2.2,
        w: 3.5,
        h: 0.65,
        fontFace: fonts.heading,
        fontSize: 17,
        bold: true,
        color: COLORS.navy,
      });
      const bodyStr = it.bullets?.length
        ? it.bullets.map((b) => `• ${b}`).join('\n')
        : it.description || '';
      s.addText(bodyStr, {
        x: x + 0.18,
        y: 2.9,
        w: 3.5,
        h: 2.75,
        fontFace: fonts.body,
        fontSize: 14,
        color: COLORS.slate,
        lineSpacingMultiple: 1.45,
      });
    });

    s.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y: 6.02,
      w: 12.13,
      h: 0.78,
      fill: { color: COLORS.navy },
      line: { color: COLORS.gold, width: 1.5 },
    });
    s.addText(slide.corePrinciple || '', {
      x: 0.85,
      y: 6.08,
      w: 11.63,
      h: 0.66,
      align: 'center',
      valign: 'middle',
      fontFace: fonts.heading,
      fontSize: 16,
      bold: true,
      color: COLORS.goldLight,
    });
    return;
  }

  if (slide.layout === 6) {
    items.slice(0, 3).forEach((it, idx) => {
      const x = 0.6 + idx * 4.14;
      const isGold = idx === 1;
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.62,
        w: 3.85,
        h: 5.15,
        fill: { color: isGold ? COLORS.parchment : COLORS.white },
        line: { color: isGold ? COLORS.gold : COLORS.border, width: 1.4 },
      });
      s.addText(it.badge || `សសរស្តម្ភទី ${toKhmerDigits(idx + 1)}`, {
        x: x + 0.2,
        y: 1.82,
        w: 3.45,
        h: 0.35,
        align: 'center',
        fontFace: fonts.heading,
        fontSize: 14,
        bold: true,
        color: COLORS.bronze,
      });
      s.addText(it.title, {
        x: x + 0.2,
        y: 2.22,
        w: 3.45,
        h: 0.78,
        align: 'center',
        fontFace: fonts.heading,
        fontSize: 18,
        bold: true,
        color: COLORS.navy,
      });
      const bodyStr = it.bullets?.length
        ? it.bullets.map((b) => `• ${b}`).join('\n')
        : it.description || '';
      s.addText(bodyStr, {
        x: x + 0.22,
        y: 3.15,
        w: 3.4,
        h: 3.4,
        fontFace: fonts.body,
        fontSize: 15,
        color: COLORS.slate,
        lineSpacingMultiple: 1.45,
      });
    });
    return;
  }

  if (slide.layout === 7) {
    const asset = slide.infographic?.assetId ? assets[slide.infographic.assetId] : undefined;
    s.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y: 1.5,
      w: 12.13,
      h: 4.72,
      fill: { color: COLORS.white },
      line: { color: COLORS.gold, width: 1.6 },
    });
    if (asset) {
      s.addImage({
        data: asset.dataUrl,
        x: 0.72,
        y: 1.6,
        w: 11.89,
        h: 4.52,
        sizing: { type: 'contain', w: 11.89, h: 4.52 },
      });
    } else {
      s.addText('តំបន់បង្ហាញ Infographic ពីសៀវភៅគោល\n(សូមជ្រើសរើស/កាត់ Infographic ពីឯកសារ PDF)', {
        x: 1.2,
        y: 2.8,
        w: 10.9,
        h: 2.0,
        align: 'center',
        valign: 'middle',
        fontFace: fonts.heading,
        fontSize: 20,
        bold: true,
        color: COLORS.navy,
      });
    }
    s.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y: 6.32,
      w: 12.13,
      h: 0.56,
      fill: { color: COLORS.parchment },
      line: { color: COLORS.gold, width: 1 },
    });
    s.addText(slide.infographic?.caption || 'រូបភាព Infographic ពីសៀវភៅគោល', {
      x: 0.8,
      y: 6.36,
      w: 11.73,
      h: 0.48,
      fontFace: fonts.body,
      fontSize: 14,
      color: COLORS.navy,
      valign: 'middle',
    });
    return;
  }

  if (slide.layout === 8) {
    items.slice(0, 4).forEach((it, idx) => {
      const x = 0.6 + idx * 3.1;
      const hi = Boolean(it.highlight);
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: hi ? 1.52 : 1.72,
        w: 2.86,
        h: hi ? 5.05 : 4.85,
        fill: { color: hi ? COLORS.parchment : COLORS.white },
        line: { color: hi ? COLORS.gold : COLORS.border, width: hi ? 2 : 1.2 },
      });
      if (hi) {
        s.addText('☆ ចំណុចសំខាន់បំផុត', {
          x: x + 0.1,
          y: 1.62,
          w: 2.66,
          h: 0.34,
          align: 'center',
          fontFace: fonts.heading,
          fontSize: 12,
          bold: true,
          color: COLORS.bronze,
        });
      }
      s.addShape(pptx.ShapeType.ellipse, {
        x: x + 1.03,
        y: 2.08,
        w: 0.8,
        h: 0.8,
        fill: { color: hi ? COLORS.navy : COLORS.ivory },
        line: { color: COLORS.gold, width: 2 },
      });
      s.addText(it.badge || formatSlideNumber(idx + 1), {
        x: x + 1.03,
        y: 2.08,
        w: 0.8,
        h: 0.8,
        align: 'center',
        valign: 'middle',
        fontFace: fonts.heading,
        fontSize: 18,
        bold: true,
        color: hi ? COLORS.goldLight : COLORS.navy,
      });
      s.addText(it.title, {
        x: x + 0.16,
        y: 3.05,
        w: 2.54,
        h: 0.85,
        align: 'center',
        fontFace: fonts.heading,
        fontSize: 16,
        bold: true,
        color: COLORS.navy,
      });
      s.addText(it.description || '', {
        x: x + 0.16,
        y: 4.0,
        w: 2.54,
        h: 2.3,
        align: 'center',
        fontFace: fonts.body,
        fontSize: 14,
        color: COLORS.slate,
        lineSpacingMultiple: 1.42,
      });
    });
    return;
  }

  if (slide.layout === 9) {
    const isKpi = slide.variant === 'kpi' || (!slide.tableData && Boolean(slide.kpiStats?.length));
    if (isKpi) {
      const stats = (slide.kpiStats ?? []).slice(0, 4);
      const colW = (12.13 - (stats.length - 1) * 0.25) / Math.max(1, stats.length);
      stats.forEach((st, idx) => {
        const x = 0.6 + idx * (colW + 0.25);
        const isNavy = idx === 0;
        s.addShape(pptx.ShapeType.rect, {
          x,
          y: 1.55,
          w: colW,
          h: 4.25,
          fill: { color: isNavy ? COLORS.navy : idx === 1 ? COLORS.parchment : COLORS.white },
          line: { color: COLORS.gold, width: 1.4 },
        });
        s.addText(st.value, {
          x: x + 0.18,
          y: 1.8,
          w: colW - 0.36,
          h: 1.0,
          fontFace: fonts.heading,
          fontSize: 38,
          bold: true,
          color: isNavy ? COLORS.goldLight : COLORS.navy,
        });
        s.addText(st.label, {
          x: x + 0.18,
          y: 2.88,
          w: colW - 0.36,
          h: 0.82,
          fontFace: fonts.heading,
          fontSize: 17,
          bold: true,
          color: isNavy ? COLORS.white : COLORS.navy,
        });
        s.addText(st.sublabel || '', {
          x: x + 0.18,
          y: 3.76,
          w: colW - 0.36,
          h: 1.7,
          fontFace: fonts.body,
          fontSize: 14,
          color: isNavy ? COLORS.parchment : COLORS.slate,
          lineSpacingMultiple: 1.42,
        });
      });
      if (slide.corePrinciple) {
        s.addShape(pptx.ShapeType.rect, {
          x: 0.6,
          y: 6.02,
          w: 12.13,
          h: 0.78,
          fill: { color: COLORS.navy },
          line: { color: COLORS.gold, width: 1.4 },
        });
        s.addText(slide.corePrinciple, {
          x: 0.85,
          y: 6.08,
          w: 11.63,
          h: 0.66,
          align: 'center',
          valign: 'middle',
          fontFace: fonts.heading,
          fontSize: 15,
          bold: true,
          color: COLORS.goldLight,
        });
      }
      return;
    }

    // Native PowerPoint Table
    const td = slide.tableData ?? { headers: ['លក្ខណៈ', 'ព័ត៌មាន'], rows: [['—', '—']] };
    const tableRows: PptxGenJS.TableRow[] = [
      td.headers.map((h) => ({
        text: h,
        options: {
          bold: true,
          fontFace: fonts.heading,
          fontSize: 16,
          color: COLORS.goldLight,
          fill: { color: COLORS.navy },
          valign: 'middle' as const,
          margin: 8,
        },
      })),
      ...td.rows.slice(0, 5).map((r, rIdx) =>
        r.map((cell, cIdx) => ({
          text: cell,
          options: {
            bold: cIdx === 0,
            fontFace: cIdx === 0 ? fonts.heading : fonts.body,
            fontSize: 15,
            color: cIdx === 0 ? COLORS.navy : COLORS.slate,
            fill: { color: cIdx === 0 ? COLORS.parchment : rIdx % 2 === 0 ? COLORS.white : COLORS.ivory },
            valign: 'middle' as const,
            margin: 8,
          },
        }))
      ),
    ];

    s.addTable(tableRows, {
      x: 0.6,
      y: 1.62,
      w: 12.13,
      border: { pt: 1, color: COLORS.border },
      autoPage: false,
    });
    return;
  }

  // --- LAYOUT 10 SPLIT INFOGRAPHIC + TAKEAWAYS ---
  const asset = slide.infographic?.assetId ? assets[slide.infographic.assetId] : undefined;
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.52,
    w: 7.1,
    h: 5.2,
    fill: { color: COLORS.white },
    line: { color: COLORS.gold, width: 1.5 },
  });
  if (asset) {
    s.addImage({
      data: asset.dataUrl,
      x: 0.72,
      y: 1.62,
      w: 6.86,
      h: 4.65,
      sizing: { type: 'contain', w: 6.86, h: 4.65 },
    });
  }
  s.addText(slide.infographic?.caption || 'រូបភាព Infographic ពីសៀវភៅគោល', {
    x: 0.72,
    y: 6.32,
    w: 6.86,
    h: 0.34,
    fontFace: fonts.body,
    fontSize: 12,
    color: COLORS.bronze,
  });

  items.slice(0, 4).forEach((it, idx) => {
    const h = items.length <= 3 ? 1.55 : 1.18;
    const y = 1.52 + idx * (h + 0.18);
    s.addShape(pptx.ShapeType.rect, {
      x: 8.0,
      y,
      w: 4.73,
      h,
      fill: { color: idx === 0 ? COLORS.parchment : COLORS.white },
      line: { color: idx === 0 ? COLORS.gold : COLORS.border, width: 1.2 },
    });
    s.addText(
      [
        { text: `${toKhmerDigits(idx + 1)}. ${it.title}\n`, options: { bold: true, fontFace: fonts.heading, fontSize: 16, color: COLORS.navy } },
        { text: it.description || '', options: { fontFace: fonts.body, fontSize: 14, color: COLORS.slate } },
      ],
      { x: 8.18, y: y + 0.1, w: 4.38, h: h - 0.18, lineSpacingMultiple: 1.38 }
    );
  });
}

/**
 * Main entry point to export the slide deck to .pptx and trigger browser download.
 */
export async function exportDeckToPptx(options: PptxExportOptions): Promise<void> {
  const {
    slides,
    assets,
    mode,
    fontPreset,
    fileName = 'មូលដ្ឋានគ្រឹះAI_ស្លាយបង្រៀន_២០២៦.pptx',
    onProgress,
    renderSlideOffscreen,
  } = options;

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // Exact 13.333 x 7.5 inches (16:9)
  pptx.author = 'សាលាជាតិរដ្ឋបាលមូលដ្ឋាន — ក្រសួងមហាផ្ទៃ';
  pptx.title = 'មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI) សម្រាប់ការងារប្រចាំថ្ងៃប្រកបដោយប្រសិទ្ធភាព';
  pptx.subject = 'វគ្គបណ្តុះបណ្តាល AI ជាភាសាខ្មែរ';

  const fonts = getFonts(fontPreset);

  for (let i = 0; i < slides.length; i += 1) {
    const slide = slides[i];
    onProgress?.(
      i + 1,
      slides.length,
      `កំពុងបង្កើតឯកសារ PowerPoint (.pptx)... ស្លាយទី ${toKhmerDigits(i + 1)} / ${toKhmerDigits(slides.length)}`
    );

    if (mode === 'visual' && renderSlideOffscreen) {
      const node = await renderSlideOffscreen(slide, i);
      if (node) {
        const pngData = await toPng(node, {
          width: 1920,
          height: 1080,
          pixelRatio: 1,
          cacheBust: true,
        });
        const s = pptx.addSlide();
        s.addImage({
          data: pngData,
          x: 0,
          y: 0,
          w: 13.333,
          h: 7.5,
        });
        s.addNotes(buildSpeakerNotes(slide));
      } else {
        renderNativeSlide(pptx, slide, i, assets, fonts);
      }
    } else {
      renderNativeSlide(pptx, slide, i, assets, fonts);
    }

    // Yield briefly to keep UI progress bar fluid
    await new Promise((r) => setTimeout(r, 15));
  }

  onProgress?.(slides.length, slides.length, 'កំពុងរៀបចំទាញយកឯកសារ PowerPoint (.pptx)...');
  await pptx.writeFile({ fileName });
}
