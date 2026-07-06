// lib/api.ts
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export async function uploadCSV(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Upload failed');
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
        const text = await res.text();
        onError(`Server error: ${text}`);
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
              else if (currentEvent === 'error') onError(data.message);
            } catch {
              // ignore parse errors on partial chunks
            }
          }
        }
      }
    } catch (err: unknown) {
      if (!aborted) onError(err instanceof Error ? err.message : 'Stream error');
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
