// src/routes/chatRoutes.ts
// The support chatbot. The browser sends the conversation here and the server calls Gemini,
// so the API key stays on the server instead of being shipped in the JavaScript bundle.
import { Router, Response } from 'express';
import axios from 'axios';
import rateLimit from 'express-rate-limit';
import { protectRoute, AuthRequest } from '../midleware/auth';

const router = Router();

const MAX_MESSAGES = 30;
const MAX_CHARS = 2000;

const SYSTEM_PROMPT =
  'You are the assistant of RAVEN, a paper trading app that uses live Binance prices and virtual money. ' +
  'Answer questions about trading and crypto concepts in a short, friendly way. Do not give personal investment advice.';

type ChatMessage = { role: 'user' | 'model'; text: string };

function parseMessages(body: unknown): ChatMessage[] | null {
  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) return null;
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'model')) return null;
    if (typeof m.text !== 'string' || !m.text.trim() || m.text.length > MAX_CHARS) return null;
  }
  return messages as ChatMessage[];
}

// 20 questions a minute per user is plenty for a person and stops a script from burning the quota.
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  keyGenerator: (req) => (req as AuthRequest).user?.id ?? 'anonymous',
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many messages. Try again in a minute.' },
});

router.post('/', protectRoute, limiter, async (req: AuthRequest, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'The assistant isn’t set up on this server.' });
    return;
  }

  const messages = parseMessages(req.body);
  if (!messages) {
    res.status(400).json({ error: `Send 1 to ${MAX_MESSAGES} messages of at most ${MAX_CHARS} characters each.` });
    return;
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  try {
    const { data } = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages.map(({ role, text }) => ({ role, parts: [{ text }] })),
      },
      { headers: { 'x-goog-api-key': apiKey }, timeout: 30_000 },
    );

    const text: string | undefined = data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? '')
      .join('')
      .trim();
    if (!text) {
      res.status(502).json({ error: 'The assistant had no answer. Try asking another way.' });
      return;
    }
    res.json({ text });
  } catch (err) {
    const status = axios.isAxiosError(err) ? err.response?.status : undefined;
    console.error('Gemini request failed with status', status ?? 'unknown');
    res.status(status === 429 ? 429 : 502).json({ error: 'The assistant isn’t available right now. Try again later.' });
  }
});

export default router;
