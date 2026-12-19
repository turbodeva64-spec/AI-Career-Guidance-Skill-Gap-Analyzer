import { FileText, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { api } from '../services/api';
import type { ExtractedUpload, SummaryRecord } from '../types';

export function SummarizerPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [error, setError] = useState('');
  const [uploaded, setUploaded] = useState<ExtractedUpload | null>(null);
  const [activeSummary, setActiveSummary] = useState<SummaryRecord | null>(null);
  const [history, setHistory] = useState<SummaryRecord[]>([]);

  const loadHistory = async () => {
    try {
      const res = await api.summarizer.history();
      setHistory(res.items);
      if (!activeSummary && res.items.length > 0) {
        setActiveSummary(res.items[0]);
      }
    } catch {
      // Ignore silent load error
    }
  };

  useEffect(() => {
    void loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processFile = async (file: File) => {
    setError('');
    setUploaded(null);

    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (ext !== '.pdf' && ext !== '.txt') {
      setError('Unsupported file format. Please upload a PDF (.pdf) or plain text (.txt) file.');
      return;
    }

    if (file.size === 0) {
      setError('The selected file is empty. Please choose a document containing readable text.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds the 10 MB maximum size limit.');
      return;
    }

    setUploading(true);
    try {
      const result = await api.summarizer.upload(file);
      setUploaded(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to extract text from this document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleSummarize = async () => {
    if (!uploaded) return;
    setError('');
    setSummarizing(true);
    try {
      const record = await api.summarizer.summarize({
        fileName: uploaded.fileName,
        fileType: uploaded.fileType,
        text: uploaded.extractedText,
      });
      setActiveSummary(record);
      setHistory((prev) => [record, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate summary.');
    } finally {
      setSummarizing(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.summarizer.remove(id);
      setHistory((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (activeSummary?.id === id) {
          setActiveSummary(next[0] ?? null);
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete summary.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Upload study material
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Supports text-selectable PDF (.pdf) and plain text (.txt) files up to 10 MB. Empty or scanned image-only PDFs are rejected clearly.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors ${
            dragging
              ? 'border-indigo-500 bg-indigo-50/50'
              : 'border-slate-300 bg-slate-50'
          }`}
        >
          <Upload className="h-7 w-7 text-slate-400" strokeWidth={1.5} />
          <p className="mt-3 text-sm font-medium text-slate-900">
            {uploading
              ? 'Extracting document text...'
              : 'Drag and drop a PDF or TXT file here'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Max size 10 MB</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            className="sr-only"
            aria-label="Upload PDF or TXT study material"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void processFile(file);
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Choose file
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {uploaded && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <FileText className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700" strokeWidth={1.6} />
                <div>
                  <p className="text-sm font-semibold text-slate-900">{uploaded.fileName}</p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                    {uploaded.fileType} · {uploaded.wordCount.toLocaleString()} words · {uploaded.charCount.toLocaleString()} chars
                    {uploaded.pageCount ? ` · ${uploaded.pageCount} page(s)` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSummarize()}
                disabled={summarizing}
                className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {summarizing ? 'Summarizing...' : 'Generate summary'}
              </button>
            </div>
            <p className="mt-3 line-clamp-3 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-600">
              {uploaded.preview}
            </p>
          </div>
        )}
      </section>

      {/* Summary View & History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-8">
          {activeSummary ? (
            <article className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
              <div className="border-b border-slate-200 pb-4">
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {activeSummary.fileType} · {activeSummary.wordCount.toLocaleString()} words
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                  {activeSummary.fileName}
                </h3>
              </div>

              <div>
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Executive Summary
                </h4>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
                  {activeSummary.summary.executiveSummary}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Important Points
                </h4>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
                  {activeSummary.summary.importantPoints.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Section Summaries
                </h4>
                <div className="mt-3 space-y-3">
                  {activeSummary.summary.chapterSummaries.map((ch, idx) => (
                    <div key={idx} className="rounded-lg bg-slate-50 p-4">
                      <p className="text-sm font-semibold text-slate-900">{ch.heading}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{ch.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Revision Notes
                </h4>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
                  {activeSummary.summary.revisionNotes.map((n, idx) => (
                    <li key={idx}>{n}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Practice Questions
                </h4>
                <div className="mt-3 space-y-3">
                  {activeSummary.summary.practiceQuestions.map((pq, idx) => (
                    <div key={idx} className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
                      <p className="text-sm font-medium text-slate-900">
                        {idx + 1}. {pq.question}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Hint: {pq.hint}</p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ) : (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <h3 className="font-display text-base font-semibold text-slate-900">
                No summaries yet
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Upload a PDF or TXT study document above to inspect extracted text and generate structured revision notes.
              </p>
            </div>
          )}
        </section>

        <aside className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 lg:h-fit">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Saved Summaries ({history.length})
          </h3>
          {history.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              Completed document summaries will appear here.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {history.map((item) => {
                const active = activeSummary?.id === item.id;
                return (
                  <div key={item.id} className="flex items-start justify-between gap-2 py-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveSummary(item)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className={`truncate text-sm font-medium ${active ? 'text-indigo-700' : 'text-slate-900'}`}>
                        {item.fileName}
                      </p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">
                        {item.fileType} · {item.wordCount.toLocaleString()} words
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      aria-label={`Delete summary ${item.fileName}`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
