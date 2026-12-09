/**
 * Canonical types for the Khmer Executive AI Training Slide Studio (PWA).
 */

export type SlideLayoutId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type CoverDisplayMode = 'split' | 'full';

export type TransitionPreset = 'glide' | 'flip3d' | 'zoom' | 'curtain';

export type AnimationIntensity = 'energetic' | 'executive' | 'off';

export type PptxExportMode = 'native' | 'visual';

export type PptxFontPreset = 'khmer-os' | 'kantumruy';

export interface SlideCardItem {
  id: string;
  badge?: string;
  title: string;
  description?: string;
  bullets?: string[];
  highlight?: boolean;
  iconName?: 'brain' | 'shield' | 'layers' | 'cpu' | 'globe' | 'compass' | 'sparkles' | 'book' | 'target' | 'users' | 'zap' | 'check';
}

export interface KpiStatItem {
  id: string;
  value: string;
  numericValue?: number;
  suffix?: string;
  label: string;
  sublabel?: string;
  progress?: number; // 0 to 100
}

export interface TableColumnData {
  headers: string[];
  rows: string[][];
}

export interface InfographicAttachment {
  assetId: string;
  caption: string;
  sourcePage?: number;
  cropBox?: [number, number, number, number]; // [ymin, xmin, ymax, xmax] normalized 0-1000
  fit?: 'contain' | 'cover';
  zoom?: number; // 1.0 to 2.0
}

export interface SlideData {
  id: string;
  layout: SlideLayoutId;
  /** 'cover' for Slide 1 Book Cover, 'divider' for Part/Chapter Dividers */
  variant?: 'cover' | 'divider' | 'split-infographic' | 'closing-roadmap' | 'table' | 'kpi';
  section: string;
  breadcrumb: string;
  title: string;
  subtitle?: string;
  /** Cover-specific institutional metadata */
  institution?: string;
  author?: string;
  presenter?: string;
  dateLabel?: string;
  coverMode?: CoverDisplayMode;
  coverShowOverlayText?: boolean;
  coverZoom?: number;
  /** Structured content slots used across Layouts 02-10 */
  items?: SlideCardItem[];
  sideNoteTitle?: string;
  sideNoteBody?: string;
  sideNoteBullets?: string[];
  /** Bottom core principle strip (Layout 05) or quote (Layout 10) */
  corePrinciple?: string;
  quoteText?: string;
  quoteAuthor?: string;
  /** Table & KPI data (Layout 09) */
  tableData?: TableColumnData;
  kpiStats?: KpiStatItem[];
  /** Extracted/cropped book infographic or Slide 1 cover asset */
  infographic?: InfographicAttachment;
  /** Teacher notes & textbook page reference */
  speakerNotes: string;
  discussionQuestion?: string;
  sourcePages?: string;
  /** Optional per-slide transition override */
  transition?: TransitionPreset;
}

export interface AssetRecord {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  width?: number;
  height?: number;
  sourcePage?: number;
  createdAt: number;
}

export interface PdfMetadata {
  fileName: string;
  totalPages: number;
  loadedFromBundle?: boolean;
  coverAssetId?: string;
  lastImportedAt: number;
}

export interface DeckState {
  title: string;
  slides: SlideData[];
  selectedSlideId: string;
  globalTransition: TransitionPreset;
  animationIntensity: AnimationIntensity;
  fontScale: number; // 0.9 to 1.25
  clickToReveal: boolean;
  pdfMeta?: PdfMetadata;
  updatedAt: number;
}

export interface ProjectBackupBundle {
  schemaVersion: 1;
  exportedAt: string;
  deck: DeckState;
  assets: AssetRecord[];
}
