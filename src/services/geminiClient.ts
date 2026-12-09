/**
 * Client-side API bridge to server-side /api/gemini/* routes.
 * Never accesses API keys or imports @google/genai in the browser.
 */

import type { SlideData, SlideLayoutId } from '../types/slide';
import { clampCropBox, sanitizeGeneratedSlides } from '../utils/khmer';

export interface DetectedInfographicRegion {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
  captionKm: string;
  suggestedLayout: 7 | 10;
}

export async function checkApiHealth(): Promise<{ ok: boolean; hasGeminiKey: boolean }> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return { ok: false, hasGeminiKey: false };
    return (await res.json()) as { ok: boolean; hasGeminiKey: boolean };
  } catch {
    return { ok: false, hasGeminiKey: false };
  }
}

export async function generateSlidesBatch(params: {
  pages: Array<{ pageNumber: number; text: string }>;
  sectionHint: string;
  previousLayouts: SlideLayoutId[];
  model?: string;
  signal?: AbortSignal;
}): Promise<SlideData[]> {
  const res = await fetch('/api/gemini/generate-slides', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    signal: params.signal,
    body: JSON.stringify({
      pages: params.pages,
      sectionHint: params.sectionHint,
      previousLayouts: params.previousLayouts,
      model: params.model,
    }),
  });

  const data = (await res.json()) as { slides?: unknown[]; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'មិនអាចបង្កើតស្លាយពី Gemini AI បានទេ។');
  }
  const lastLayout = params.previousLayouts[params.previousLayouts.length - 1];
  return sanitizeGeneratedSlides(data.slides ?? [], lastLayout);
}

export async function detectInfographicsOnPage(params: {
  imageBase64: string;
  mimeType?: string;
  pageNumber: number;
  model?: string;
  signal?: AbortSignal;
}): Promise<{ hasInfographic: boolean; regions: DetectedInfographicRegion[] }> {
  const res = await fetch('/api/gemini/detect-infographics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    signal: params.signal,
    body: JSON.stringify({
      imageBase64: params.imageBase64,
      mimeType: params.mimeType ?? 'image/jpeg',
      pageNumber: params.pageNumber,
      model: params.model,
    }),
  });

  const data = (await res.json()) as {
    hasInfographic?: boolean;
    regions?: Array<Record<string, unknown>>;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'មិនអាចវិភាគ Infographic លើទំព័រ PDF បានទេ។');
  }

  const regions: DetectedInfographicRegion[] = Array.isArray(data.regions)
    ? data.regions.map((r) => {
        const [ymin, xmin, ymax, xmax] = clampCropBox([
          Number(r.ymin ?? 80),
          Number(r.xmin ?? 60),
          Number(r.ymax ?? 880),
          Number(r.xmax ?? 940),
        ]);
        return {
          ymin,
          xmin,
          ymax,
          xmax,
          captionKm:
            typeof r.captionKm === 'string' && r.captionKm.trim()
              ? r.captionKm.trim()
              : `រូបភាព Infographic ពីសៀវភៅគោល ទំព័រ ${params.pageNumber}`,
          suggestedLayout: Number(r.suggestedLayout) === 10 ? 10 : 7,
        };
      })
    : [];

  return {
    hasInfographic: Boolean(data.hasInfographic && regions.length > 0),
    regions,
  };
}

export async function requestAiSlideEdit(params: {
  slide: SlideData;
  action: 'polish' | 'simplify' | 'split' | 'notes' | 'custom';
  instruction?: string;
  model?: string;
  signal?: AbortSignal;
}): Promise<SlideData[]> {
  const res = await fetch('/api/gemini/edit-slide', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    signal: params.signal,
    body: JSON.stringify({
      slide: params.slide,
      action: params.action,
      instruction: params.instruction,
      model: params.model,
    }),
  });

  const data = (await res.json()) as { slides?: unknown[]; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'មិនអាចកែសម្រួលស្លាយដោយ AI បានទេ។');
  }
  return sanitizeGeneratedSlides(data.slides ?? [], params.slide.layout);
}
