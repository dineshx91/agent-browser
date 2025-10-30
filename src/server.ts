import express from 'express';
import cors from 'cors';
import { runAgent } from './agent/graph';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;

app.use(express.json({ limit: '1mb' }));
app.use(cors({ origin: true }));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/agent', async (req, res) => {
  try {
    const {
      query,
      k = 10,
      lang = 'en',
      max_attempts = 3,
      quality = 0.65,
    } = req.body || {};

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid "query"' });
    }

    const t0 = Date.now();
    const final = await runAgent(
      { userQuery: query, k: Number(k) || 10, lang: String(lang), maxAttempts: Number(max_attempts) || 3 },
      { qualityThreshold: Number(quality) || 0.65 }
    );
    const duration = Date.now() - t0;

    res.json({
      searchTerms: final.searchTerms,
      serp: final.serp,
      selectedUrls: final.selectedUrls,
      quality: final.quality,
      synthesis: final.synthesis,
      meta: { duration_ms: duration },
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Server error' });
  }
});

app.listen(PORT, () => {
  try { console.log(`Agent server listening on http://localhost:${PORT}`); } catch {}
});


