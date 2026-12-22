/**
 * URL fetch service — goes through the local /api/fetch-url proxy (CORS-safe),
 * and NEVER silently pretends an inaccessible page was processed (Section 7B).
 */

export interface UrlFetchResult {
  ok: boolean;
  kind?: 'html' | 'pdf';
  url?: string;
  title?: string | null;
  text?: string;
  status: string;
  message?: string;
}

export async function fetchUrlContent(url: string): Promise<UrlFetchResult> {
  try {
    const res = await fetch('/api/fetch-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (!res.ok) {
      return { ok: false, status: 'proxy-error', message: 'The local link proxy failed. Try again or paste the text manually.' };
    }
    return (await res.json()) as UrlFetchResult;
  } catch {
    return {
      ok: false,
      status: 'network',
      message: 'The request could not leave this machine. Check the link, or paste the article text manually.',
    };
  }
}
