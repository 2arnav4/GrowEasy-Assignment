// routes/importRoute.js
import express from 'express';
import { chunkArray } from '../services/csvService.js';
import { processWithAI, isAIAvailable } from '../services/aiService.js';
import { demoMapRows } from '../services/demoMapper.js';

const router = express.Router();
const BATCH_SIZE = 30;

/**
 * POST /api/import
 * Accepts { headers, rows } and streams progress via Server-Sent Events.
 * Uses AI if GEMINI_API_KEY is set, otherwise falls back to demo mapper.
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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const send = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const usingAI = isAIAvailable();

  try {
    const allParsed = [];
    const allSkipped = [];

    if (!usingAI) {
      // Demo mode: process everything at once with artificial batch-like progress
      send('progress', {
        message: '🤖 Demo Mode active (no API key). Using smart rule-based mapper...',
        batch: 0,
        totalBatches: 1,
        percent: 10,
      });

      await new Promise((r) => setTimeout(r, 500));

      const batches = chunkArray(rows, BATCH_SIZE);
      for (let i = 0; i < batches.length; i++) {
        const { parsed, skipped } = demoMapRows(headers, batches[i]);
        allParsed.push(...parsed);
        allSkipped.push(...skipped);
        const percent = Math.round(((i + 1) / batches.length) * 85) + 10;
        send('progress', {
          message: `✅ Processed batch ${i + 1}/${batches.length} (${parsed.length} leads extracted)`,
          batch: i + 1,
          totalBatches: batches.length,
          percent,
        });
        await new Promise((r) => setTimeout(r, 300));
      }
    } else {
      // AI mode: batch process with Gemini
      const batches = chunkArray(rows, BATCH_SIZE);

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

        let result;
        try {
          result = await processWithAI(headers, batches[i]);
        } catch (aiErr) {
          // Fallback to demo on AI error
          send('progress', {
            message: `⚠️ AI error on batch ${i + 1}: ${aiErr.message}. Falling back to rule-based mapper...`,
            batch: i + 1,
            totalBatches: batches.length,
            percent: Math.round(((i + 0.5) / batches.length) * 85) + 5,
          });
          result = demoMapRows(headers, batches[i]);
        }

        allParsed.push(...result.parsed);
        allSkipped.push(...result.skipped);

        send('progress', {
          message: `✅ Batch ${i + 1}/${batches.length} complete — ${result.parsed.length} leads extracted, ${result.skipped.length} skipped`,
          batch: i + 1,
          totalBatches: batches.length,
          percent: Math.round(((i + 1) / batches.length) * 85) + 5,
        });
      }
    }

    send('progress', {
      message: `🎉 Import complete! ${allParsed.length} leads imported, ${allSkipped.length} skipped.`,
      batch: -1,
      totalBatches: -1,
      percent: 100,
    });

    send('complete', {
      parsed: allParsed,
      skipped: allSkipped,
      totalImported: allParsed.length,
      totalSkipped: allSkipped.length,
      mode: usingAI ? 'gemini-ai' : 'demo',
    });

    res.end();
  } catch (err) {
    console.error('Import error:', err);
    send('error', { message: err.message || 'Unknown server error' });
    res.end();
  }
});

export default router;
