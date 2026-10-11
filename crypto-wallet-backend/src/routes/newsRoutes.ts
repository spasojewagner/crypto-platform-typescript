// src/routes/newsRoutes.ts
// Crypto headlines from newsdata.io, fetched by the server so the API key isn't in the browser,
// and cached so every visitor of the home page doesn't spend a request from the daily quota.
import { Router } from 'express';
import axios from 'axios';
import NodeCache from 'node-cache';

const router = Router();
const cache = new NodeCache({ stdTTL: 15 * 60 });

type NewsItem = { title: string; link: string; pubDate: string };

router.get('/', async (_req, res) => {
  const cached = cache.get<NewsItem[]>('news');
  if (cached) {
    res.json({ results: cached });
    return;
  }

  const apiKey = process.env.NEWSDATA_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'News nisu podešene na serveru (NEWSDATA_API_KEY).' });
    return;
  }

  try {
    const { data } = await axios.get('https://newsdata.io/api/1/news', {
      params: { apikey: apiKey, category: 'business', language: 'en', q: 'crypto' },
      timeout: 15_000,
    });
    const results: NewsItem[] = (data?.results ?? []).map((item: NewsItem) => ({
      title: item.title,
      link: item.link,
      pubDate: item.pubDate,
    }));
    cache.set('news', results);
    res.json({ results });
  } catch (err) {
    const status = axios.isAxiosError(err) ? err.response?.status : undefined;
    console.error('newsdata.io request failed with status', status ?? 'unknown');
    res.status(502).json({ error: 'Vesti trenutno nisu dostupne.' });
  }
});

export default router;
