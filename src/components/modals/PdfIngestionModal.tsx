import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileUp,
  Pause,
  Play,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { AssetRecord, PdfMetadata, SlideData, SlideLayoutId } from '../../types/slide';
import { BUNDLED_PDF_URL } from '../../data/starterDeck';
import {
  cropPdfPageRegion,
  extractCoverPage1,
  extractPageText,
  getLoadedPdfDocument,
  loadPdfFromFile,
  loadPdfFromUrl,
  renderPageImage,
} from '../../services/pdfService';
import { detectInfographicsOnPage, generateSlidesBatch } from '../../services/geminiClient';
import { buildPdfBatches, toKhmerDigits } from '../../utils/khmer';

interface PdfIngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingSlides: SlideData[];
  onCoverExtracted: (asset: AssetRecord, pdfMeta: PdfMetadata) => void;
  onSlidesGenerated: (
    newSlides: SlideData[],
    newAssets: AssetRecord[],
    replaceNonCover: boolean
  ) => void;
}

export const PdfIngestionModal: React.FC<PdfIngestionModalProps> = ({
  isOpen,
  onClose,
  existingSlides,
  onCoverExtracted,
  onSlidesGenerated,
}) => {
  const existing = getLoadedPdfDocument();
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(existing.doc);
  const [fileName, setFileName] = useState<string>(existing.fileName);
  const [totalPages, setTotalPages] = useState<number>(existing.doc?.numPages ?? 0);

  const [startPage, setStartPage] = useState(2);
  const [endPage, setEndPage] = useState(existing.doc?.numPages ?? 103);
  const [batchSize, setBatchSize] = useState(5);
  const [autoInfographics, setAutoInfographics] = useState(true);
  const [replaceNonCover, setReplaceNonCover] = useState(false);
  const [model, setModel] = useState<'gemini-4-hydrogen' | 'gemini-2.5-flash'>('gemini-4-hydrogen');

  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progressPage, setProgressPage] = useState(0);
  const [generatedCount, setGeneratedCount] = useState(0);
  const [infographicsCount, setInfographicsCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string>('');

  const pausedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  if (!isOpen) return null;

  const finalizeLoadedPdf = async (doc: PDFDocumentProxy, name: string, loadedFromBundle: boolean) => {
    setPdfDoc(doc);
    setFileName(name);
    setTotalPages(doc.numPages);
    setStartPage(2);
    setEndPage(doc.numPages);
    setStatusMessage('កំពុងទាញយកក្របមុខសៀវភៅ (ទំព័រ ១) កម្រិតច្បាស់ខ្ពស់ (3.0x)...');

    const coverAsset = await extractCoverPage1(doc);
    setCoverPreviewUrl(coverAsset.dataUrl);
    onCoverExtracted(coverAsset, {
      fileName: name,
      totalPages: doc.numPages,
      loadedFromBundle,
      coverAssetId: coverAsset.id,
      lastImportedAt: Date.now(),
    });
    setStatusMessage(
      `បានទាញយកក្របសៀវភៅទំព័រ ១ ដាក់លើស្លាយទី ១ រួចរាល់! សៀវភៅសរុបមាន ${toKhmerDigits(doc.numPages)} ទំព័រ។`
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    setIsLoadingPdf(true);
    try {
      const doc = await loadPdfFromFile(file);
      await finalizeLoadedPdf(doc, file.name, false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'មិនអាចអានឯកសារ PDF បានទេ។');
    } finally {
      setIsLoadingPdf(false);
    }
  };

  const handleLoadBundledBook = async () => {
    setErrorMessage('');
    setIsLoadingPdf(true);
    try {
      const doc = await loadPdfFromUrl(
        BUNDLED_PDF_URL,
        'មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI) ២០២៦.pdf'
      );
      await finalizeLoadedPdf(
        doc,
        'មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI) ២០២៦.pdf',
        true
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'មិនអាចផ្ទុកសៀវភៅគោលបានទេ។');
    } finally {
      setIsLoadingPdf(false);
    }
  };

  const waitWhilePaused = async (signal: AbortSignal) => {
    let guard = 0;
    const MAX_WAIT_STEPS = 7200; // 30 minutes max
    while (pausedRef.current && !signal.aborted && guard < MAX_WAIT_STEPS) {
      await new Promise((r) => setTimeout(r, 250));
      guard += 1;
    }
  };

  const handleStartPipeline = async () => {
    if (!pdfDoc) {
      setErrorMessage('សូមបញ្ចូលឯកសារ PDF ឬផ្ទុកសៀវភៅគោលជាមុនសិន។');
      return;
    }

    const clampedStart = Math.max(2, Math.min(totalPages, startPage));
    const clampedEnd = Math.max(clampedStart, Math.min(totalPages, endPage));
    const batches = buildPdfBatches(clampedStart, clampedEnd, batchSize);

    setErrorMessage('');
    setIsRunning(true);
    setIsPaused(false);
    pausedRef.current = false;
    setProgressPage(clampedStart);
    setGeneratedCount(0);
    setInfographicsCount(0);

    const controller = new AbortController();
    abortRef.current = controller;

    let runningSlidesCount = 0;
    let runningInfoCount = 0;
    let firstBatch = true;
    const recentLayouts: SlideLayoutId[] = existingSlides.slice(-3).map((s) => s.layout);

    try {
      for (const batch of batches) {
        if (controller.signal.aborted) break;
        await waitWhilePaused(controller.signal);
        if (controller.signal.aborted) break;

        setProgressPage(batch.startPage);
        setStatusMessage(
          `កំពុងវិភាគទំព័រ ${toKhmerDigits(batch.startPage)}–${toKhmerDigits(batch.endPage)} / ${toKhmerDigits(clampedEnd)} — បានបង្កើត ${toKhmerDigits(runningSlidesCount)} ស្លាយ`
        );

        // 1. Extract text for each page in the batch
        const pagesPayload: Array<{ pageNumber: number; text: string }> = [];
        for (let p = batch.startPage; p <= batch.endPage; p += 1) {
          const text = await extractPageText(pdfDoc, p);
          pagesPayload.push({ pageNumber: p, text });
        }

        // 2. Generate structured Khmer slides via server-side Gemini API
        const batchSlides = await generateSlidesBatch({
          pages: pagesPayload,
          sectionHint: batch.sectionHint,
          previousLayouts: recentLayouts,
          model,
          signal: controller.signal,
        });

        const batchAssets: AssetRecord[] = [];
        const finalBatchSlides: SlideData[] = [...batchSlides];

        // 3. Optional Gemini Vision Automatic Book Infographic Detection & Cropping
        if (autoInfographics) {
          for (let p = batch.startPage; p <= batch.endPage; p += 1) {
            if (controller.signal.aborted) break;
            await waitWhilePaused(controller.signal);
            setProgressPage(p);
            setStatusMessage(
              `កំពុងស្វែងរក Infographic ទំព័រ ${toKhmerDigits(p)} / ${toKhmerDigits(clampedEnd)} — បានបង្កើត ${toKhmerDigits(runningSlidesCount)} ស្លាយ`
            );
            try {
              const preview = await renderPageImage(pdfDoc, p, 1.35, 'image/jpeg', 0.82);
              const detection = await detectInfographicsOnPage({
                imageBase64: preview.dataUrl,
                mimeType: 'image/jpeg',
                pageNumber: p,
                model,
                signal: controller.signal,
              });

              if (detection.hasInfographic && detection.regions.length > 0) {
                for (const region of detection.regions.slice(0, 1)) {
                  const cropped = await cropPdfPageRegion(
                    pdfDoc,
                    p,
                    [region.ymin, region.xmin, region.ymax, region.xmax],
                    region.captionKm,
                    2.5
                  );
                  batchAssets.push(cropped);
                  runningInfoCount += 1;
                  setInfographicsCount(runningInfoCount);

                  // Attach to a dedicated Layout 07 Full-Canvas Infographic slide
                  finalBatchSlides.push({
                    id: `slide-info-${p}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    layout: 7,
                    section: batch.sectionHint,
                    breadcrumb: `${batch.sectionHint} • រូបភាព Infographic`,
                    title: region.captionKm,
                    subtitle: `ដកស្រង់ស្វ័យប្រវត្តិពីសៀវភៅគោល ទំព័រ ${toKhmerDigits(p)}`,
                    infographic: {
                      assetId: cropped.id,
                      caption: region.captionKm,
                      sourcePage: p,
                      cropBox: [region.ymin, region.xmin, region.ymax, region.xmax],
                      fit: 'contain',
                      zoom: 1,
                    },
                    speakerNotes: `ពន្យល់លម្អិតលើរូបភាព Infographic «${region.captionKm}» ពីទំព័រ ${toKhmerDigits(p)} នៃសៀវភៅគោល។ គ្រូអាចចុចលើរូបភាពដើម្បីពង្រីកមើលច្បាស់។`,
                    sourcePages: `ទំព័រ ${toKhmerDigits(p)}`,
                  });
                }
              }
            } catch (visionErr) {
              // Keep pipeline resilient if a single page vision call fails
              console.warn(`Vision detection skipped on page ${p}:`, visionErr);
            }
          }
        }

        if (finalBatchSlides.length > 0) {
          onSlidesGenerated(finalBatchSlides, batchAssets, firstBatch && replaceNonCover);
          firstBatch = false;
          runningSlidesCount += finalBatchSlides.length;
          setGeneratedCount(runningSlidesCount);
          for (const sl of finalBatchSlides.slice(-3)) {
            recentLayouts.push(sl.layout);
          }
        }
        setProgressPage(batch.endPage);
      }

      if (!controller.signal.aborted) {
        setStatusMessage(
          `បញ្ចប់ដោយជោគជ័យ! បានបង្កើតស្លាយថ្មីចំនួន ${toKhmerDigits(runningSlidesCount)} ស្លាយ និងទាញយក Infographic ចំនួន ${toKhmerDigits(runningInfoCount)} រូបភាព។`
        );
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setErrorMessage(
          err instanceof Error ? err.message : 'មានបញ្ហាក្នុងដំណើរការបង្កើតស្លាយ។'
        );
      }
    } finally {
      setIsRunning(false);
      setIsPaused(false);
      pausedRef.current = false;
      abortRef.current = null;
    }
  };

  const togglePause = () => {
    const next = !isPaused;
    setIsPaused(next);
    pausedRef.current = next;
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsRunning(false);
    setIsPaused(false);
    pausedRef.current = false;
    setStatusMessage('បានបញ្ឈប់ដំណើរការ។ ស្លាយដែលបានបង្កើតរួចត្រូវបានរក្សាទុកក្នុងកម្មវិធី។');
  };

  const progressPercent =
    totalPages > 0 && endPage >= startPage
      ? Math.min(100, Math.round(((progressPage - startPage + 1) / (endPage - startPage + 1)) * 100))
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E24]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="បញ្ចូលសៀវភៅ PDF និងបង្កើតស្លាយដោយ AI"
    >
      <div className="w-full max-w-3xl bg-[#F9F7F2] border-2 border-[#B6975B] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-[#161B45] text-[#F4F1EA] px-6 py-4 flex items-center justify-between border-b-2 border-[#B6975B]">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#B6975B]" />
            <h2 className="kh-heading font-bold text-lg text-white">
              បញ្ចូលសៀវភៅ PDF (១០៣ ទំព័រ) និងបង្កើតស្លាយពេញលេញ
            </h2>
          </div>
          <button
            type="button"
            aria-label="បិទផ្ទាំងបញ្ចូល PDF"
            onClick={onClose}
            className="p-1.5 text-[#ECE4D2] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto studio-scroll">
          {/* Step 1: Load PDF (Upload or Bundled Official Textbook) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col items-center justify-center gap-2 p-5 bg-white border-2 border-dashed border-[#B6975B] hover:bg-[#FAF6EC] transition-colors cursor-pointer text-center">
              <FileUp className="w-7 h-7 text-[#161B45]" />
              <span className="kh-heading font-bold text-sm text-[#161B45]">
                ជ្រើសរើសឯកសារ PDF ពីកុំព្យូទ័រ
              </span>
              <span className="kh-body text-xs text-[#333754]">
                ទាញយកក្របទំព័រ ១ ដោយស្វ័យប្រវត្តិ (3.0x)
              </span>
              <input
                type="file"
                accept="application/pdf"
                onChange={handleFileUpload}
                disabled={isLoadingPdf || isRunning}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={handleLoadBundledBook}
              disabled={isLoadingPdf || isRunning}
              className="flex flex-col items-center justify-center gap-2 p-5 bg-[#161B45] text-[#F4F1EA] border-2 border-[#B6975B] hover:bg-[#1f265d] transition-colors cursor-pointer text-center disabled:opacity-60"
            >
              <BookOpen className="w-7 h-7 text-[#B6975B]" />
              <span className="kh-heading font-bold text-sm text-[#F4E6C3]">
                ផ្ទុកសៀវភៅគោល ១០៣ ទំព័រដែលភ្ជាប់មកស្រាប់
              </span>
              <span className="kh-body text-xs text-[#ECE4D2]">
                សៀវភៅផ្លូវការ ស.ជ.រ.ម. ឆ្នាំ២០២៦ (ទាញយកក្របភ្លាមៗ)
              </span>
            </button>
          </div>

          {/* Loaded Book Summary + Cover Preview */}
          {pdfDoc && (
            <div className="flex items-center gap-4 p-4 bg-[#ECE4D2]/70 border border-[#B6975B]">
              {coverPreviewUrl && (
                <img
                  src={coverPreviewUrl}
                  alt="ក្របសៀវភៅទំព័រ ១"
                  className="w-16 h-22 object-cover border border-[#B6975B] shadow-sm shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-[#161B45] kh-heading font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="truncate">{fileName}</span>
                </div>
                <p className="kh-body text-xs text-[#333754] mt-1">
                  ចំនួនទំព័រសរុប៖ <strong className="kh-tabular">{toKhmerDigits(totalPages)} ទំព័រ</strong> • ក្របមុខទំព័រ ១ ត្រូវបានបញ្ចូលលើស្លាយទី ១ រួចរាល់។
                </p>
              </div>
            </div>
          )}

          {/* Step 2: Pipeline Configuration */}
          <div className="bg-white border border-[#D8CEBC] p-5 space-y-4">
            <h3 className="kh-heading font-bold text-sm text-[#161B45]">
              ការកំណត់បង្កើតស្លាយដោយ Gemini AI (មិនកាត់បន្ថយខ្លឹមសារ)
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block kh-body text-xs text-[#333754] mb-1">ពីទំព័រទី</label>
                <input
                  type="number"
                  min={2}
                  max={Math.max(2, totalPages)}
                  value={startPage}
                  onChange={(e) => setStartPage(Number(e.target.value) || 2)}
                  disabled={isRunning}
                  className="w-full px-3 py-2 border border-[#D8CEBC] bg-[#F9F7F2] text-sm font-semibold text-[#161B45]"
                />
              </div>
              <div>
                <label className="block kh-body text-xs text-[#333754] mb-1">ដល់ទំព័រទី</label>
                <input
                  type="number"
                  min={startPage}
                  max={Math.max(2, totalPages || 103)}
                  value={endPage}
                  onChange={(e) => setEndPage(Number(e.target.value) || totalPages)}
                  disabled={isRunning}
                  className="w-full px-3 py-2 border border-[#D8CEBC] bg-[#F9F7F2] text-sm font-semibold text-[#161B45]"
                />
              </div>
              <div>
                <label className="block kh-body text-xs text-[#333754] mb-1">ទំព័រ/ជុំ (Batch)</label>
                <select
                  value={batchSize}
                  onChange={(e) => setBatchSize(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full px-3 py-2 border border-[#D8CEBC] bg-[#F9F7F2] text-sm font-semibold text-[#161B45]"
                >
                  <option value={4}>៤ ទំព័រ / ជុំ</option>
                  <option value={5}>៥ ទំព័រ / ជុំ</option>
                  <option value={6}>៦ ទំព័រ / ជុំ</option>
                </select>
              </div>
              <div>
                <label className="block kh-body text-xs text-[#333754] mb-1">ម៉ូដែល AI</label>
                <select
                  value={model}
                  onChange={(e) =>
                    setModel(e.target.value as 'gemini-4-hydrogen' | 'gemini-2.5-flash')
                  }
                  disabled={isRunning}
                  className="w-full px-3 py-2 border border-[#D8CEBC] bg-[#F9F7F2] text-sm font-semibold text-[#161B45]"
                >
                  <option value="gemini-4-hydrogen">Gemini 4 Flash</option>
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-sm kh-body text-[#161B45] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoInfographics}
                  onChange={(e) => setAutoInfographics(e.target.checked)}
                  disabled={isRunning}
                  className="accent-[#161B45] w-4 h-4"
                />
                ស្វែងរក និងកាត់ Infographic ពីសៀវភៅស្វ័យប្រវត្តិ (Gemini Vision)
              </label>

              <label className="flex items-center gap-2 text-sm kh-body text-[#161B45] cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceNonCover}
                  onChange={(e) => setReplaceNonCover(e.target.checked)}
                  disabled={isRunning}
                  className="accent-[#161B45] w-4 h-4"
                />
                ជំនួសស្លាយគំរូដើម (រក្សាទុកស្លាយទី ១ ក្របសៀវភៅ)
              </label>
            </div>
          </div>

          {/* Progress & Status */}
          {(isRunning || statusMessage) && (
            <div className="bg-[#161B45] text-[#F4F1EA] p-4 border border-[#B6975B] space-y-2.5">
              <div className="flex items-center justify-between text-xs kh-heading">
                <span>{statusMessage}</span>
                {isRunning && <span className="kh-tabular text-[#B6975B]">{toKhmerDigits(progressPercent)}%</span>}
              </div>
              {isRunning && (
                <div className="w-full h-2.5 bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-[#B6975B] transition-all duration-300"
                    style={{ width: `${Math.max(4, progressPercent)}%` }}
                  />
                </div>
              )}
              {(generatedCount > 0 || infographicsCount > 0) && (
                <div className="text-xs kh-body text-[#ECE4D2]">
                  ស្លាយបានបង្កើត៖ {toKhmerDigits(generatedCount)} • Infographic បានកាត់៖ {toKhmerDigits(infographicsCount)}
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-300 text-red-800 text-sm kh-body">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 bg-[#ECE4D2] border-t border-[#B6975B]/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm kh-heading font-bold text-[#161B45] hover:bg-white/60 cursor-pointer"
          >
            បិទ
          </button>

          <div className="flex items-center gap-3">
            {isRunning ? (
              <>
                <button
                  type="button"
                  onClick={togglePause}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-[#161B45] text-[#161B45] text-sm kh-heading font-bold cursor-pointer"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {isPaused ? 'បន្តដំណើរការ' : 'ផ្អាកបណ្តោះអាសន្ន'}
                </button>
                <button
                  type="button"
                  onClick={handleStop}
                  className="flex items-center gap-2 px-4 py-2 bg-red-700 text-white text-sm kh-heading font-bold cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  បញ្ឈប់
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleStartPipeline}
                disabled={!pdfDoc || isLoadingPdf}
                className="flex items-center gap-2 px-6 py-2.5 bg-[#161B45] text-[#F4E6C3] border border-[#B6975B] text-sm kh-heading font-bold hover:bg-[#232b68] disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#B6975B]" />
                ចាប់ផ្តើមបង្កើតស្លាយពីទំព័រ {toKhmerDigits(startPage)}–{toKhmerDigits(endPage)}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
