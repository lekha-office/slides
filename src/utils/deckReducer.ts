/**
 * Pure Undo/Redo Deck State Reducer for the Slide Studio.
 * Fully decoupled from React for deterministic unit testing.
 */

import type {
  AnimationIntensity,
  DeckState,
  PdfMetadata,
  SlideData,
  SlideLayoutId,
  TransitionPreset,
} from '../types/slide';
import { computeNextNonConsecutiveLayout, toKhmerDigits } from './khmer';

export interface HistoryDeckState {
  past: DeckState[];
  present: DeckState;
  future: DeckState[];
}

export const MAX_HISTORY_DEPTH = 40;

export type DeckAction =
  | { type: 'HYDRATE'; deck: DeckState }
  | { type: 'SELECT_SLIDE'; slideId: string }
  | { type: 'UPDATE_SLIDE'; slideId: string; updater: (slide: SlideData) => SlideData }
  | { type: 'ADD_SLIDE'; afterSlideId?: string; slide?: SlideData }
  | { type: 'DUPLICATE_SLIDE'; slideId: string }
  | { type: 'DELETE_SLIDE'; slideId: string }
  | { type: 'REORDER_SLIDES'; fromIndex: number; toIndex: number }
  | { type: 'APPEND_SLIDES'; slides: SlideData[]; replaceNonCover?: boolean }
  | { type: 'SET_GLOBAL_TRANSITION'; transition: TransitionPreset }
  | { type: 'SET_ANIMATION_INTENSITY'; intensity: AnimationIntensity }
  | { type: 'SET_FONT_SCALE'; fontScale: number }
  | { type: 'SET_CLICK_TO_REVEAL'; enabled: boolean }
  | { type: 'SET_PDF_META'; pdfMeta: PdfMetadata }
  | { type: 'UNDO' }
  | { type: 'REDO' };

export function createInitialHistory(deck: DeckState): HistoryDeckState {
  return {
    past: [],
    present: deck,
    future: [],
  };
}

function pushPresent(state: HistoryDeckState, nextPresent: DeckState): HistoryDeckState {
  const past = [...state.past, state.present].slice(-MAX_HISTORY_DEPTH);
  return {
    past,
    present: { ...nextPresent, updatedAt: Date.now() },
    future: [],
  };
}

export function createBlankSlide(
  layout: SlideLayoutId,
  section = 'ផ្នែកទី១៖ សេចក្តីផ្តើម',
  slideIndex = 1
): SlideData {
  const id = `slide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const base: SlideData = {
    id,
    layout,
    section,
    breadcrumb: section,
    title: `ស្លាយថ្មីទី ${toKhmerDigits(slideIndex)}`,
    subtitle: 'ចុចផ្ទាល់លើអក្សរដើម្បីកែសម្រួលខ្លឹមសារ',
    speakerNotes: 'កំណត់ចំណាំគ្រូបង្រៀន៖ សូមបន្ថែមចំណុចពន្យល់ និងឧទាហរណ៍ជាក់ស្តែង។',
    sourcePages: 'ទំព័រ ...',
  };

  if (layout === 1) {
    return {
      ...base,
      variant: 'divider',
      title: 'ផ្នែកថ្មី៖ ចំណងជើងជំពូក',
      subtitle: 'សេចក្តីសង្ខេបនៃជំពូកបង្រៀន',
    };
  }
  if (layout === 2) {
    return {
      ...base,
      items: [
        { id: `${id}-1`, badge: 'កម្រិតទី ១', title: 'កម្រិតមូលដ្ឋាន', description: 'ការស្វែងយល់អំពីគោលគំនិតដំបូង' },
        { id: `${id}-2`, badge: 'កម្រិតទី ២', title: 'កម្រិតអនុវត្ត', description: 'ការប្រើប្រាស់ឧបករណ៍ក្នុងការងារប្រចាំថ្ងៃ' },
        { id: `${id}-3`, badge: 'កម្រិតទី ៣', title: 'កម្រិតបង្កើនប្រសិទ្ធភាព', description: 'ការរៀបចំលំហូរការងារស្វ័យប្រវត្តិ' },
        { id: `${id}-4`, badge: 'កម្រិតទី ៤', title: 'កម្រិតនវានុវត្តន៍', description: 'ការបង្កើតគុណតម្លៃថ្មីសម្រាប់អង្គភាព', highlight: true },
      ],
      sideNoteTitle: 'កំណត់ចំណាំសំខាន់',
      sideNoteBody: 'ការអភិវឌ្ឍជំនាញ AI គួរចាប់ផ្តើមជាជំហានៗ ពីការប្រើប្រាស់សាមញ្ញទៅការគ្រប់គ្រងលំហូរការងារស្មុគស្មាញ។',
    };
  }
  if (layout === 3) {
    return {
      ...base,
      items: [
        { id: `${id}-1`, badge: 'ដំណាក់កាលទី ១', title: 'ការចាប់ផ្តើម', bullets: ['ស្វែងយល់ពីតម្រូវការការងារ', 'ជ្រើសរើសឧបករណ៍សមស្រប'] },
        { id: `${id}-2`, badge: 'ដំណាក់កាលទី ២', title: 'ការពង្រីកវិសាលភាព', bullets: ['បង្កើតស្តង់ដារការប្រើប្រាស់', 'បណ្តុះបណ្តាលមន្ត្រីជំនាញ'] },
        { id: `${id}-3`, badge: 'ដំណាក់កាលទី ៣', title: 'បរិវត្តកម្មពេញលេញ', bullets: ['ភ្ជាប់ AI ក្នុងប្រព័ន្ធការងារ', 'វាស់វែងលទ្ធផលជាប្រចាំ'] },
      ],
    };
  }
  if (layout === 4) {
    return {
      ...base,
      items: [
        { id: `${id}-1`, badge: 'ស្រទាប់លើ', title: 'ស្រទាប់កម្មវិធី និងសេវាសាធារណៈ', description: 'ឧបករណ៍ប្រើប្រាស់ផ្ទាល់ដោយមន្ត្រី និងប្រជាពលរដ្ឋ' },
        { id: `${id}-2`, badge: 'ស្រទាប់គ្រឹះ', title: 'ស្រទាប់ហេដ្ឋារចនាសម្ព័ន្ធ និងអភិបាលកិច្ច', description: 'ទិន្នន័យ សុវត្ថិភាព គោលនយោបាយ និងក្រមសីលធម៌ AI' },
      ],
      sideNoteTitle: 'ចំណុចភ្ជាប់ស្នូល',
      sideNoteBody: 'ស្រទាប់ទាំងពីរត្រូវដើរទន្ទឹមគ្នា ដើម្បីធានាប្រសិទ្ធភាព សុវត្ថិភាព និងភាពជឿជាក់។',
    };
  }
  if (layout === 5) {
    return {
      ...base,
      items: [
        { id: `${id}-1`, badge: 'ធាតុចូល (Input)', title: 'ទិន្នន័យ និងសារបញ្ជា', bullets: ['កំណត់គោលបំណងច្បាស់លាស់', 'ផ្តល់បរិបទការងារគ្រប់គ្រាន់'] },
        { id: `${id}-2`, badge: 'ការត្រួតពិនិត្យ (Gate)', title: 'ផ្ទៀងផ្ទាត់គុណភាព', bullets: ['ត្រួតពិនិត្យភាពត្រឹមត្រូវនៃទិន្នន័យ', 'ធានាសុវត្ថិភាពព័ត៌មានផ្ទៃក្នុង'] },
        { id: `${id}-3`, badge: 'លទ្ធផល (Output)', title: 'ផលិតផលការងារសម្រេច', bullets: ['របាយការណ៍ និងសេចក្តីសង្ខេប', 'ការសម្រេចចិត្តកាន់តែរហ័ស'] },
      ],
      corePrinciple: 'គោលការណ៍ស្នូល៖ AI ជាជំនួយការឆ្លាតវៃ ចំណែកមនុស្សជាអ្នកត្រួតពិនិត្យ និងទទួលខុសត្រូវចុងក្រោយ។',
    };
  }
  if (layout === 6) {
    return {
      ...base,
      items: [
        { id: `${id}-1`, iconName: 'brain', title: 'សសរស្តម្ភទី ១', bullets: ['បង្កើនសមត្ថភាពវិភាគ', 'កាត់បន្ថយពេលវេលារៀបចំឯកសារ'] },
        { id: `${id}-2`, iconName: 'shield', title: 'សសរស្តម្ភទី ២', bullets: ['ការពារឯកជនភាពទិន្នន័យ', 'គោរពក្រមសីលធម៌វិជ្ជាជីវៈ'] },
        { id: `${id}-3`, iconName: 'users', title: 'សសរស្តម្ភទី ៣', bullets: ['ពង្រឹងជំនាញមន្ត្រីសាធារណៈ', 'ជំរុញវប្បធម៌រៀនសូត្រជាប្រចាំ'] },
      ],
    };
  }
  if (layout === 7) {
    return {
      ...base,
      title: 'រូបភាព Infographic ពីសៀវភៅគោល',
      subtitle: 'ចុចប៊ូតុង «ជ្រើសរើស/កាត់ Infographic ពីសៀវភៅ PDF» ដើម្បីបញ្ចូលរូបភាព',
    };
  }
  if (layout === 8) {
    return {
      ...base,
      items: [
        { id: `${id}-1`, badge: '០១', title: 'កំណត់បញ្ហា', description: 'វិភាគតម្រូវការការងារជាក់ស្តែង' },
        { id: `${id}-2`, badge: '០២', title: 'រៀបចំសារបញ្ជា', description: 'សរសេរ Prompt ច្បាស់លាស់មានបរិបទ', highlight: true },
        { id: `${id}-3`, badge: '០៣', title: 'ផ្ទៀងផ្ទាត់លទ្ធផល', description: 'ពិនិត្យភាពត្រឹមត្រូវ និងកែសម្រួល' },
        { id: `${id}-4`, badge: '០៤', title: 'ដាក់ឱ្យប្រើប្រាស់', description: 'អនុវត្តជាក់ស្តែងក្នុងអង្គភាព' },
      ],
    };
  }
  if (layout === 9) {
    return {
      ...base,
      variant: 'table',
      tableData: {
        headers: ['លក្ខណៈវិនិច្ឆ័យ', 'ជម្រើសទី ១', 'ជម្រើសទី ២'],
        rows: [
          ['តួនាទីសំខាន់', 'បង្កើតខ្លឹមសារតាមសារបញ្ជា', 'ធ្វើផែនការ និងអនុវត្តការងារដោយស្វ័យប្រវត្តិ'],
          ['ការគ្រប់គ្រង', 'មនុស្សដឹកនាំគ្រប់ជំហាន', 'មនុស្សកំណត់គោលដៅ និងត្រួតពិនិត្យ'],
          ['ប្រសិទ្ធភាព', 'លឿនសម្រាប់ការងារទោល', 'ខ្ពស់សម្រាប់លំហូរការងារច្រើនជំហាន'],
        ],
      },
    };
  }
  return {
    ...base,
    variant: 'split-infographic',
    items: [
      { id: `${id}-1`, title: 'ចំណុចគន្លឹះទី ១', description: 'សង្ខេបគោលគំនិតសំខាន់ពីសៀវភៅគោល' },
      { id: `${id}-2`, title: 'ចំណុចគន្លឹះទី ២', description: 'ការផ្សារភ្ជាប់ទ្រឹស្តីទៅនឹងការងារប្រចាំថ្ងៃ' },
      { id: `${id}-3`, title: 'ចំណុចគន្លឹះទី ៣', description: 'ការប្រុងប្រយ័ត្ន និងការធានាគុណភាពលទ្ធផល' },
    ],
  };
}

export function deckHistoryReducer(
  state: HistoryDeckState,
  action: DeckAction
): HistoryDeckState {
  const { present } = state;

  switch (action.type) {
    case 'HYDRATE': {
      const validSelected = action.deck.slides.some((s) => s.id === action.deck.selectedSlideId)
        ? action.deck.selectedSlideId
        : action.deck.slides[0]?.id ?? '';
      return {
        past: [],
        present: { ...action.deck, selectedSlideId: validSelected },
        future: [],
      };
    }

    case 'SELECT_SLIDE': {
      if (present.selectedSlideId === action.slideId) return state;
      if (!present.slides.some((s) => s.id === action.slideId)) return state;
      return {
        ...state,
        present: { ...present, selectedSlideId: action.slideId },
      };
    }

    case 'UPDATE_SLIDE': {
      let changed = false;
      const nextSlides = present.slides.map((s) => {
        if (s.id !== action.slideId) return s;
        changed = true;
        return action.updater(s);
      });
      if (!changed) return state;
      return pushPresent(state, { ...present, slides: nextSlides });
    }

    case 'ADD_SLIDE': {
      const idx = action.afterSlideId
        ? present.slides.findIndex((s) => s.id === action.afterSlideId)
        : present.slides.length - 1;
      const insertAt = idx >= 0 ? idx + 1 : present.slides.length;
      const prevSlide = present.slides[insertAt - 1];
      const nextLayout = computeNextNonConsecutiveLayout(6, prevSlide?.layout);
      const newSlide =
        action.slide ??
        createBlankSlide(nextLayout, prevSlide?.section ?? 'ផ្នែកទី១៖ សេចក្តីផ្តើម', insertAt + 1);
      const nextSlides = [
        ...present.slides.slice(0, insertAt),
        newSlide,
        ...present.slides.slice(insertAt),
      ];
      return pushPresent(state, {
        ...present,
        slides: nextSlides,
        selectedSlideId: newSlide.id,
      });
    }

    case 'DUPLICATE_SLIDE': {
      const idx = present.slides.findIndex((s) => s.id === action.slideId);
      if (idx < 0) return state;
      const source = present.slides[idx];
      const copy: SlideData = {
        ...JSON.parse(JSON.stringify(source)),
        id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: `${source.title} (ចម្លង)`,
      };
      if (idx === 0 && copy.variant === 'cover') {
        copy.variant = 'divider';
      }
      const nextSlides = [
        ...present.slides.slice(0, idx + 1),
        copy,
        ...present.slides.slice(idx + 1),
      ];
      return pushPresent(state, {
        ...present,
        slides: nextSlides,
        selectedSlideId: copy.id,
      });
    }

    case 'DELETE_SLIDE': {
      if (present.slides.length <= 1) return state;
      const idx = present.slides.findIndex((s) => s.id === action.slideId);
      if (idx < 0) return state;
      const nextSlides = present.slides.filter((s) => s.id !== action.slideId);
      const nextSelected =
        present.selectedSlideId === action.slideId
          ? nextSlides[Math.max(0, idx - 1)].id
          : present.selectedSlideId;
      return pushPresent(state, {
        ...present,
        slides: nextSlides,
        selectedSlideId: nextSelected,
      });
    }

    case 'REORDER_SLIDES': {
      const { fromIndex, toIndex } = action;
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= present.slides.length ||
        toIndex >= present.slides.length
      ) {
        return state;
      }
      const nextSlides = [...present.slides];
      const [moved] = nextSlides.splice(fromIndex, 1);
      nextSlides.splice(toIndex, 0, moved);
      return pushPresent(state, { ...present, slides: nextSlides });
    }

    case 'APPEND_SLIDES': {
      if (action.slides.length === 0) return state;
      const baseSlides = action.replaceNonCover
        ? present.slides.slice(0, 1)
        : present.slides;
      const nextSlides = [...baseSlides, ...action.slides];
      return pushPresent(state, {
        ...present,
        slides: nextSlides,
        selectedSlideId: action.replaceNonCover ? nextSlides[0].id : present.selectedSlideId,
      });
    }

    case 'SET_GLOBAL_TRANSITION':
      return {
        ...state,
        present: { ...present, globalTransition: action.transition, updatedAt: Date.now() },
      };

    case 'SET_ANIMATION_INTENSITY':
      return {
        ...state,
        present: { ...present, animationIntensity: action.intensity, updatedAt: Date.now() },
      };

    case 'SET_FONT_SCALE': {
      const clamped = Math.max(0.9, Math.min(1.25, Math.round(action.fontScale * 100) / 100));
      return {
        ...state,
        present: { ...present, fontScale: clamped, updatedAt: Date.now() },
      };
    }

    case 'SET_CLICK_TO_REVEAL':
      return {
        ...state,
        present: { ...present, clickToReveal: action.enabled, updatedAt: Date.now() },
      };

    case 'SET_PDF_META':
      return {
        ...state,
        present: { ...present, pdfMeta: action.pdfMeta, updatedAt: Date.now() },
      };

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const newPast = state.past.slice(0, -1);
      return {
        past: newPast,
        present: previous,
        future: [present, ...state.future].slice(0, MAX_HISTORY_DEPTH),
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const newFuture = state.future.slice(1);
      return {
        past: [...state.past, present].slice(-MAX_HISTORY_DEPTH),
        present: next,
        future: newFuture,
      };
    }

    default:
      return state;
  }
}
