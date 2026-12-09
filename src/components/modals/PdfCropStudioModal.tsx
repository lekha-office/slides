import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Crop,
  FileUp,
  Loader2,
  X,
} from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { AssetRecord } from '../../types/slide';
import { BUNDLED_PDF_URL } from '../../data/starterDeck';
import {
  cropPdfPageRegion,
  getLoadedPdfDocument,
  loadPdfFromFile,
  loadPdfFromUrl,
  renderPageImage,
} from '../../services/pdfService';
import { clampCropBox, toKhmerDigits } from '../../utils/khmer';

interface PdfCropStudioModalProps {
  isOpen: boolean;
  target: 'cover' | 'infographic';
  initialPage?: number;
  onClose: () => void;
  onApplyCrop: (asset: AssetRecord, caption: string, sourcePage: number, cropBox: [number, number, number, number]) => void;
}

export const PdfCropStudioModal: React.FC<PdfCropStudioModalProps> = ({
  isOpen,
  target,
  initialPage = 1,
  onClose,
  onApplyCrop,
}) => {
  const loaded = getLoadedPdfDocument();
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(loaded.doc);
  const [pageNumber, setPageNumber] = useState(target === 'cover' ? 1 : Math.max(1, initialPage));
  const [pagePreviewUrl, setPagePreviewUrl] = useState('');
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [caption, setCaption] = useState(
    target === 'cover' ? 'ក្របមុខសៀវភៅគោល (ទំព័រ ១)' : 'រូបភាព Infographic ពីសៀវភៅគោល'
  );
  const [errorMsg, setErrorMsg] = useState('');

  // Normalized 0..1000 crop rectangle [ymin, xmin, ymax, xmax]
  const [cropBox, setCropBox] = useState<[number, number, number, number]>(
    target === 'cover' ? [0, 0, 1000, 1000] : [120, 60, 840, 940]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const current = getLoadedPdfDocument().doc;
    if (current) {
      setPdfDoc(current);
    }
    setPageNumber(target === 'cover' ? 1 : Math.max(1, initialPage));
    setCropBox(target === 'cover' ? [0, 0, 1000, 1000] : [120, 60, 840, 940]);
  }, [isOpen, target, initialPage]);

  useEffect(() => {
    if (!isOpen || !pdfDoc) return;
    let cancelled = false;
    setIsLoadingPage(true);
    setErrorMsg('');

    renderPageImage(pdfDoc, pageNumber, 1.5, 'image/jpeg', 0.88)
      .then((res) => {
        if (!cancelled) {
          setPagePreviewUrl(res.dataUrl);
          if (target !== 'cover') {
            setCaption(`រូបភាព Infographic ពីសៀវភៅគោល ទំព័រ ${toKhmerDigits(pageNumber)}`);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'មិនអាចបង្ហាញទំព័រ PDF បានទេ។');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, pdfDoc, pageNumber, target]);

  if (!isOpen) return null;

  const handleLoadBundled = async () => {
    setIsLoadingPage(true);
    setErrorMsg('');
    try {
      const doc = await loadPdfFromUrl(
        BUNDLED_PDF_URL,
        'មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI) ២០២៦.pdf'
      );
      setPdfDoc(doc);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចផ្ទុកសៀវភៅគោលបានទេ។');
    } finally {
      setIsLoadingPage(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoadingPage(true);
    setErrorMsg('');
    try {
      const doc = await loadPdfFromFile(file);
      setPdfDoc(doc);
      setPageNumber(target === 'cover' ? 1 : 2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចអានឯកសារ PDF បានទេ។');
    } finally {
      setIsLoadingPage(false);
    }
  };

  const getRelativeCoord = (e: React.PointerEvent): { x: number; y: number } | null => {
    const el = stageRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(1000, Math.round(((e.clientX - rect.left) / rect.width) * 1000)));
    const y = Math.max(0, Math.min(1000, Math.round(((e.clientY - rect.top) / rect.height) * 1000)));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const pt = getRelativeCoord(e);
    if (!pt) return;
    dragStartRef.current = pt;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    const pt = getRelativeCoord(e);
    if (!pt) return;
    const start = dragStartRef.current;
    setCropBox(clampCropBox([start.y, start.x, pt.y, pt.x]));
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleConfirmCrop = async () => {
    if (!pdfDoc) return;
    setIsCropping(true);
    setErrorMsg('');
    try {
      const asset = await cropPdfPageRegion(
        pdfDoc,
        pageNumber,
        cropBox,
        caption,
        target === 'cover' ? 3.0 : 2.5
      );
      onApplyCrop(asset, caption, pageNumber, cropBox);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចកាត់រូបភាពបានទេ។');
    } finally {
      setIsCropping(false);
    }
  };

  const [ymin, xmin, ymax, xmax] = cropBox;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E24]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ស្ទូឌីយោកាត់ Infographic ពីសៀវភៅ PDF"
    >
      <div className="w-full max-w-5xl bg-[#F9F7F2] border-2 border-[#B6975B] shadow-2xl flex flex-col max-h-[94vh] overflow-hidden">
        {/* Header */}
        <div className="bg-[#161B45] text-white px-6 py-4 flex items-center justify-between border-b-2 border-[#B6975B]">
          <div className="flex items-center gap-3">
            <Crop className="w-5 h-5 text-[#B6975B]" />
            <h2 className="kh-heading font-bold text-lg">
              {target === 'cover'
                ? 'ប្តូរ ឬកាត់ក្របមុខសៀវភៅ (ស្លាយទី ១)'
                : 'ជ្រើសរើស/កាត់ Infographic ពីសៀវភៅ PDF'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="បិទស្ទូឌីយោកាត់រូបភាព"
            onClick={onClose}
            className="p-1.5 text-[#ECE4D2] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {!pdfDoc ? (
          <div className="p-10 text-center space-y-5">
            <p className="kh-heading font-bold text-base text-[#161B45]">
              សូមផ្ទុកសៀវភៅ PDF ជាមុនសិន ដើម្បីជ្រើសរើសទំព័រ និងកាត់រូបភាព Infographic
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button
                type="button"
                onClick={handleLoadBundled}
                className="flex items-center gap-2 px-6 py-3 bg-[#161B45] text-[#F4E6C3] border border-[#B6975B] kh-heading font-bold text-sm cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#B6975B]" />
                ផ្ទុកសៀវភៅគោល ១០៣ ទំព័រដែលភ្ជាប់មកស្រាប់
              </button>
              <label className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-[#B6975B] text-[#161B45] kh-heading font-bold text-sm cursor-pointer">
                <FileUp className="w-4 h-4" />
                ជ្រើសរើស PDF ពីកុំព្យូទ័រ
                <input type="file" accept="application/pdf" onChange={handleFileChange} className="sr-only" />
              </label>
            </div>
            {errorMsg && <p className="text-sm text-red-700 kh-body">{errorMsg}</p>}
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left 8 Cols: Interactive PDF Page + Draggable Crop Box */}
            <div className="lg:col-span-8 bg-[#1E2238] p-5 flex flex-col items-center justify-center overflow-auto">
              {/* Page Navigation Bar */}
              <div className="mb-3 flex items-center gap-3 bg-[#161B45] border border-[#B6975B]/70 px-4 py-2 text-white">
                <button
                  type="button"
                  aria-label="ទំព័រមុន"
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  disabled={pageNumber <= 1 || isLoadingPage}
                  className="p-1 hover:text-[#B6975B] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-2 text-sm kh-heading">
                  <span>ទំព័រ</span>
                  <input
                    type="number"
                    min={1}
                    max={pdfDoc.numPages}
                    value={pageNumber}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= 1 && val <= pdfDoc.numPages) setPageNumber(val);
                    }}
                    className="w-16 px-2 py-0.5 text-center bg-white text-[#161B45] font-bold rounded"
                  />
                  <span className="text-[#B6975B] kh-tabular">
                    / {toKhmerDigits(pdfDoc.numPages)}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="ទំព័របន្ទាប់"
                  onClick={() => setPageNumber((p) => Math.min(pdfDoc.numPages, p + 1))}
                  disabled={pageNumber >= pdfDoc.numPages || isLoadingPage}
                  className="p-1 hover:text-[#B6975B] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="text-xs text-[#ECE4D2] kh-body mb-2">
                អូសកណ្ដុរលើទំព័រ PDF ដើម្បីគូសប្រអប់កាត់ Infographic ឬចុច «ពេញទំព័រ»
              </div>

              {/* Interactive Canvas Surface */}
              <div className="relative flex-1 flex items-center justify-center max-h-[60vh]">
                {isLoadingPage || !pagePreviewUrl ? (
                  <div className="flex items-center gap-2 text-[#F4E6C3] kh-body text-sm py-20">
                    <Loader2 className="w-5 h-5 animate-spin text-[#B6975B]" />
                    កំពុងបង្ហាញទំព័រទី {toKhmerDigits(pageNumber)}...
                  </div>
                ) : (
                  <div
                    ref={stageRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="relative select-none cursor-crosshair shadow-2xl border border-[#B6975B]/50"
                  >
                    <img
                      src={pagePreviewUrl}
                      alt={`ទំព័រ PDF ${pageNumber}`}
                      draggable={false}
                      className="max-h-[58vh] w-auto block pointer-events-none"
                    />
                    {/* Dimmed backdrop outside crop box + Gold Crop Frame */}
                    <div
                      className="pointer-events-none absolute border-2 border-[#B6975B] bg-[#B6975B]/15 shadow-[0_0_0_9999px_rgba(11,14,36,0.45)]"
                      style={{
                        top: `${ymin / 10}%`,
                        left: `${xmin / 10}%`,
                        height: `${(ymax - ymin) / 10}%`,
                        width: `${(xmax - xmin) / 10}%`,
                      }}
                    >
                      <span className="absolute -top-6 left-0 bg-[#161B45] text-[#F4E6C3] text-[11px] px-2 py-0.5 kh-heading">
                        តំបន់កាត់ Infographic
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 Cols: Crop Controls, Quick Presets & Caption */}
            <div className="lg:col-span-4 p-5 bg-[#F9F7F2] border-l border-[#D8CEBC] flex flex-col justify-between gap-4 overflow-y-auto">
              <div className="space-y-4">
                <div>
                  <label className="block kh-heading font-bold text-xs text-[#161B45] mb-1.5">
                    ចំណងជើង / ការពណ៌នា Infographic (ខ្មែរ)
                  </label>
                  <input
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full px-3 py-2 border border-[#D8CEBC] bg-white text-sm kh-body text-[#161B45]"
                  />
                </div>

                <div>
                  <div className="kh-heading font-bold text-xs text-[#161B45] mb-2">
                    ជម្រើសប្រអប់កាត់រហ័ស
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCropBox([0, 0, 1000, 1000])}
                      className="px-3 py-2 bg-white border border-[#B6975B] text-xs kh-heading font-bold text-[#161B45] hover:bg-[#ECE4D2] cursor-pointer"
                    >
                      ពេញទំព័រ (១០០%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropBox([110, 50, 880, 950])}
                      className="px-3 py-2 bg-white border border-[#B6975B] text-xs kh-heading font-bold text-[#161B45] hover:bg-[#ECE4D2] cursor-pointer"
                    >
                      កណ្តាលទំព័រ
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropBox([100, 40, 540, 960])}
                      className="px-3 py-2 bg-white border border-[#B6975B] text-xs kh-heading font-bold text-[#161B45] hover:bg-[#ECE4D2] cursor-pointer"
                    >
                      ពាក់កណ្តាលលើ
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropBox([460, 40, 920, 960])}
                      className="px-3 py-2 bg-white border border-[#B6975B] text-xs kh-heading font-bold text-[#161B45] hover:bg-[#ECE4D2] cursor-pointer"
                    >
                      ពាក់កណ្តាលក្រោម
                    </button>
                  </div>
                </div>

                <div>
                  <div className="kh-heading font-bold text-xs text-[#161B45] mb-2">
                    ផ្លូវកាត់ទៅជំពូកសៀវភៅ (១០៣ ទំព័រ)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'ក្រប (១)', p: 1 },
                      { label: 'ផ្នែកទី១ (៦)', p: 6 },
                      { label: 'គោលនយោបាយ (១៥)', p: 15 },
                      { label: 'ប្រវត្តិ/ប្រភេទ (២៧)', p: 27 },
                      { label: 'ដំណើរការ AI (៣៦)', p: 36 },
                      { label: 'ឧបករណ៍ ៧៤ (៥២)', p: 52 },
                      { label: 'Agentic (៧៨)', p: 78 },
                    ]
                      .filter((q) => q.p <= pdfDoc.numPages)
                      .map((q) => (
                        <button
                          key={q.p}
                          type="button"
                          onClick={() => setPageNumber(q.p)}
                          className={`px-2.5 py-1 text-xs kh-body border cursor-pointer ${
                            pageNumber === q.p
                              ? 'bg-[#161B45] text-[#F4E6C3] border-[#B6975B]'
                              : 'bg-white text-[#161B45] border-[#D8CEBC] hover:bg-[#ECE4D2]'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs text-red-700 kh-body bg-red-50 p-2.5 border border-red-200">
                    {errorMsg}
                  </p>
                )}
              </div>

              <div className="space-y-2 pt-4 border-t border-[#D8CEBC]">
                <button
                  type="button"
                  onClick={handleConfirmCrop}
                  disabled={isCropping || isLoadingPage}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#161B45] text-[#F4E6C3] border border-[#B6975B] kh-heading font-bold text-sm hover:bg-[#232b68] disabled:opacity-50 cursor-pointer"
                >
                  {isCropping ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#B6975B]" />
                  ) : (
                    <Crop className="w-4 h-4 text-[#B6975B]" />
                  )}
                  {target === 'cover'
                    ? 'កាត់ និងដាក់ជាក្របស្លាយទី ១'
                    : 'កាត់ និងដាក់ចូលស្លាយបច្ចុប្បន្ន'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 text-xs kh-heading font-bold text-[#333754] hover:text-[#161B45] cursor-pointer"
                >
                  បោះបង់
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
