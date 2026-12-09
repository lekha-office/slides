import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { BUNDLED_PDF_URL, STARTER_DECK } from './data/starterDeck';
import type { AssetRecord, DeckState, PdfMetadata, SlideData, SlideLayoutId } from './types/slide';
import { createBlankSlide, createInitialHistory, deckHistoryReducer } from './utils/deckReducer';
import {
  loadAllAssetsFromDb,
  loadDeckFromDb,
  saveAssetToDb,
  saveDeckToDb,
} from './services/db';
import { extractCoverPage1, loadPdfFromUrl } from './services/pdfService';
import { requestAiSlideEdit } from './services/geminiClient';
import { StudioHeader } from './components/studio/StudioHeader';
import { ThumbnailRail } from './components/studio/ThumbnailRail';
import { SlideEditorToolbar } from './components/studio/SlideEditorToolbar';
import { NotesAndPropertiesDrawer } from './components/studio/NotesAndPropertiesDrawer';
import { OfflineIndicator } from './components/studio/PWAInstallButton';
import { SlideStage } from './components/slides/SlideStage';
import { SlideRenderer } from './components/slides/SlideRenderer';
import { PdfIngestionModal } from './components/modals/PdfIngestionModal';
import { PdfCropStudioModal } from './components/modals/PdfCropStudioModal';
import { PptxExportModal } from './components/modals/PptxExportModal';
import { InfographicLightbox } from './components/modals/InfographicLightbox';
import { PresenterMode } from './components/modals/PresenterMode';
import { X } from 'lucide-react';

export default function App() {
  const [history, dispatch] = useReducer(deckHistoryReducer, STARTER_DECK, createInitialHistory);
  const deck = history.present;

  const [assets, setAssets] = useState<Record<string, AssetRecord>>({});
  const [hydrated, setHydrated] = useState(false);

  // Modals & Overlays
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showPresenter, setShowPresenter] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [cropStudioState, setCropStudioState] = useState<{
    open: boolean;
    target: 'cover' | 'infographic';
  }>({ open: false, target: 'infographic' });
  const [lightboxState, setLightboxState] = useState<{
    dataUrl: string | null;
    caption: string;
    sourcePage?: number;
  }>({ dataUrl: null, caption: '' });

  // AI edit state & Toast
  const [isAiBusy, setIsAiBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  // Offscreen render target for High-Res Visual .pptx mode
  const [offscreenRenderJob, setOffscreenRenderJob] = useState<{
    slide: SlideData;
    index: number;
  } | null>(null);
  const offscreenNodeRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // 1. Hydrate Deck & Assets from IndexedDB, and auto-extract official Book Cover (Page 1) if bundled PDF is available
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      const [savedDeck, savedAssets] = await Promise.all([
        loadDeckFromDb(),
        loadAllAssetsFromDb(),
      ]);

      if (cancelled) return;

      let activeDeck = savedDeck && savedDeck.slides.length > 0 ? savedDeck : STARTER_DECK;
      let activeAssets = savedAssets;

      dispatch({ type: 'HYDRATE', deck: activeDeck });
      setAssets(activeAssets);
      setHydrated(true);

      // Automatically extract the real official Page 1 book cover from the attached textbook PDF if not yet present
      const slide1 = activeDeck.slides[0];
      const hasCoverAsset =
        slide1?.infographic?.assetId && Boolean(activeAssets[slide1.infographic.assetId]);

      if (!hasCoverAsset && slide1?.layout === 1 && slide1?.variant === 'cover') {
        try {
          const doc = await loadPdfFromUrl(
            BUNDLED_PDF_URL,
            'មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI) ២០២៦.pdf'
          );
          if (cancelled) return;
          const coverAsset = await extractCoverPage1(doc);
          if (cancelled) return;

          await saveAssetToDb(coverAsset);
          setAssets((prev) => ({ ...prev, [coverAsset.id]: coverAsset }));
          dispatch({
            type: 'UPDATE_SLIDE',
            slideId: slide1.id,
            updater: (s) => ({
              ...s,
              infographic: {
                assetId: coverAsset.id,
                caption: coverAsset.name,
                sourcePage: 1,
                fit: 'contain',
                zoom: 1,
              },
            }),
          });
          dispatch({
            type: 'SET_PDF_META',
            pdfMeta: {
              fileName: 'មូលដ្ឋានគ្រឹះនៃការប្រើប្រាស់បញ្ញាសិប្បនិម្មិត (AI) ២០២៦.pdf',
              totalPages: doc.numPages,
              loadedFromBundle: true,
              coverAssetId: coverAsset.id,
              lastImportedAt: Date.now(),
            },
          });
        } catch (err) {
          // Non-blocking: starter mockup cover remains gracefully visible
          console.warn('Auto cover extraction skipped:', err);
        }
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Auto-save Deck to IndexedDB whenever deck changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    const id = window.setTimeout(() => {
      saveDeckToDb(deck);
    }, 250);
    return () => window.clearTimeout(id);
  }, [deck, hydrated]);

  // 3. Global Undo / Redo Keyboard Shortcuts (Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showPresenter || showPdfModal || showExportModal || cropStudioState.open) return;
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        dispatch({ type: 'UNDO' });
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        dispatch({ type: 'REDO' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPresenter, showPdfModal, showExportModal, cropStudioState.open]);

  const currentIndex = Math.max(
    0,
    deck.slides.findIndex((s) => s.id === deck.selectedSlideId)
  );
  const activeSlide = deck.slides[currentIndex] ?? deck.slides[0];

  const handleUpdateActiveSlide = useCallback(
    (updater: (s: SlideData) => SlideData) => {
      if (!activeSlide) return;
      dispatch({ type: 'UPDATE_SLIDE', slideId: activeSlide.id, updater });
    },
    [activeSlide]
  );

  const handleSwitchLayout = (newLayout: SlideLayoutId) => {
    if (!activeSlide) return;
    const template = createBlankSlide(newLayout, activeSlide.section, currentIndex + 1);
    dispatch({
      type: 'UPDATE_SLIDE',
      slideId: activeSlide.id,
      updater: (prev) => ({
        ...prev,
        layout: newLayout,
        variant:
          newLayout === 1
            ? currentIndex === 0
              ? 'cover'
              : 'divider'
            : newLayout === 9
              ? prev.kpiStats?.length
                ? 'kpi'
                : 'table'
              : newLayout === 10
                ? prev.variant === 'closing-roadmap'
                  ? 'closing-roadmap'
                  : 'split-infographic'
                : undefined,
        items: prev.items && prev.items.length > 0 ? prev.items : template.items,
        tableData: prev.tableData ?? template.tableData,
        kpiStats: prev.kpiStats ?? template.kpiStats,
        sideNoteTitle: prev.sideNoteTitle ?? template.sideNoteTitle,
        sideNoteBody: prev.sideNoteBody ?? template.sideNoteBody,
        corePrinciple: prev.corePrinciple ?? template.corePrinciple,
      }),
    });
  };

  const handleCoverExtracted = async (asset: AssetRecord, pdfMeta: PdfMetadata) => {
    await saveAssetToDb(asset);
    setAssets((prev) => ({ ...prev, [asset.id]: asset }));
    const firstSlide = deck.slides[0];
    if (firstSlide) {
      dispatch({
        type: 'UPDATE_SLIDE',
        slideId: firstSlide.id,
        updater: (s) => ({
          ...s,
          layout: 1,
          variant: 'cover',
          infographic: {
            assetId: asset.id,
            caption: asset.name,
            sourcePage: 1,
            fit: 'contain',
            zoom: 1,
          },
        }),
      });
    }
    dispatch({ type: 'SET_PDF_META', pdfMeta });
    showToast('បានទាញយកក្របមុខសៀវភៅ (ទំព័រ ១) ដាក់លើស្លាយទី ១ ដោយជោគជ័យ!');
  };

  const handleSlidesGenerated = async (
    newSlides: SlideData[],
    newAssets: AssetRecord[],
    replaceNonCover: boolean
  ) => {
    if (newAssets.length > 0) {
      const mapUpdate: Record<string, AssetRecord> = {};
      for (const a of newAssets) {
        await saveAssetToDb(a);
        mapUpdate[a.id] = a;
      }
      setAssets((prev) => ({ ...prev, ...mapUpdate }));
    }
    dispatch({ type: 'APPEND_SLIDES', slides: newSlides, replaceNonCover });
  };

  const handleApplyManualCrop = async (
    asset: AssetRecord,
    caption: string,
    sourcePage: number,
    cropBox: [number, number, number, number]
  ) => {
    await saveAssetToDb(asset);
    setAssets((prev) => ({ ...prev, [asset.id]: asset }));

    const targetSlide = cropStudioState.target === 'cover' ? deck.slides[0] : activeSlide;
    if (!targetSlide) return;

    dispatch({
      type: 'UPDATE_SLIDE',
      slideId: targetSlide.id,
      updater: (s) => ({
        ...s,
        layout:
          cropStudioState.target === 'cover'
            ? 1
            : s.layout === 7 || (s.layout === 10 && s.variant === 'split-infographic')
              ? s.layout
              : 7,
        infographic: {
          assetId: asset.id,
          caption,
          sourcePage,
          cropBox,
          fit: 'contain',
          zoom: 1,
        },
        sourcePages: `ទំព័រ ${sourcePage}`,
      }),
    });
    showToast(
      cropStudioState.target === 'cover'
        ? 'បានធ្វើបច្ចុប្បន្នភាពក្របសៀវភៅលើស្លាយទី ១!'
        : 'បានដាក់បញ្ចូល Infographic ពីសៀវភៅ PDF ចូលក្នុងស្លាយ!'
    );
  };

  const handleAiSlideAction = async (action: 'polish' | 'simplify' | 'split' | 'notes') => {
    if (!activeSlide) return;
    setIsAiBusy(true);
    try {
      const updatedSlides = await requestAiSlideEdit({
        slide: activeSlide,
        action,
      });
      if (updatedSlides.length === 0) {
        showToast('Gemini AI មិនបានត្រឡប់ទិន្នន័យស្លាយថ្មីទេ។', 'error');
        return;
      }

      if (action === 'split' && updatedSlides.length >= 2) {
        const [first, ...rest] = updatedSlides;
        dispatch({
          type: 'UPDATE_SLIDE',
          slideId: activeSlide.id,
          updater: (prev) => ({
            ...first,
            id: prev.id,
            infographic: prev.infographic,
          }),
        });
        for (const extra of rest) {
          dispatch({ type: 'ADD_SLIDE', afterSlideId: activeSlide.id, slide: extra });
        }
        showToast('បានបំបែកស្លាយជា ២ ស្លាយបន្តគ្នាដោយជោគជ័យ!');
      } else {
        const revised = updatedSlides[0];
        dispatch({
          type: 'UPDATE_SLIDE',
          slideId: activeSlide.id,
          updater: (prev) => ({
            ...revised,
            id: prev.id,
            infographic: prev.infographic,
            coverMode: prev.coverMode,
            institution: prev.institution,
            author: prev.author,
            presenter: prev.presenter,
            dateLabel: prev.dateLabel,
          }),
        });
        showToast('បានកែសម្រួលស្លាយដោយ Gemini AI ដោយជោគជ័យ!');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការកែសម្រួលដោយ AI។',
        'error'
      );
    } finally {
      setIsAiBusy(false);
    }
  };

  const renderSlideOffscreen = useCallback(async (slide: SlideData, index: number) => {
    setOffscreenRenderJob({ slide, index });
    await new Promise((r) => setTimeout(r, 140));
    return offscreenNodeRef.current;
  }, []);

  const hasRealCover = Boolean(
    deck.slides[0]?.infographic?.assetId && assets[deck.slides[0].infographic.assetId]
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#EDEAE1] text-[#161B45]">
      {/* Studio Top Bar + CTA Banner */}
      <StudioHeader
        slideCount={deck.slides.length}
        hasRealCover={hasRealCover}
        onToggleMobileRail={() => setMobileRailOpen((v) => !v)}
        onOpenPdfModal={() => setShowPdfModal(true)}
        onOpenExportModal={() => setShowExportModal(true)}
        onOpenPresenter={() => setShowPresenter(true)}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden no-print">
        {/* Desktop Left Thumbnail Rail */}
        <div className="hidden lg:flex h-full">
          <ThumbnailRail
            slides={deck.slides}
            selectedSlideId={deck.selectedSlideId}
            onSelectSlide={(id) => dispatch({ type: 'SELECT_SLIDE', slideId: id })}
            onAddSlide={(afterId) => dispatch({ type: 'ADD_SLIDE', afterSlideId: afterId })}
            onDuplicateSlide={(id) => dispatch({ type: 'DUPLICATE_SLIDE', slideId: id })}
            onDeleteSlide={(id) => dispatch({ type: 'DELETE_SLIDE', slideId: id })}
            onReorderSlides={(fromIndex, toIndex) =>
              dispatch({ type: 'REORDER_SLIDES', fromIndex, toIndex })
            }
          />
        </div>

        {/* Mobile Drawer Thumbnail Rail */}
        {mobileRailOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="relative z-10 h-full shadow-2xl">
              <ThumbnailRail
                slides={deck.slides}
                selectedSlideId={deck.selectedSlideId}
                onSelectSlide={(id) => {
                  dispatch({ type: 'SELECT_SLIDE', slideId: id });
                  setMobileRailOpen(false);
                }}
                onAddSlide={(afterId) => dispatch({ type: 'ADD_SLIDE', afterSlideId: afterId })}
                onDuplicateSlide={(id) => dispatch({ type: 'DUPLICATE_SLIDE', slideId: id })}
                onDeleteSlide={(id) => dispatch({ type: 'DELETE_SLIDE', slideId: id })}
                onReorderSlides={(fromIndex, toIndex) =>
                  dispatch({ type: 'REORDER_SLIDES', fromIndex, toIndex })
                }
              />
            </div>
            <button
              type="button"
              aria-label="បិទបញ្ជីស្លាយ"
              onClick={() => setMobileRailOpen(false)}
              className="flex-1 bg-black/50"
            />
          </div>
        )}

        {/* Center Authoring Stage + Per-Slide Toolbar + Teacher Notes Drawer */}
        <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
          {activeSlide && (
            <>
              <SlideEditorToolbar
                slide={activeSlide}
                isFirstSlide={currentIndex === 0}
                canUndo={history.past.length > 0}
                canRedo={history.future.length > 0}
                fontScale={deck.fontScale}
                globalTransition={deck.globalTransition}
                animationIntensity={deck.animationIntensity}
                clickToReveal={deck.clickToReveal}
                isAiBusy={isAiBusy}
                onUndo={() => dispatch({ type: 'UNDO' })}
                onRedo={() => dispatch({ type: 'REDO' })}
                onSwitchLayout={handleSwitchLayout}
                onToggleCoverMode={() =>
                  handleUpdateActiveSlide((s) => ({
                    ...s,
                    coverMode: s.coverMode === 'full' ? 'split' : 'full',
                  }))
                }
                onToggleCoverOverlay={() =>
                  handleUpdateActiveSlide((s) => ({
                    ...s,
                    coverShowOverlayText: s.coverShowOverlayText === false ? true : false,
                  }))
                }
                onChangeTransition={(t) =>
                  dispatch({ type: 'SET_GLOBAL_TRANSITION', transition: t })
                }
                onChangeIntensity={(i) =>
                  dispatch({ type: 'SET_ANIMATION_INTENSITY', intensity: i })
                }
                onChangeFontScale={(scale) =>
                  dispatch({ type: 'SET_FONT_SCALE', fontScale: scale })
                }
                onToggleClickToReveal={() =>
                  dispatch({ type: 'SET_CLICK_TO_REVEAL', enabled: !deck.clickToReveal })
                }
                onOpenCropStudio={(target) => setCropStudioState({ open: true, target })}
                onAiAction={handleAiSlideAction}
              />

              {/* 16:9 Scaled Authoring Stage */}
              <div className="flex-1 min-h-0 p-3 sm:p-5 flex items-center justify-center bg-[#E7E3D9] overflow-hidden">
                <SlideStage
                  slide={activeSlide}
                  slideIndex={currentIndex}
                  assets={assets}
                  editable={true}
                  fontScale={deck.fontScale}
                  intensity={deck.animationIntensity}
                  transition={deck.globalTransition}
                  revealStep={Number.POSITIVE_INFINITY}
                  onUpdateSlide={handleUpdateActiveSlide}
                  onOpenLightbox={(dataUrl, caption, sourcePage) =>
                    setLightboxState({ dataUrl, caption, sourcePage })
                  }
                  onOpenCropStudio={(target) => setCropStudioState({ open: true, target })}
                />
              </div>

              {/* Teacher Notes & Quick Properties Drawer */}
              <NotesAndPropertiesDrawer
                slide={activeSlide}
                onUpdateSlide={handleUpdateActiveSlide}
              />
            </>
          )}
        </main>
      </div>

      {/* Offscreen 1920x1080 Capture Target for Visual PowerPoint (.pptx) Mode */}
      {offscreenRenderJob && (
        <div
          className="fixed -left-[99999px] top-0 pointer-events-none"
          aria-hidden="true"
        >
          <div ref={offscreenNodeRef} className="w-[1920px] h-[1080px]">
            <SlideRenderer
              slide={offscreenRenderJob.slide}
              slideIndex={offscreenRenderJob.index}
              assets={assets}
              editable={false}
              fontScale={deck.fontScale}
              intensity="off"
              revealStep={Number.POSITIVE_INFINITY}
            />
          </div>
        </div>
      )}

      {/* Clean 16:9 Print / PDF Export Deck (Visible only under @media print) */}
      <div className="hidden print-deck-only">
        {deck.slides.map((s, idx) => (
          <div key={s.id} className="print-slide-page">
            <div
              style={{
                width: '1920px',
                height: '1080px',
                transform: 'scale(0.6666)',
                transformOrigin: 'top left',
              }}
            >
              <SlideRenderer
                slide={s}
                slideIndex={idx}
                assets={assets}
                editable={false}
                fontScale={deck.fontScale}
                intensity="off"
                revealStep={Number.POSITIVE_INFINITY}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Modals & Overlays */}
      <PdfIngestionModal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        existingSlides={deck.slides}
        onCoverExtracted={handleCoverExtracted}
        onSlidesGenerated={handleSlidesGenerated}
      />

      <PdfCropStudioModal
        isOpen={cropStudioState.open}
        target={cropStudioState.target}
        initialPage={activeSlide?.infographic?.sourcePage ?? 1}
        onClose={() => setCropStudioState((p) => ({ ...p, open: false }))}
        onApplyCrop={handleApplyManualCrop}
      />

      <PptxExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        deck={deck}
        assets={assets}
        renderSlideOffscreen={renderSlideOffscreen}
        onImportComplete={(restoredDeck, restoredAssets) => {
          dispatch({ type: 'HYDRATE', deck: restoredDeck });
          setAssets(restoredAssets);
          showToast('បាននាំចូលគម្រោងស្លាយបម្រុងទុកដោយជោគជ័យ!');
        }}
      />

      <PresenterMode
        isOpen={showPresenter}
        deck={deck}
        assets={assets}
        initialIndex={currentIndex}
        onClose={(finalId) => {
          setShowPresenter(false);
          dispatch({ type: 'SELECT_SLIDE', slideId: finalId });
        }}
        onOpenLightbox={(dataUrl, caption, sourcePage) =>
          setLightboxState({ dataUrl, caption, sourcePage })
        }
      />

      <InfographicLightbox
        dataUrl={lightboxState.dataUrl}
        caption={lightboxState.caption}
        sourcePage={lightboxState.sourcePage}
        onClose={() => setLightboxState({ dataUrl: null, caption: '' })}
      />

      {/* Khmer Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[80] max-w-md px-4 py-3 border-2 shadow-xl flex items-center gap-3 text-xs kh-heading font-bold ${
            toast.tone === 'error'
              ? 'bg-red-900 text-white border-red-400'
              : 'bg-[#161B45] text-[#F4E6C3] border-[#B6975B]'
          }`}
        >
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            aria-label="បិទសារជូនដំណឹង"
            onClick={() => setToast(null)}
            className="opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
