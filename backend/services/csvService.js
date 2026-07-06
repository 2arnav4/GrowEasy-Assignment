// services/csvService.js
import csv from 'csv-parser';
import { Readable } from 'stream';

/**
 * Parses a CSV buffer into an array of row objects.
 * @param {Buffer} buffer
 * @returns {Promise<{ headers: string[], rows: object[] }>}
 */
export function parseCSV(buffer) {
  return new Promise((resolve, reject) => {
    const rows = [];
    let headers = [];

    const stream = Readable.from(buffer);
    stream
      .pipe(csv())
      .on('headers', (h) => {
        headers = h;
      })
      .on('data', (row) => {
        rows.push(row);
      })
      .on('end', () => resolve({ headers, rows }))
      .on('error', reject);
  });
}

/**
 * Splits an array into chunks of a given size.
 */
export function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}
