import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileDown,
  FileJson,
  FileUp,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import type {
  AssetRecord,
  DeckState,
  PptxExportMode,
  PptxFontPreset,
  ProjectBackupBundle,
  SlideData,
} from '../../types/slide';
import { exportDeckToPptx } from '../../services/pptxExport';
import { exportProjectBundle, importProjectBundle } from '../../services/db';
import { toKhmerDigits } from '../../utils/khmer';

interface PptxExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  deck: DeckState;
  assets: Record<string, AssetRecord>;
  renderSlideOffscreen: (slide: SlideData, index: number) => Promise<HTMLElement | null>;
  onImportComplete: (deck: DeckState, assets: Record<string, AssetRecord>) => void;
}

export const PptxExportModal: React.FC<PptxExportModalProps> = ({
  isOpen,
  onClose,
  deck,
  assets,
  renderSlideOffscreen,
  onImportComplete,
}) => {
  const [mode, setMode] = useState<PptxExportMode>('native');
  const [fontPreset, setFontPreset] = useState<PptxFontPreset>('khmer-os');
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, label: '' });
  const [doneMsg, setDoneMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleExportPptx = async () => {
    setIsExporting(true);
    setDoneMsg('');
    setErrorMsg('');
    try {
      await exportDeckToPptx({
        slides: deck.slides,
        assets,
        mode,
        fontPreset,
        fileName: 'មូលដ្ឋានគ្រឹះAI_ស្លាយបង្រៀន_២០២៦.pptx',
        renderSlideOffscreen: mode === 'visual' ? renderSlideOffscreen : undefined,
        onProgress: (current, total, label) => {
          setProgress({ current, total, label });
        },
      });
      setDoneMsg(
        `បានរក្សាទុកឯកសារ «មូលដ្ឋានគ្រឹះAI_ស្លាយបង្រៀន_២០២៦.pptx» (${toKhmerDigits(deck.slides.length)} ស្លាយ) ដោយជោគជ័យ!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'មិនអាចបង្កើតឯកសារ PowerPoint (.pptx) បានទេ។'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJsonBackup = async () => {
    setErrorMsg('');
    try {
      const bundle = await exportProjectBundle(deck);
      const blob = new Blob([JSON.stringify(bundle)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `គម្រោងស្លាយAI_បម្រុងទុក_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDoneMsg('បានរក្សាទុកឯកសារគម្រោងបម្រុងទុក (.json) ដោយជោគជ័យ!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចនាំចេញឯកសារបម្រុងទុកបានទេ។');
    }
  };

  const handleImportJsonBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ProjectBackupBundle;
      if (!parsed || !parsed.deck || !Array.isArray(parsed.deck.slides)) {
        throw new Error('ទម្រង់ឯកសារគម្រោង .json មិនត្រឹមត្រូវទេ។');
      }
      const restored = await importProjectBundle(parsed);
      onImportComplete(restored.deck, restored.assets);
      setDoneMsg(`បាននាំចូលគម្រោង (${toKhmerDigits(restored.deck.slides.length)} ស្លាយ) ដោយជោគជ័យ!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចនាំចូលឯកសារ .json បានទេ។');
    }
  };

  const handlePrintPdf = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 250);
  };

  const pct =
    progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E24]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="រក្សាទុកជា PowerPoint (.pptx) និងបម្រុងទុកគម្រោង"
    >
      <div className="w-full max-w-2xl bg-[#F9F7F2] border-2 border-[#B6975B] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#161B45] text-white px-6 py-4 flex items-center justify-between border-b-2 border-[#B6975B]">
          <div className="flex items-center gap-3">
            <FileDown className="w-5 h-5 text-[#B6975B]" />
            <h2 className="kh-heading font-bold text-lg">
              រក្សាទុកជា PowerPoint (.pptx) & បម្រុងទុកគម្រោង
            </h2>
          </div>
          <button
            type="button"
            aria-label="បិទផ្ទាំងរក្សាទុក PowerPoint"
            onClick={onClose}
            className="p-1.5 text-[#ECE4D2] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Two PowerPoint Export Modes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => setMode('native')}
              className={`text-left p-4 border-2 transition-colors cursor-pointer ${
                mode === 'native'
                  ? 'bg-[#ECE4D2] border-[#161B45]'
                  : 'bg-white border-[#D8CEBC] hover:border-[#B6975B]'
              }`}
            >
              <div className="kh-heading font-bold text-sm text-[#161B45]">
                ទម្រង់កែសម្រួលបានក្នុង PowerPoint
              </div>
              <p className="kh-body text-xs text-[#333754] mt-1.5 leading-relaxed">
                អក្សរ តារាង រូបភាព Infographic និងកំណត់ចំណាំគ្រូ (Speaker Notes) អាចកែសម្រួលផ្ទាល់ក្នុង Microsoft PowerPoint (16:9)។
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('visual')}
              className={`text-left p-4 border-2 transition-colors cursor-pointer ${
                mode === 'visual'
                  ? 'bg-[#ECE4D2] border-[#161B45]'
                  : 'bg-white border-[#D8CEBC] hover:border-[#B6975B]'
              }`}
            >
              <div className="kh-heading font-bold text-sm text-[#161B45]">
                ទម្រង់រក្សារចនាប័ទ្មដើម ១០០% (Visual)
              </div>
              <p className="kh-body text-xs text-[#333754] mt-1.5 leading-relaxed">
                បង្ហាញពុម្ពអក្សរខ្មែរ បន្ទះ 3D និងគែមមាសដូចដើម ១០០% លើកុំព្យូទ័រគ្រប់ប្រភេទ (ភ្ជាប់ Speaker Notes)។
              </p>
            </button>
          </div>

          {/* Font Compatibility Selector (for Native mode) */}
          {mode === 'native' && (
            <div className="bg-white border border-[#D8CEBC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="kh-heading font-bold text-xs text-[#161B45]">
                  ពុម្ពអក្សរខ្មែរសម្រាប់ Microsoft PowerPoint
                </div>
                <div className="kh-body text-xs text-[#333754]">
                  ជ្រើសរើសពុម្ពអក្សរស្តង់ដារកម្ពុជា កុំឱ្យជើងអក្សរខ្មែរដាច់
                </div>
              </div>
              <select
                value={fontPreset}
                onChange={(e) => setFontPreset(e.target.value as PptxFontPreset)}
                className="px-3 py-2 border border-[#B6975B] bg-[#F9F7F2] text-sm font-semibold text-[#161B45]"
              >
                <option value="khmer-os">Khmer OS Battambang / Siemreap (ណែនាំ)</option>
                <option value="kantumruy">Kantumruy Pro / Hanuman</option>
              </select>
            </div>
          )}

          {/* Export Primary Action */}
          <button
            type="button"
            onClick={handleExportPptx}
            disabled={isExporting}
            className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 bg-[#161B45] text-[#F4E6C3] border-2 border-[#B6975B] kh-heading font-bold text-base hover:bg-[#232b68] disabled:opacity-60 cursor-pointer"
          >
            {isExporting ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#B6975B]" />
            ) : (
              <Download className="w-5 h-5 text-[#B6975B]" />
            )}
            ទាញយកឯកសារ PowerPoint (.pptx) — {toKhmerDigits(deck.slides.length)} ស្លាយ
          </button>

          {/* Progress Bar */}
          {isExporting && (
            <div className="bg-[#161B45] text-[#F4F1EA] p-4 border border-[#B6975B] space-y-2">
              <div className="flex items-center justify-between text-xs kh-heading">
                <span>{progress.label}</span>
                <span className="text-[#B6975B] kh-tabular">{toKhmerDigits(pct)}%</span>
              </div>
              <div className="w-full h-2 bg-white/15 overflow-hidden">
                <div className="h-full bg-[#B6975B] transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}

          {doneMsg && (
            <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm kh-body">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{doneMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-300 text-red-800 text-sm kh-body">
              {errorMsg}
            </div>
          )}

          {/* Additional Backup & Print Options */}
          <div className="pt-4 border-t border-[#D8CEBC]">
            <div className="kh-heading font-bold text-xs text-[#8A6D3B] mb-3">
              ជម្រើសបម្រុងទុកគម្រោង និងបោះពុម្ព PDF (១៦:៩)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-[#D8CEBC] hover:border-[#B6975B] text-xs kh-heading font-bold text-[#161B45] cursor-pointer"
              >
                <FileJson className="w-4 h-4 text-[#8A6D3B]" />
                រក្សាទុកគម្រោង (.json)
              </button>

              <label className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-[#D8CEBC] hover:border-[#B6975B] text-xs kh-heading font-bold text-[#161B45] cursor-pointer">
                <FileUp className="w-4 h-4 text-[#8A6D3B]" />
                នាំចូលគម្រោង (.json)
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportJsonBackup}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-[#D8CEBC] hover:border-[#B6975B] text-xs kh-heading font-bold text-[#161B45] cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#8A6D3B]" />
                បោះពុម្ព / Export PDF ១៦:៩
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
