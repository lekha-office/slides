/**
 * Pure Khmer formatting, layout selection, batching, and geometry utilities.
 * Decoupled from browser/DOM APIs so they can be verified with node:test.
 */

import type { SlideCardItem, SlideData, SlideLayoutId } from '../types/slide';

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'] as const;

/**
 * Converts ASCII digits (0-9) in any string or number into Khmer numerals (០-៩).
 */
export function toKhmerDigits(input: number | string): string {
  return String(input).replace(/[0-9]/g, (digit) => KHMER_DIGITS[Number(digit)] ?? digit);
}

/**
 * Formats a 1-based slide index as a zero-padded Khmer numeral (e.g., 2 -> "០២", 105 -> "១០៥").
 */
export function formatSlideNumber(oneBasedIndex: number): string {
  const safe = Math.max(1, Math.floor(oneBasedIndex));
  const padded = safe < 10 ? `0${safe}` : String(safe);
  return toKhmerDigits(padded);
}

/**
 * Formats a tier or step badge label in formal Khmer.
 */
export function formatKhmerStepBadge(kind: 'level' | 'step' | 'part', index: number): string {
  const num = toKhmerDigits(Math.max(1, Math.floor(index)));
  if (kind === 'level') return `កម្រិតទី ${num}`;
  if (kind === 'step') return `ជំហានទី ${num}`;
  return `ផ្នែកទី ${num}`;
}

/**
 * Wraps a quotation cleanly in Khmer guillemets « ... ».
 */
export function formatKhmerQuote(text: string): string {
  const trimmed = text.trim().replace(/^«\s*|\s*»$/g, '');
  return `« ${trimmed} »`;
}

/**
 * Clamps normalized bounding box coordinates [ymin, xmin, ymax, xmax] to 0..1000
 * while guaranteeing a minimum visible crop region (at least 40x40 units).
 */
export function clampCropBox(
  box: [number, number, number, number]
): [number, number, number, number] {
  const MIN_SPAN = 40;
  let [ymin, xmin, ymax, xmax] = box.map((v) =>
    Number.isFinite(v) ? Math.max(0, Math.min(1000, Math.round(v))) : 0
  ) as [number, number, number, number];

  if (ymax < ymin) [ymin, ymax] = [ymax, ymin];
  if (xmax < xmin) [xmin, xmax] = [xmax, xmin];

  if (ymax - ymin < MIN_SPAN) {
    ymax = Math.min(1000, ymin + MIN_SPAN);
    ymin = Math.max(0, ymax - MIN_SPAN);
  }
  if (xmax - xmin < MIN_SPAN) {
    xmax = Math.min(1000, xmin + MIN_SPAN);
    xmin = Math.max(0, xmax - MIN_SPAN);
  }
  return [ymin, xmin, ymax, xmax];
}

/**
 * Picks a valid slide layout (2..10) that does not repeat the immediately preceding layout.
 */
export function computeNextNonConsecutiveLayout(
  preferred: SlideLayoutId,
  previousLayout?: SlideLayoutId
): SlideLayoutId {
  if (!previousLayout || preferred !== previousLayout) {
    return preferred;
  }
  const rotation: SlideLayoutId[] = [2, 3, 4, 5, 6, 8, 9, 10, 7];
  const idx = rotation.indexOf(preferred);
  const next = rotation[(idx + 1) % rotation.length];
  return next === previousLayout ? rotation[(idx + 2) % rotation.length] : next;
}

export interface PageBatch {
  batchIndex: number;
  startPage: number;
  endPage: number;
  sectionHint: string;
}

/**
 * Segments a textbook page range into logical teaching batches (default 5 pages per batch)
 * with curriculum section hints aligned to the 103-page official Khmer AI training textbook.
 */
export function buildPdfBatches(
  startPage: number,
  endPage: number,
  batchSize = 5
): PageBatch[] {
  const safeStart = Math.max(2, Math.floor(startPage)); // Page 1 is always Book Cover
  const safeEnd = Math.max(safeStart, Math.floor(endPage));
  const safeSize = Math.max(1, Math.min(10, Math.floor(batchSize)));

  const batches: PageBatch[] = [];
  let cursor = safeStart;
  let guard = 0;
  const MAX_BATCHES = 500;

  while (cursor <= safeEnd && guard < MAX_BATCHES) {
    const batchEnd = Math.min(safeEnd, cursor + safeSize - 1);
    batches.push({
      batchIndex: batches.length,
      startPage: cursor,
      endPage: batchEnd,
      sectionHint: inferTextbookSection(cursor),
    });
    cursor = batchEnd + 1;
    guard += 1;
  }

  return batches;
}

/**
 * Infers the official textbook curriculum part/section based on approximate page ranges.
 */
export function inferTextbookSection(pageNumber: number): string {
  if (pageNumber <= 12) return 'ផ្នែកទី១៖ សេចក្តីផ្តើម — យុគសម័យ AI និងឥទ្ធិពល';
  if (pageNumber <= 24) return 'ផ្នែកទី១៖ ក្របខ័ណ្ឌគោលនយោបាយ AI នៅកម្ពុជា និងបញ្ហាប្រឈមទាំង ៧';
  if (pageNumber <= 42) return 'ផ្នែកទី១៖ ការយល់ដឹងជាមូលដ្ឋានអំពី AI (និយមន័យ ប្រវត្តិ ប្រភេទ និងដំណើរការ)';
  if (pageNumber <= 55) return 'ផ្នែកទី២៖ ការស្វែងយល់អំពី Generative AI និង Agentic AI';
  if (pageNumber <= 74) return 'ផ្នែកទី២៖ ឧបករណ៍ AI បរទេស (៧៤) ស្នាដៃកូនខ្មែរ (១១) និង Leaderboards';
  if (pageNumber <= 94) return 'ផ្នែកទី២៖ ការប្រើប្រាស់ Generative AI, Agentic AI, NotebookLM និង Prompt/Skill';
  return 'ផ្នែកទី២៖ ការសង្ខេបខ្លឹមសារ និងអនុសាសន៍';
}

/**
 * Normalizes and validates raw slide JSON returned by Gemini API so UI never crashes on malformed fields.
 */
export function sanitizeGeneratedSlides(
  rawSlides: unknown[],
  previousLayout?: SlideLayoutId
): SlideData[] {
  const result: SlideData[] = [];
  let lastLayout = previousLayout;

  for (let i = 0; i < rawSlides.length; i += 1) {
    const raw = rawSlides[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') continue;

    const rawLayoutNum = Number(raw.layout);
    const validLayout =
      rawLayoutNum >= 1 && rawLayoutNum <= 10
        ? (Math.round(rawLayoutNum) as SlideLayoutId)
        : (6 as SlideLayoutId);
    const finalLayout =
      validLayout === 1
        ? 1
        : computeNextNonConsecutiveLayout(validLayout, lastLayout);
    lastLayout = finalLayout;

    const items = Array.isArray(raw.items)
      ? raw.items.slice(0, 6).map((item, idx) => {
          const obj = (item ?? {}) as Record<string, unknown>;
          return {
            id: `item-${Date.now()}-${i}-${idx}`,
            badge: typeof obj.badge === 'string' ? obj.badge : undefined,
            title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : `ចំណុចទី ${toKhmerDigits(idx + 1)}`,
            description: typeof obj.description === 'string' ? obj.description.trim() : undefined,
            bullets: Array.isArray(obj.bullets)
              ? obj.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0).slice(0, 5)
              : undefined,
            highlight: Boolean(obj.highlight),
            iconName: typeof obj.iconName === 'string' ? (obj.iconName as SlideCardItem['iconName']) : undefined,
          };
        })
      : undefined;

    const kpiStats = Array.isArray(raw.kpiStats)
      ? raw.kpiStats.slice(0, 4).map((k, idx) => {
          const obj = (k ?? {}) as Record<string, unknown>;
          return {
            id: `kpi-${Date.now()}-${i}-${idx}`,
            value: typeof obj.value === 'string' ? obj.value : '០%',
            numericValue: typeof obj.numericValue === 'number' ? obj.numericValue : undefined,
            suffix: typeof obj.suffix === 'string' ? obj.suffix : undefined,
            label: typeof obj.label === 'string' ? obj.label : '',
            sublabel: typeof obj.sublabel === 'string' ? obj.sublabel : undefined,
            progress: typeof obj.progress === 'number' ? Math.max(0, Math.min(100, obj.progress)) : undefined,
          };
        })
      : undefined;

    let tableData: SlideData['tableData'];
    if (raw.tableData && typeof raw.tableData === 'object') {
      const td = raw.tableData as Record<string, unknown>;
      const headers = Array.isArray(td.headers)
        ? td.headers.filter((h): h is string => typeof h === 'string')
        : [];
      const rows = Array.isArray(td.rows)
        ? td.rows
            .filter((r): r is unknown[] => Array.isArray(r))
            .slice(0, 5)
            .map((r) => r.map((cell) => String(cell ?? '')))
        : [];
      if (headers.length > 0 && rows.length > 0) {
        tableData = { headers, rows };
      }
    }

    const slide: SlideData = {
      id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${i}`,
      layout: finalLayout,
      variant:
        typeof raw.variant === 'string'
          ? (raw.variant as SlideData['variant'])
          : finalLayout === 1
            ? 'divider'
            : finalLayout === 9
              ? kpiStats && kpiStats.length > 0
                ? 'kpi'
                : 'table'
              : finalLayout === 10
                ? 'split-infographic'
                : undefined,
      section: typeof raw.section === 'string' && raw.section.trim() ? raw.section.trim() : 'ផ្នែកទី១៖ សេចក្តីផ្តើម',
      breadcrumb: typeof raw.breadcrumb === 'string' && raw.breadcrumb.trim() ? raw.breadcrumb.trim() : 'មូលដ្ឋានគ្រឹះ AI',
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'ចំណងជើងស្លាយ',
      subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.trim() : undefined,
      items,
      sideNoteTitle: typeof raw.sideNoteTitle === 'string' ? raw.sideNoteTitle.trim() : undefined,
      sideNoteBody: typeof raw.sideNoteBody === 'string' ? raw.sideNoteBody.trim() : undefined,
      sideNoteBullets: Array.isArray(raw.sideNoteBullets)
        ? raw.sideNoteBullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
        : undefined,
      corePrinciple: typeof raw.corePrinciple === 'string' ? raw.corePrinciple.trim() : undefined,
      quoteText: typeof raw.quoteText === 'string' ? raw.quoteText.trim() : undefined,
      quoteAuthor: typeof raw.quoteAuthor === 'string' ? raw.quoteAuthor.trim() : undefined,
      tableData,
      kpiStats,
      speakerNotes:
        typeof raw.speakerNotes === 'string' && raw.speakerNotes.trim()
          ? raw.speakerNotes.trim()
          : 'កំណត់ចំណាំសម្រាប់គ្រូបង្រៀន៖ សូមពន្យល់ខ្លឹមសារសំខាន់ៗ និងលើកឧទាហរណ៍ជាក់ស្តែងក្នុងការងាររដ្ឋបាល។',
      discussionQuestion:
        typeof raw.discussionQuestion === 'string' ? raw.discussionQuestion.trim() : undefined,
      sourcePages: typeof raw.sourcePages === 'string' ? raw.sourcePages.trim() : undefined,
    };

    result.push(slide);
  }

  return result;
}

/**
 * Counts how many click-to-reveal steps exist on a given slide.
 */
export function getRevealStepCount(slide: SlideData): number {
  if (slide.layout === 1) return 1;
  if (slide.layout === 7) return 1;
  if (slide.layout === 9) {
    if (slide.variant === 'kpi' && slide.kpiStats?.length) return slide.kpiStats.length;
    if (slide.tableData?.rows.length) return slide.tableData.rows.length;
    return 1;
  }
  const itemCount = slide.items?.length ?? 0;
  const hasSideNote = Boolean(slide.sideNoteTitle || slide.sideNoteBody || slide.sideNoteBullets?.length);
  const hasCoreStrip = Boolean(slide.corePrinciple || slide.quoteText);
  return Math.max(1, itemCount + (hasSideNote ? 1 : 0) + (hasCoreStrip ? 1 : 0));
}

export const LAYOUT_METADATA: Record<
  SlideLayoutId,
  { nameKm: string; shortKm: string; descriptionKm: string }
> = {
  1: {
    nameKm: 'ក្របមុខសៀវភៅ / ខណ្ឌផ្នែក',
    shortKm: '០១ • ក្រប / ខណ្ឌផ្នែក',
    descriptionKm: 'ក្របសៀវភៅផ្លូវការ ឬស្លាយបំបែកជំពូកផ្ទៃខៀវចាស់',
  },
  2: {
    nameKm: 'ក្របខ័ណ្ឌ ៤ កម្រិត + កំណត់ចំណាំ',
    shortKm: '០២ • ៤ កម្រិត',
    descriptionKm: 'កាត ៤ កម្រិតតម្រៀបជម្រាលអមដោយកាតកំណត់ចំណាំខាងស្តាំ',
  },
  3: {
    nameKm: 'ដំណាក់កាលកើនឡើង ៣ កម្រិត',
    shortKm: '០៣ • ជណ្តើរ ៣ កម្រិត',
    descriptionKm: 'ការវិវត្តជាជណ្តើរ ៣ កម្រិតអមដោយព្រួញមាសឡើងលើ',
  },
  4: {
    nameKm: 'ស្ថាបត្យកម្ម ២ ស្រទាប់',
    shortKm: '០៤ • ២ ស្រទាប់ 3D',
    descriptionKm: 'បន្ទះឆកោណ 3D ពីរស្រទាប់ភ្ជាប់ទៅកាតសង្ខេប',
  },
  5: {
    nameKm: 'លំហូរ ធាតុចូល → ត្រួតពិនិត្យ → លទ្ធផល',
    shortKm: '០៥ • លំហូរ ៣ ដំណាក់',
    descriptionKm: 'ជួរឈរ ៣ តភ្ជាប់គ្នា និងរបារគោលការណ៍ស្នូលខាងក្រោម',
  },
  6: {
    nameKm: 'សសរស្តម្ភ ៣ ជួរឈរ',
    shortKm: '០៦ • សសរស្តម្ភ ៣',
    descriptionKm: 'រង្វង់រូបតំណាងឆ្លាស់ពណ៌ខៀវ-មាសពីលើកាត ៣',
  },
  7: {
    nameKm: 'បង្ហាញ Infographic ពីសៀវភៅ',
    shortKm: '០៧ • Infographic ពេញ',
    descriptionKm: 'បង្ហាញរូបភាព Infographic ពេញផ្ទៃស្លាយជាមួយប្រភពទំព័រ',
  },
  8: {
    nameKm: 'ដំណើរការ ៤ ជំហាន',
    shortKm: '០៨ • ៤ ជំហាន + ផ្កាយ',
    descriptionKm: 'ជំហានផ្តេក ៤ អមដោយផ្កាយបញ្ជាក់ចំណុចសំខាន់បំផុត',
  },
  9: {
    nameKm: 'តារាងប្រៀបធៀប ឬទិន្នន័យ KPI',
    shortKm: '០៩ • តារាង / KPI',
    descriptionKm: 'តារាងប្រៀបធៀបអក្សរធំច្បាស់ ឬកាតស្ថិតិរាប់លេខ',
  },
  10: {
    nameKm: 'បំបែក Infographic + ខ្លឹមសារ / បិទបញ្ចប់',
    shortKm: '១០ • បំបែក / បិទបញ្ចប់',
    descriptionKm: 'ស្លាយបំបែក ៦០/៤០ ឬផែនទីបង្ហាញផ្លូវបិទបញ្ចប់',
  },
};
