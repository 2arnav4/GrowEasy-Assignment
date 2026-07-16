// backend/index.js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import uploadRoute from './routes/uploadRoute.js';
import importRoute from './routes/importRoute.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Routes
app.use('/api/upload', uploadRoute);
app.use('/api/import', importRoute);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    mode: process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
      ? 'gemini-ai'
      : 'missing-api-key',
  });
});

app.listen(PORT, () => {
  const mode =
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
      ? 'Gemini AI mode'
      : 'Missing GEMINI_API_KEY';
  console.log(`LeadFlow Backend running on http://localhost:${PORT} [${mode}]`);
});

export default app;
