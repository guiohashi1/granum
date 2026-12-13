import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'granum-api' });
  });

  app.post('/api/translate', async (req, res) => {
    try {
      const { texts, targetLang = 'en' } = req.body as {
        texts?: Record<string, string>;
        targetLang?: 'en' | 'es' | 'pt';
      };

      if (!texts || typeof texts !== 'object') {
        res.status(400).json({ error: 'Invalid texts payload' });
        return;
      }

      const entries = Object.entries(texts).filter(
        ([, value]) => typeof value === 'string' && value.trim().length > 0
      );

      if (entries.length === 0) {
        res.json({ translations: {} });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Translation service requires GEMINI_API_KEY configuration in Settings > Secrets.',
        });
        return;
      }

      const langLabel = targetLang === 'en' ? 'English' : targetLang === 'pt' ? 'Portuguese' : 'Spanish';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify(Object.fromEntries(entries)),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are a specialty coffee traceability translator. Translate each JSON string value accurately and naturally into ${langLabel}. ` +
            'Preserve domain terminology (wet-washed, honey, natural, parchment, elevation, cupping notes, roast profile). ' +
            'CRITICAL COMPLIANCE RULE: Never introduce the words "organic", "organico", "certified organic", "passport", or "pasaporte". ' +
            'Translate responsible farming practices accurately as "responsible stewardship" or "responsible agricultural management" without implying organic certification. ' +
            'Return a JSON array of objects with "key" and "translatedText" matching the exact input keys.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                translatedText: { type: Type.STRING },
              },
              required: ['key', 'translatedText'],
            },
          },
        },
      });

      const raw = (response.text ?? '[]').trim();
      const parsed = JSON.parse(raw) as Array<{ key: string; translatedText: string }>;
      const translations: Record<string, string> = {};
      for (const item of parsed) {
        if (item.key && typeof item.translatedText === 'string') {
          translations[item.key] = item.translatedText;
        }
      }

      res.json({ translations });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Translation failed';
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GRANUM server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
