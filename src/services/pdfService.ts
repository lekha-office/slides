/**
 * Browser-side PDF.js Engine (pdfjs-dist) with bundled offline worker.
 * Handles Page 1 ultra-high-res cover extraction, per-page text extraction,
 * high-res canvas rendering, and normalized bounding-box infographic cropping.
 */

import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { AssetRecord } from '../types/slide';
import { clampCropBox } from '../utils/khmer';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

let activePdfDoc: PDFDocumentProxy | null = null;
let activePdfFileName = '';

export function getLoadedPdfDocument(): { doc: PDFDocumentProxy | null; fileName: string } {
  return { doc: activePdfDoc, fileName: activePdfFileName };
}

export async function loadPdfFromFile(file: File): Promise<PDFDocumentProxy> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const doc = await loadingTask.promise;
  activePdfDoc = doc;
  activePdfFileName = file.name;
  return doc;
}

export async function loadPdfFromUrl(url: string, labelName: string): Promise<PDFDocumentProxy> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`មិនអាចទាញយកឯកសារ PDF បានទេ (HTTP ${res.status})`);
  }
  const buffer = await res.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const doc = await loadingTask.promise;
  activePdfDoc = doc;
  activePdfFileName = labelName;
  return doc;
}

/**
 * Renders a PDF page onto an offscreen canvas at the requested scale.
 */
async function renderPageToCanvas(
  doc: PDFDocumentProxy,
  pageNumber: number,
  scale: number
): Promise<HTMLCanvasElement> {
  const safePage = Math.max(1, Math.min(doc.numPages, pageNumber));
  const page = await doc.getPage(safePage);
  const baseViewport = page.getViewport({ scale: 1 });
  // Prevent runaway memory on unusually massive PDFs while preserving crisp 3.0x on standard A4
  const maxDim = 2600;
  const effectiveScale = Math.min(
    scale,
    maxDim / Math.max(baseViewport.width, baseViewport.height)
  );
  const viewport = page.getViewport({ scale: Math.max(1, effectiveScale) });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  }).promise;

  return canvas;
}

/**
 * Automatically extracts Page 1 (Official Book Cover) at ultra-high resolution (scale: 3.0).
 */
export async function extractCoverPage1(
  doc: PDFDocumentProxy
): Promise<AssetRecord> {
  const canvas = await renderPageToCanvas(doc, 1, 3.0);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.93);
  return {
    id: 'asset-book-cover-p1',
    name: 'ក្របមុខសៀវភៅគោល (ទំព័រ ១)',
    mimeType: 'image/jpeg',
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    sourcePage: 1,
    createdAt: Date.now(),
  };
}

/**
 * Renders any PDF page to a data URL for preview or Gemini Vision analysis.
 */
export async function renderPageImage(
  doc: PDFDocumentProxy,
  pageNumber: number,
  scale = 1.6,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.86
): Promise<{ dataUrl: string; width: number; height: number }> {
  const canvas = await renderPageToCanvas(doc, pageNumber, scale);
  const dataUrl =
    mimeType === 'image/png'
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', quality);
  return { dataUrl, width: canvas.width, height: canvas.height };
}

/**
 * Precisely crops a normalized [ymin, xmin, ymax, xmax] (0-1000) region from a PDF page
 * rendered at high resolution (scale: 2.5) into a crisp PNG/JPEG AssetRecord.
 */
export async function cropPdfPageRegion(
  doc: PDFDocumentProxy,
  pageNumber: number,
  rawBox: [number, number, number, number],
  caption: string,
  scale = 2.5
): Promise<AssetRecord> {
  const [ymin, xmin, ymax, xmax] = clampCropBox(rawBox);
  const fullCanvas = await renderPageToCanvas(doc, pageNumber, scale);

  const sx = Math.round((xmin / 1000) * fullCanvas.width);
  const sy = Math.round((ymin / 1000) * fullCanvas.height);
  const sw = Math.max(20, Math.round(((xmax - xmin) / 1000) * fullCanvas.width));
  const sh = Math.max(20, Math.round(((ymax - ymin) / 1000) * fullCanvas.height));

  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = sw;
  cropCanvas.height = sh;
  const ctx = cropCanvas.getContext('2d');
  if (!ctx) throw new Error('Crop canvas context unavailable');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

  const dataUrl = cropCanvas.toDataURL('image/png');
  return {
    id: `asset-p${pageNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: caption || `Infographic ទំព័រ ${pageNumber}`,
    mimeType: 'image/png',
    dataUrl,
    width: sw,
    height: sh,
    sourcePage: pageNumber,
    createdAt: Date.now(),
  };
}

/**
 * Extracts clean text from a specific PDF page.
 */
export async function extractPageText(
  doc: PDFDocumentProxy,
  pageNumber: number
): Promise<string> {
  const safePage = Math.max(1, Math.min(doc.numPages, pageNumber));
  const page = await doc.getPage(safePage);
  const textContent = await page.getTextContent();
  const lines: string[] = [];
  let lastY: number | null = null;
  let currentLine = '';

  for (const item of textContent.items) {
    if (!('str' in item)) continue;
    const str = item.str;
    const transform = item.transform;
    const y = Array.isArray(transform) ? Math.round(transform[5]) : null;
    if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
      if (currentLine.trim()) lines.push(currentLine.trim());
      currentLine = str;
    } else {
      currentLine += str;
    }
    lastY = y;
  }
  if (currentLine.trim()) lines.push(currentLine.trim());
  return lines.join('\n');
}
