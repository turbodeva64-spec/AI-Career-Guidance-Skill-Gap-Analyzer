import path from 'node:path';
import { extractText, getDocumentProxy } from 'unpdf';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt']);

export interface FileValidationResult {
  valid: boolean;
  extension: string;
  error?: string;
}

export function validateUploadedFile(
  originalName: string,
  mimeType: string,
  sizeBytes: number
): FileValidationResult {
  const safeName = path.basename(originalName || '');
  const extension = path.extname(safeName).toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return {
      valid: false,
      extension,
      error: 'Unsupported file format. Please upload a PDF (.pdf) or plain text (.txt) document.',
    };
  }

  const allowedMimes =
    extension === '.pdf'
      ? new Set(['application/pdf', 'application/x-pdf', 'application/octet-stream'])
      : new Set(['text/plain', 'text/markdown', 'application/octet-stream']);

  if (mimeType && !allowedMimes.has(mimeType.toLowerCase())) {
    return {
      valid: false,
      extension,
      error: `Unexpected MIME type (${mimeType}) for ${extension} upload.`,
    };
  }

  if (sizeBytes <= 0) {
    return {
      valid: false,
      extension,
      error: 'The uploaded file is empty. Please choose a document containing readable text.',
    };
  }

  if (sizeBytes > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      extension,
      error: 'File exceeds the 10 MB maximum size limit.',
    };
  }

  return { valid: true, extension };
}

export function computeTextMetrics(text: string): {
  wordCount: number;
  charCount: number;
  preview: string;
} {
  const cleaned = text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  const words = cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
  const preview = cleaned.length > 600 ? `${cleaned.slice(0, 600).trim()}...` : cleaned;
  return {
    wordCount: words.length,
    charCount: cleaned.length,
    preview,
  };
}

export interface ExtractedDocumentResult {
  text: string;
  pageCount: number | null;
  wordCount: number;
  charCount: number;
  preview: string;
}

export async function extractDocumentText(
  buffer: Buffer,
  extension: string
): Promise<ExtractedDocumentResult> {
  if (extension === '.txt') {
    const raw = buffer.toString('utf-8').replace(/\0/g, '').trim();
    if (!raw || raw.length < 15) {
      throw new Error(
        'The uploaded text file is empty or contains too little readable text to summarize.'
      );
    }
    const metrics = computeTextMetrics(raw);
    return {
      text: raw,
      pageCount: 1,
      ...metrics,
    };
  }

  if (extension === '.pdf') {
    const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    let pdf;
    try {
      pdf = await getDocumentProxy(uint8);
    } catch {
      throw new Error(
        'Could not parse this PDF file. It may be corrupted or password-protected.'
      );
    }

    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    const cleaned = (typeof text === 'string' ? text : '').replace(/\0/g, '').trim();

    if (!cleaned || cleaned.length < 25) {
      throw new Error(
        'No extractable text was found in this PDF. Scanned image-based PDFs are not supported without OCR; please upload a text-selectable PDF or TXT file.'
      );
    }

    const metrics = computeTextMetrics(cleaned);
    return {
      text: cleaned,
      pageCount: totalPages ?? null,
      ...metrics,
    };
  }

  throw new Error('Unsupported file format. Only PDF and TXT files are accepted.');
}
