// routes/importRoute.js
import express from 'express';
import { chunkArray } from '../services/csvService.js';
import { processWithAI, isAIAvailable } from '../services/aiService.js';

const router = express.Router();
const BATCH_SIZE = 20; // lowered from 30 — smaller batches = less MAX_TOKENS truncation risk

/**
 * POST /api/import
 * Accepts { headers, rows } and streams progress via Server-Sent Events.
 * Requires GEMINI_API_KEY — no rule-based fallback.
 */
router.post('/', async (req, res) => {
  const { headers, rows } = req.body;

  if (!headers || !rows || !Array.isArray(rows)) {
    return res.status(400).json({ error: 'Invalid request body. Expected { headers, rows }' });
  }

  // Set up SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const send = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  // Require Gemini API key — no demo/rule-based fallback allowed
  if (!isAIAvailable()) {
    send('error', { message: 'GEMINI_API_KEY is required. Set it in backend/.env and restart the server.' });
    res.end();
    return;
  }

  try {
    const allParsed = [];
    const allSkipped = [];
    const batches = chunkArray(rows, BATCH_SIZE);
    let failedBatches = 0;

    send('progress', {
      message: `🚀 Starting AI extraction with Gemini... ${batches.length} batch(es) to process`,
      batch: 0,
      totalBatches: batches.length,
      percent: 5,
    });

    for (let i = 0; i < batches.length; i++) {
      send('progress', {
        message: `🤖 Processing batch ${i + 1}/${batches.length} with Gemini AI...`,
        batch: i + 1,
        totalBatches: batches.length,
        percent: Math.round(((i + 0.5) / batches.length) * 85) + 5,
      });

      try {
        const result = await processWithAI(headers, batches[i]);

        allParsed.push(...result.parsed);
        allSkipped.push(...result.skipped);

        send('progress', {
          message: `✅ Batch ${i + 1}/${batches.length} complete — ${result.parsed.length} leads extracted, ${result.skipped.length} skipped`,
          batch: i + 1,
          totalBatches: batches.length,
          percent: Math.round(((i + 1) / batches.length) * 85) + 5,
        });
      } catch (batchErr) {
        // Isolate the failure to this batch only — don't kill the whole import.
        failedBatches++;
        console.error(`Batch ${i + 1} failed:`, batchErr.message);

        allSkipped.push(
          ...batches[i].map((row) => ({
            original: row,
            reason: `AI processing failed: ${batchErr.message.slice(0, 150)}`,
          }))
        );

        send('progress', {
          message: `⚠️ Batch ${i + 1}/${batches.length} failed (${batchErr.message.slice(0, 100)}), marked as skipped and continuing...`,
          batch: i + 1,
          totalBatches: batches.length,
          percent: Math.round(((i + 1) / batches.length) * 85) + 5,
        });
      }
    }

    send('progress', {
      message: `🎉 Import complete! ${allParsed.length} leads imported, ${allSkipped.length} skipped${failedBatches ? ` (${failedBatches} batch(es) failed AI processing)` : ''}.`,
      batch: -1,
      totalBatches: -1,
      percent: 100,
    });

    send('complete', {
      parsed: allParsed,
      skipped: allSkipped,
      totalImported: allParsed.length,
      totalSkipped: allSkipped.length,
      failedBatches,
      mode: 'gemini-ai',
    });

    res.end();
  } catch (err) {
    // Only truly unexpected errors (e.g. malformed request handling) reach here now
    console.error('Import error:', err);
    send('error', { message: err.message || 'Unknown server error' });
    res.end();
  }
});

export default router;