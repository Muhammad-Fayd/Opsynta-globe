/**
 * PDF reader — client-side text extraction via pdf.js (Section 7C).
 *
 * Rules honoured here:
 *  - Ordinary PDFs: text extracted page by page, including basic table-ish
 *    lines (rows are joined so structured quotes survive).
 *  - Scanned / image-only PDFs: pdf.js returns no text — we clearly report
 *    that OCR is not available and ask for a text-based source or a manual
 *    summary, instead of inventing content.
 *  - The original file is never uploaded anywhere; it stays on the user's
 *    machine. We keep name/size/pages as the source reference.
 */

import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfExtraction {
  ok: boolean;
  text: string;
  pages: number;
  scanned: boolean;
  message?: string;
}

export async function extractPdfText(file: File, maxPages = 30): Promise<PdfExtraction> {
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
    try {
    const pages = Math.min(pdf.numPages, maxPages);
    const chunks: string[] = [];

    for (let p = 1; p <= pages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      let lastY: number | null = null;
      let line = '';
      const lines: string[] = [];

      for (const item of content.items as any[]) {
        if (!('str' in item)) continue;
        const y = Math.round(item.transform[5]);
        if (lastY !== null && Math.abs(y - lastY) > 2) {
          if (line.trim()) lines.push(line.trim());
          line = '';
        }
        line += item.str + (item.hasEOL ? ' ' : '');
        lastY = y;
      }
      if (line.trim()) lines.push(line.trim());

      if (lines.length) chunks.push(`--- Page ${p} ---\n${lines.join('\n')}`);
      try { (page as any).cleanup?.(); } catch { /* ignore */ }
    }

    const text = chunks.join('\n\n').trim();
    const totalChars = text.replace(/\s|---Page\s*\d+---/g, '').length;

    if (totalChars < 40) {
      return {
        ok: false,
        text: '',
        pages: pdf.numPages,
        scanned: true,
        message:
          `This PDF appears to be scanned or image-only (${pdf.numPages} page(s), almost no embedded text). ` +
          'OCR is not available in this prototype, so the file cannot be processed automatically. ' +
          'Please paste the relevant text or a short manual summary instead of the PDF.',
      };
    }
    if (pdf.numPages > maxPages) {
      return {
        ok: true,
        text,
        pages: pdf.numPages,
        scanned: false,
        message: `Processed the first ${maxPages} of ${pdf.numPages} pages. Submit additional pages as separate uploads if needed.`,
      };
    }
    return { ok: true, text, pages: pdf.numPages, scanned: false };
    } finally {
      try { await pdf.destroy(); } catch { /* ignore destroy errors */ }
    }
  } catch (err: any) {
    return {
      ok: false,
      text: '',
      pages: 0,
      scanned: false,
      message: `The PDF could not be read (${err?.message || 'unknown error'}). If it is encrypted or damaged, paste the relevant text manually.`,
    };
  }
}
