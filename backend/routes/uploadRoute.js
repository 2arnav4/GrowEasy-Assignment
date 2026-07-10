// routes/uploadRoute.js
import express from 'express';
import multer from 'multer';
import { parseCSV } from '../services/csvService.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

/**
 * POST /api/upload
 * Accepts a CSV file, parses it, and returns headers + preview rows.
 * No AI processing happens here.
 */
function handleUpload(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
    return res.status(400).json({ error: err.message || 'File upload failed' });
  });
}

router.post('/', handleUpload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const ext = req.file.originalname.split('.').pop().toLowerCase();
  if (ext !== 'csv') {
    return res.status(400).json({ error: 'Only CSV files are supported' });
  }

  try {
    const { headers, rows } = await parseCSV(req.file.buffer);

    if (rows.length === 0) {
      return res.status(400).json({ error: 'CSV file is empty or has no data rows' });
    }

    return res.json({
      fileName: req.file.originalname,
      fileSize: req.file.size,
      totalRows: rows.length,
      headers,
      previewRows: rows.slice(0, 20),
      allRows: rows,
    });
  } catch (err) {
    console.error('CSV parse error:', err);
    return res.status(500).json({ error: 'Failed to parse CSV file' });
  }
});

export default router;