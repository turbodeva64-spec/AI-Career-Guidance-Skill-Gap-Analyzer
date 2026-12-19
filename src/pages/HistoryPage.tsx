import { Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { ActivityItem } from '../types';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'chat', label: 'Chat' },
  { key: 'topic', label: 'Topics' },
  { key: 'quiz', label: 'Quizzes' },
  { key: 'summary', label: 'Summaries' },
];

const TYPE_LABEL: Record<string, string> = {
  chat: 'AI Chat',
  topic: 'Topic Explainer',
  quiz: 'Quiz Attempt',
  summary: 'Document Summary',
};

function formatTimestamp(iso: string): string {
  const d = new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HistoryPage() {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const loadHistory = async (activeFilter: string, searchText: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.history.list(activeFilter, searchText);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load learning history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadHistory(filter, query);
    }, 180);
    return () => clearTimeout(timer);
  }, [filter, query]);

  const handleClear = async () => {
    try {
      await api.history.clear(filter);
      setConfirmClear(false);
      await loadHistory(filter, query);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear history.');
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          {/* Segmented filter tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === f.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <label htmlFor="history-search" className="sr-only">
                Search learning history
              </label>
              <input
                id="history-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search topics, subjects..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            {items.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-rose-700 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear {filter === 'all' ? 'all' : filter}</span>
              </button>
            )}

            {confirmClear && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => void handleClear()}
                  className="rounded-lg bg-rose-700 px-3 py-2 font-medium text-white hover:bg-rose-800"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-display text-base font-semibold text-slate-900">
              No matching records found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {query
                ? 'Try a different search keyword or switch the module filter.'
                : 'Your chats, topic guides, quiz attempts, and document summaries will be listed here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Activity</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-5 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{item.title}</p>
                      {item.summary && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{item.summary}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {TYPE_LABEL[item.type] || item.type}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">{item.subject}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {item.scorePercentage !== null ? `${item.scorePercentage}%` : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatTimestamp(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
