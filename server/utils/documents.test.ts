import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_UPLOAD_BYTES,
  computeTextMetrics,
  extractDocumentText,
  validateUploadedFile,
} from './documents';

test('validateUploadedFile accepts valid pdf and txt uploads', () => {
  assert.equal(validateUploadedFile('notes.pdf', 'application/pdf', 2048).valid, true);
  assert.equal(validateUploadedFile('lecture.txt', 'text/plain', 512).valid, true);
});

test('validateUploadedFile rejects unsupported extensions, empty files, and oversized uploads', () => {
  const exe = validateUploadedFile('virus.exe', 'application/octet-stream', 1000);
  assert.equal(exe.valid, false);

  const empty = validateUploadedFile('empty.txt', 'text/plain', 0);
  assert.equal(empty.valid, false);

  const big = validateUploadedFile('huge.pdf', 'application/pdf', MAX_UPLOAD_BYTES + 1);
  assert.equal(big.valid, false);

  const mismatch = validateUploadedFile('notes.txt', 'image/png', 1000);
  assert.equal(mismatch.valid, false);
});

test('extractDocumentText extracts readable TXT content and rejects empty text', async () => {
  const content = 'Database normalization reduces redundancy and improves data integrity across tables.';
  const result = await extractDocumentText(Buffer.from(content, 'utf-8'), '.txt');
  assert.equal(result.pageCount, 1);
  assert.ok(result.wordCount >= 10);
  assert.equal(result.text, content);

  await assert.rejects(
    async () => extractDocumentText(Buffer.from('   ', 'utf-8'), '.txt'),
    /empty|too little/i
  );
});

test('computeTextMetrics truncates preview cleanly while keeping full counts', () => {
  const longText = 'word '.repeat(200);
  const metrics = computeTextMetrics(longText);
  assert.equal(metrics.wordCount, 200);
  assert.ok(metrics.preview.endsWith('...'));
});
