// lib/api.ts
// API_BASE is empty string in browser (uses Next.js proxy rewrites → backend)
// Falls back to direct backend URL only for server-side calls or if env var set
export const API_BASE = typeof window !== 'undefined'
  ? ''  // Browser: use relative /api/* paths (proxied by Next.js → no CORS)
  : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000');

export async function uploadCSV(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    let errMsg = 'Upload failed';
    try {
      const err = await res.json();
      errMsg = err.error || errMsg;
    } catch {
      errMsg = `Upload failed (HTTP ${res.status})`;
    }
    throw new Error(errMsg);
  }

  return res.json();
}

export function streamImport(
  headers: string[],
  rows: Record<string, string>[],
  onProgress: (data: import('@/store/importSlice').ProgressEvent) => void,
  onComplete: (data: {
    parsed: import('@/store/importSlice').CRMRecord[];
    skipped: import('@/store/importSlice').SkippedRecord[];
    totalImported: number;
    totalSkipped: number;
    mode: 'gemini-ai' | 'demo';
  }) => void,
  onError: (msg: string) => void
): () => void {
  let aborted = false;

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headers, rows }),
      });

      if (!res.ok || !res.body) {
        let text = '';
        try { text = await res.text(); } catch { /* ignore */ }
        onError(`Server error (${res.status}): ${text || 'No response body'}`);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!aborted) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        let currentEvent = '';
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (currentEvent === 'progress') onProgress(data);
              else if (currentEvent === 'complete') onComplete(data);
              else if (currentEvent === 'error') onError(data.message || 'Unknown error');
            } catch {
              // ignore partial chunk parse errors
            }
          }
        }
      }
    } catch (err: unknown) {
      if (!aborted) {
        onError(err instanceof Error ? err.message : 'Network error — is the backend running?');
      }
    }
  })();

  return () => {
    aborted = true;
  };
}

export function downloadCSV(records: Record<string, string>[], filename: string) {
  if (records.length === 0) return;
  const headers = Object.keys(records[0]);
  const rows = records.map((r) =>
    headers
      .map((h) => {
        const val = (r[h] || '').toString().replace(/"/g, '""');
        return `"${val}"`;
      })
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
