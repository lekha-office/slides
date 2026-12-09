import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Allowed active models per Gemini API guidelines
const ALLOWED_MODELS = new Set(['gemini-4-hydrogen', 'gemini-2.5-flash']);
const DEFAULT_MODEL = 'gemini-4-hydrogen';

function resolveModel(requested?: unknown): string {
  if (typeof requested === 'string' && ALLOWED_MODELS.has(requested)) {
    return requested;
  }
  return DEFAULT_MODEL;
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ETIMEDOUT') ||
        msg.includes('fetch failed');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      message:
        'មិនទាន់បានកំណត់ GEMINI_API_KEY នៅក្នុងប្រព័ន្ធ Settings > Secrets ទេ។ សូមពិនិត្យមើល Secrets panel ជាមុនសិន។',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'API Key មិនត្រឹមត្រូវ ឬគ្មានសិទ្ធិប្រើប្រាស់។ សូមពិនិត្យមើល GEMINI_API_KEY នៅក្នុង Settings > Secrets panel។',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'លើសកម្រិតកូតា Gemini API ជាបណ្តោះអាសន្ន។ សូមរង់ចាំបន្តិច ហើយសាកល្បងម្តងទៀត ឬបង្កើនកម្រិត API key។',
    };
  }
  return {
    status: 500,
    message: `មានបញ្ហាក្នុងការទាក់ទង Gemini AI៖ ${raw.slice(0, 220)}`,
  };
}

const SLIDE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    slides: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          layout: {
            type: Type.INTEGER,
            description: 'Slide layout archetype ID from 1 to 10 (never repeat consecutively).',
          },
          variant: {
            type: Type.STRING,
            description:
              'Optional variant: divider (for layout 1), table or kpi (for layout 9), split-infographic or closing-roadmap (for layout 10).',
          },
          section: { type: Type.STRING, description: 'Textbook part/section label in formal Khmer.' },
          breadcrumb: { type: Type.STRING, description: 'Short chapter/topic breadcrumb in Khmer.' },
          title: { type: Type.STRING, description: 'Clear classroom slide title in formal Khmer.' },
          subtitle: { type: Type.STRING, description: 'Concise Khmer subtitle.' },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                badge: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                highlight: { type: Type.BOOLEAN },
                iconName: { type: Type.STRING },
              },
              required: ['title'],
            },
          },
          sideNoteTitle: { type: Type.STRING },
          sideNoteBody: { type: Type.STRING },
          sideNoteBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          corePrinciple: { type: Type.STRING },
          quoteText: { type: Type.STRING },
          quoteAuthor: { type: Type.STRING },
          tableData: {
            type: Type.OBJECT,
            properties: {
              headers: { type: Type.ARRAY, items: { type: Type.STRING } },
              rows: {
                type: Type.ARRAY,
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
            required: ['headers', 'rows'],
          },
          kpiStats: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                value: { type: Type.STRING },
                numericValue: { type: Type.NUMBER },
                suffix: { type: Type.STRING },
                label: { type: Type.STRING },
                sublabel: { type: Type.STRING },
                progress: { type: Type.NUMBER },
              },
              required: ['value', 'label'],
            },
          },
          speakerNotes: {
            type: Type.STRING,
            description: 'Detailed formal Khmer classroom teaching script.',
          },
          discussionQuestion: {
            type: Type.STRING,
            description: 'One practical classroom discussion question in Khmer.',
          },
          sourcePages: {
            type: Type.STRING,
            description: 'Textbook page range in Khmer numerals, e.g., ទំព័រ ១២–១៥',
          },
        },
        required: ['layout', 'section', 'breadcrumb', 'title', 'speakerNotes', 'sourcePages'],
      },
    },
  },
  required: ['slides'],
};

const INFOGRAPHIC_DETECT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    hasInfographic: { type: Type.BOOLEAN },
    regions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          ymin: { type: Type.INTEGER, description: '0 to 1000 normalized top Y' },
          xmin: { type: Type.INTEGER, description: '0 to 1000 normalized left X' },
          ymax: { type: Type.INTEGER, description: '0 to 1000 normalized bottom Y' },
          xmax: { type: Type.INTEGER, description: '0 to 1000 normalized right X' },
          captionKm: { type: Type.STRING, description: 'Formal Khmer caption describing the infographic.' },
          suggestedLayout: { type: Type.INTEGER, description: '7 for full-canvas or 10 for split' },
        },
        required: ['ymin', 'xmin', 'ymax', 'xmax', 'captionKm', 'suggestedLayout'],
      },
    },
  },
  required: ['hasInfographic', 'regions'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Strict zero-cache headers for dynamic API endpoints
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY),
    });
  });

  /**
   * Chunked PDF pages -> Structured Khmer Slides
   */
  app.post('/api/gemini/generate-slides', async (req, res) => {
    try {
      const { pages, sectionHint, previousLayouts, model } = req.body ?? {};
      if (!Array.isArray(pages) || pages.length === 0 || pages.length > 12) {
        res.status(400).json({ error: 'សូមផ្តល់ទំព័រ PDF ចន្លោះពី ១ ដល់ ១២ ទំព័រក្នុងមួយជុំ។' });
        return;
      }

      const ai = createGeminiClient();
      const chosenModel = resolveModel(model);

      const pagesText = pages
        .map((p: { pageNumber: number; text: string }) => {
          const num = Number(p.pageNumber) || 0;
          const cleanText = String(p.text || '').slice(0, 7000);
          return `=== ទំព័រទី ${num} ===\n${cleanText}`;
        })
        .join('\n\n');

      const prevLayoutText = Array.isArray(previousLayouts)
        ? previousLayouts.slice(-3).join(', ')
        : '1';

      const systemInstruction = `អ្នកជាអ្នកជំនាញរចនាស្លាយបង្រៀនផ្លូវការជាភាសាខ្មែរ សម្រាប់សាលាជាតិរដ្ឋបាលមូលដ្ឋាន (ក្រសួងមហាផ្ទៃ)។
គោលការណ៍ដាច់ខាត៖
១. ប្រើប្រាស់ភាសាខ្មែរផ្លូវការ ១០០% (រក្សាពាក្យបច្ចេកទេសអង់គ្លេសក្នុងវង់ក្រចកតែពេលចាំបាច់ ឧ. បញ្ញាសិប្បនិម្មិតបែបភ្នាក់ងារ (Agentic AI))។
២. ប្រើលេខខ្មែរ (០១២៣៤៥៦៧៨៩) សញ្ញា «៖» និង « ... » ជានិច្ច។
៣. ហាមកាត់បន្ថយ ឬលុបចោលខ្លឹមសារសំខាន់ពីសៀវភៅ! ប្រសិនបើមានខ្លឹមសារច្រើន (ដូចជាឧបករណ៍ច្រើន ករណីសិក្សាច្រើន បញ្ហាប្រឈម ៧ ឬតារាងវែង) ត្រូវបំបែកជាស្លាយបន្តគ្នា ឧ. (១/៣), (២/៣), (៣/៣) ដោយកំណត់ត្រឹម ៣–៤ ចំណុចខ្លីៗក្នុងមួយកាត និងតារាងអតិបរមា ៤–៥ ជួរក្នុងមួយស្លាយ។
៤. ជ្រើសរើស Layout ពី ១ ដល់ ១០ ឱ្យសមនឹងខ្លឹមសារ និងហាមប្រើ Layout ដូចគ្នាជាប់គ្នា (Layout មុនៗ៖ ${prevLayoutText})៖
   - Layout 1 (variant: "divider"): ស្លាយខណ្ឌផ្នែក/ជំពូកធំថ្មី
   - Layout 2: ក្របខ័ណ្ឌ ៤ កម្រិត + កំណត់ចំណាំខាងស្តាំ (items 4 + sideNoteTitle/sideNoteBody)
   - Layout 3: ដំណាក់កាលកើនឡើង ៣ កម្រិត (items 3 with bullets)
   - Layout 4: ស្ថាបត្យកម្ម ២ ស្រទាប់ + កំណត់ចំណាំ (items 2 + sideNoteTitle/sideNoteBody)
   - Layout 5: លំហូរ ធាតុចូល → ការត្រួតពិនិត្យ → លទ្ធផល (items 3 + corePrinciple)
   - Layout 6: សសរស្តម្ភ ៣ ជួរឈរ (items 3 with iconName: brain|shield|layers|cpu|globe|compass|sparkles|book|target|users|zap|check)
   - Layout 8: ដំណើរការ ៤ ជំហាន + ចំណុចសំខាន់បំផុត (items 4, mark one highlight: true)
   - Layout 9: តារាងប្រៀបធៀប (variant: "table" + tableData max 4-5 rows) ឬស្ថិតិ KPI (variant: "kpi" + kpiStats 3-4 items)
   - Layout 10: បំបែកខ្លឹមសារ (variant: "split-infographic" + items 3-4) ឬបិទបញ្ចប់ (variant: "closing-roadmap" + items 3 + quoteText)
៥. បង្កើត speakerNotes លម្អិតសម្រាប់គ្រូបង្រៀន និង discussionQuestion ១ សំណួរសម្រាប់ថ្នាក់រៀន។`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: chosenModel,
          contents: `ផ្នែកមេរៀន៖ ${String(sectionHint || 'មូលដ្ឋានគ្រឹះ AI')}\n\nសូមបំប្លែងខ្លឹមសារសៀវភៅគោលខាងក្រោមទៅជាស្លាយបង្រៀនភាសាខ្មែរពេញលេញ (បង្កើតចំនួនស្លាយគ្រប់គ្រាន់តាមទំហំខ្លឹមសារ ដោយមិនកាត់ចោលព័ត៌មាន)៖\n\n${pagesText}`,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: SLIDE_RESPONSE_SCHEMA,
          },
        })
      );

      const text = (response.text ?? '{"slides":[]}').trim();
      const parsed = JSON.parse(text) as { slides?: unknown[] };
      res.json({ slides: Array.isArray(parsed.slides) ? parsed.slides : [] });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  /**
   * Gemini Vision Infographic & Diagram Bounding Box Detector
   */
  app.post('/api/gemini/detect-infographics', async (req, res) => {
    try {
      const { imageBase64, mimeType, pageNumber, model } = req.body ?? {};
      if (typeof imageBase64 !== 'string' || imageBase64.length < 100) {
        res.status(400).json({ error: 'រូបភាពទំព័រ PDF មិនត្រឹមត្រូវ។' });
        return;
      }

      const ai = createGeminiClient();
      const chosenModel = resolveModel(model);
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: chosenModel,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: typeof mimeType === 'string' ? mimeType : 'image/jpeg',
                  data: cleanBase64,
                },
              },
              {
                text: `វិភាគទំព័រទី ${Number(pageNumber) || 1} នៃសៀវភៅបណ្តុះបណ្តាល AI ជាភាសាខ្មែរនេះ។
ប្រសិនបើមាន Infographic ដ្យាក្រាម តារាងរូបភាព ពីរ៉ាមីត ផែនទីឧបករណ៍ ឬក្រាហ្វិកសំខាន់ (មិនមែនត្រឹមអត្ថបទធម្មតា ឬក្បាល/ជើងទំព័រ) សូមត្រឡប់ hasInfographic: true និងតំបន់កាត់ [ymin, xmin, ymax, xmax] លើមាត្រដ្ឋាន 0-1000 ឱ្យបានច្បាស់លាស់ និងត្រឹមត្រូវបំផុត ព្រមទាំងចំណងជើងជាភាសាខ្មែរផ្លូវការ។`,
              },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: INFOGRAPHIC_DETECT_SCHEMA,
          },
        })
      );

      const text = (response.text ?? '{"hasInfographic":false,"regions":[]}').trim();
      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  /**
   * Single-Slide AI Polish / Simplify / Split / Expand Notes
   */
  app.post('/api/gemini/edit-slide', async (req, res) => {
    try {
      const { slide, action, instruction, model } = req.body ?? {};
      if (!slide || typeof slide !== 'object') {
        res.status(400).json({ error: 'ទិន្នន័យស្លាយមិនត្រឹមត្រូវ។' });
        return;
      }

      const ai = createGeminiClient();
      const chosenModel = resolveModel(model);

      const actionMap: Record<string, string> = {
        polish:
          'កែលម្អភាសាខ្មែរឱ្យកាន់តែផ្លូវការ សង្ខេបខ្លឹមសារឱ្យស្រួលអានលើអេក្រង់ថ្នាក់រៀន និងបន្ថែមគុណភាពកំណត់ចំណាំគ្រូ។ ត្រឡប់ស្លាយ ១។',
        simplify:
          'បង្រួមខ្លឹមសារឱ្យខ្លីច្បាស់ ងាយស្រួលយល់សម្រាប់អ្នកអង្គុយខាងក្រោយថ្នាក់រៀន (អតិបរមា ៣ ចំណុចខ្លីៗក្នុងមួយកាត)។ ត្រឡប់ស្លាយ ១។',
        split:
          'បំបែកស្លាយនេះជាស្លាយ ២ បន្តគ្នា ដោយដាក់ (១/២) និង (២/២) លើចំណងជើង និងប្រើ Layout ខុសគ្នា ដើម្បីកុំឱ្យណែនអក្សរ។ ត្រឡប់ស្លាយ ២។',
        notes:
          'រក្សាខ្លឹមសារស្លាយដដែល ប៉ុន្តែសរសេរ speakerNotes លម្អិតសម្រាប់គ្រូបង្រៀន និងបន្ថែមសំណួរពិភាក្សាថ្នាក់រៀន (discussionQuestion)។ ត្រឡប់ស្លាយ ១។',
        custom: String(instruction || 'កែសម្រួលស្លាយនេះឱ្យកាន់តែប្រសើរជាភាសាខ្មែរផ្លូវការ។'),
      };

      const promptDirective = actionMap[String(action)] || actionMap.polish;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: chosenModel,
          contents: `សំណើ៖ ${promptDirective}\n\nទិន្នន័យស្លាយបច្ចុប្បន្ន (JSON)៖\n${JSON.stringify(slide)}`,
          config: {
            systemInstruction:
              'អ្នកជាជំនួយការរៀបចំស្លាយបង្រៀនភាសាខ្មែរផ្លូវការ។ ប្រើភាសាខ្មែរផ្លូវការ លេខខ្មែរ (០-៩) និងសញ្ញា «៖» ជានិច្ច។ ត្រឡប់ JSON តាម schema យ៉ាងត្រឹមត្រូវ។',
            responseMimeType: 'application/json',
            responseSchema: SLIDE_RESPONSE_SCHEMA,
          },
        })
      );

      const text = (response.text ?? '{"slides":[]}').trim();
      const parsed = JSON.parse(text) as { slides?: unknown[] };
      res.json({ slides: Array.isArray(parsed.slides) ? parsed.slides : [] });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Khmer AI Slide Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
