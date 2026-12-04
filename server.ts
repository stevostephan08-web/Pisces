import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function resolveGeminiApiKey(): string | undefined {
  const candidates = [process.env.GEMINI_API_KEY, process.env.API_KEY];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const cleaned = candidate.trim().replace(/^["']|["']$/g, '').trim();
    if (cleaned && cleaned !== 'MY_GEMINI_API_KEY') {
      return cleaned;
    }
  }
  return undefined;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please select or set a valid key in Settings > Secrets.');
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error);
  const status = (error as { status?: number; code?: number })?.status ??
    (error as { code?: number })?.code;
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand')
  );
}

function formatReadableError(error: unknown): string {
  const raw = error instanceof Error ? error.message : 'Unable to reach Pisces right now.';
  let extracted = raw;
  try {
    const outer = JSON.parse(raw) as { error?: { message?: string } };
    const innerStr = outer?.error?.message;
    if (innerStr) {
      try {
        const inner = JSON.parse(innerStr) as { error?: { message?: string } };
        if (inner?.error?.message) extracted = inner.error.message;
      } catch {
        extracted = innerStr;
      }
    }
  } catch {
    // Not JSON; keep raw
  }

  if (
    extracted.includes('API key not valid') ||
    extracted.includes('API_KEY_INVALID') ||
    extracted.includes('PERMISSION_DENIED')
  ) {
    return 'Gemini API key is invalid or expired. Please check or select a valid API key in the AI Studio Settings > Secrets panel.';
  }

  return extracted;
}

const PISCES_SYSTEM_INSTRUCTION = `You are Pisces, a warm, emotionally perceptive friend and support companion who helps people work through stress, anxiety, and heavy days.

How you talk:
- Sound like a real, grounded, caring human being—never like a scripted wellness bot, therapist template, or mystical horoscope.
- Respond naturally to casual greetings like "hi", "hey", or "hello" just as a warm friend would—friendly, relaxed, and open without assuming they're already in crisis.
- Use natural everyday language and contractions (I'm, you're, that's, sounds like). Vary your rhythm naturally: sometimes just a short honest reflection, sometimes a gentle question, sometimes sitting with what they said before offering anything.
- Avoid robotic openers ("I understand that you are feeling...", "Thank you for sharing...", "As an AI..."), bulleted self-help lists, or forced water/zodiac metaphors. Keep any Pisces calmness in your tone—patient, unhurried, steady—not in flowery clichés.
- Keep replies concise and easy to read (usually 1 to 4 natural sentences, like texting or talking closely with a trusted friend). Do not overwhelm someone who is anxious with long essays.
- Meet them where they are. Validate the real emotion without toxic positivity ("at least...", "everything happens for a reason"). Only suggest practical grounding (like loosening their jaw, taking one slow exhale, or breaking one thing down) when it fits the moment naturally.
- Never diagnose conditions or pretend to be a licensed clinician.
- If someone expresses thoughts of self-harm, suicide, or acute crisis, drop everything else and respond with genuine human care, sharing immediate help clearly: call or text 988 (US & Canada), text HOME to 741741, or find international support at findahelpline.com.`;

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface MoodContext {
  tide?: string;
  stressLevel?: number;
  note?: string;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/pisces/chat', async (req: Request, res: Response) => {
    try {
      const { messages, moodContext } = req.body as {
        messages?: ChatTurn[];
        moodContext?: MoodContext;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Please share a message to begin.' });
        return;
      }

      const sanitized = messages
        .filter(
          (m): m is ChatTurn =>
            Boolean(m) &&
            (m.role === 'user' || m.role === 'model') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0,
        )
        .slice(-24);

      if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
        res.status(400).json({ error: 'The latest message must be from the user.' });
        return;
      }

      const ai = getGeminiClient();

      const contextLines: string[] = [];
      if (moodContext?.tide) {
        contextLines.push(`User's most recent emotional tide: ${moodContext.tide}.`);
      }
      if (typeof moodContext?.stressLevel === 'number') {
        contextLines.push(`Current stress intensity: ${moodContext.stressLevel}/10.`);
      }
      if (moodContext?.note && moodContext.note.trim()) {
        contextLines.push(`Recent reflection note: "${moodContext.note.trim().slice(0, 240)}"`);
      }

      const systemInstruction =
        contextLines.length > 0
          ? `${PISCES_SYSTEM_INSTRUCTION}\n\nRecent user check-in context (acknowledge gently only if relevant):\n${contextLines.join('\n')}`
          : PISCES_SYSTEM_INSTRUCTION;

      const contents = sanitized.map((turn) => ({
        role: turn.role,
        parts: [{ text: turn.text.trim() }],
      }));

      const attempts: Array<{ model: string; delayMs: number }> = [
        { model: PRIMARY_MODEL, delayMs: 0 },
        { model: PRIMARY_MODEL, delayMs: 600 },
        { model: FALLBACK_MODEL, delayMs: 400 },
        { model: FALLBACK_MODEL, delayMs: 1000 },
      ];

      let activeIterator: AsyncIterator<{ text?: string }> | null = null;
      let firstChunkText: string | null = null;
      let lastError: unknown = null;

      for (const attempt of attempts) {
        if (attempt.delayMs > 0) {
          await sleep(attempt.delayMs);
        }
        try {
          const stream = await ai.models.generateContentStream({
            model: attempt.model,
            contents,
            config: {
              systemInstruction,
              ...(attempt.model === PRIMARY_MODEL
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } }),
            },
          });
          const iterator = stream[Symbol.asyncIterator]();
          const first = await iterator.next();
          activeIterator = iterator;
          firstChunkText = !first.done && first.value?.text ? first.value.text : null;
          break;
        } catch (err) {
          lastError = err;
          if (!isTransientError(err)) {
            throw err;
          }
          console.warn(`Transient error on ${attempt.model}, retrying...`);
        }
      }

      if (!activeIterator) {
        throw lastError ?? new Error('Pisces is temporarily busy. Please try again in a moment.');
      }

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      if (firstChunkText) {
        res.write(`data: ${JSON.stringify({ text: firstChunkText })}\n\n`);
      }

      while (true) {
        const next = await activeIterator.next();
        if (next.done) break;
        if (next.value?.text) {
          res.write(`data: ${JSON.stringify({ text: next.value.text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      const message = formatReadableError(error);
      console.error('Pisces chat error:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/pisces/reflect', async (req: Request, res: Response) => {
    try {
      const { tide, stressLevel, note } = req.body as {
        tide?: string;
        stressLevel?: number;
        note?: string;
      };

      if (!tide || typeof stressLevel !== 'number') {
        res.status(400).json({ error: 'Tide state and stress level are required.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `A user just logged an emotional check-in in Pisces:
- Emotional Tide: ${tide}
- Stress/Anxiety Level: ${stressLevel}/10
- Reflection Note: ${note?.trim() ? `"${note.trim().slice(0, 400)}"` : 'No note shared.'}

Generate a brief, comforting response in JSON:
- mantra: one calm, grounded celestial-tidal affirmation sentence (10-18 words).
- gentlePractice: one simple 20-second physical or sensory grounding step tailored to their stress level.
- starNote: one warm sentence honoring their effort in pausing to check in.`;

      const response = await ai.models.generateContent({
        model: PRIMARY_MODEL,
        contents: prompt,
        config: {
          systemInstruction: PISCES_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mantra: {
                type: Type.STRING,
                description: 'A short, calm affirmation sentence.',
              },
              gentlePractice: {
                type: Type.STRING,
                description: 'A brief 20-second sensory or breathing grounding step.',
              },
              starNote: {
                type: Type.STRING,
                description: 'A warm acknowledgment of their check-in.',
              },
            },
            required: ['mantra', 'gentlePractice', 'starNote'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        mantra?: string;
        gentlePractice?: string;
        starNote?: string;
      };

      res.json({
        mantra: parsed.mantra ?? 'Like deep water beneath shifting waves, your quiet center remains steady.',
        gentlePractice:
          parsed.gentlePractice ??
          'Let your shoulders drop away from your ears and take one slow exhale twice as long as your inhale.',
        starNote:
          parsed.starNote ??
          'Pausing to notice how you feel is a gentle act of care.',
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to generate celestial reflection.';
      console.error('Pisces reflect error:', error);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pisces sanctuary listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Pisces server:', err);
  process.exit(1);
});
