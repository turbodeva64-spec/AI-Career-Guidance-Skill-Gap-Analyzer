import { ArrowRight, Compass } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { PageRoute, RecommendationsResponse } from '../types';

interface RecommendationsPageProps {
  onNavigate: (route: PageRoute) => void;
}

const PRIORITY_STYLE: Record<'High' | 'Medium' | 'Low', string> = {
  High: 'text-rose-700',
  Medium: 'text-amber-700',
  Low: 'text-slate-700',
};

export function RecommendationsPage({ onNavigate }: RecommendationsPageProps) {
  const [data, setData] = useState<RecommendationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.recommendations.get();
        if (!active) return;
        setData(res);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to analyze study data.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        {error}
      </div>
    );
  }

  if (!data?.hasSufficientData) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <Compass className="mx-auto h-9 w-9 text-slate-400" strokeWidth={1.5} />
        <h2 className="mt-4 font-display text-xl font-semibold text-slate-900">
          Insufficient data for personalized recommendations
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
          {data?.minimumRequiredNote ||
            'Complete at least one quiz or study a topic in Topic Explainer so recommendations can be calculated strictly from your real learning history.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-800"
          >
            <span>Take a Quiz</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explainer')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Explain a Topic
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-500">Quizzes Analyzed</p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {data.totalQuizzesAnalyzed}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Topics Studied</p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {data.totalTopicsAnalyzed}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Overall Average Score</p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {data.overallAverageScore !== null ? `${data.overallAverageScore}%` : '—'}
          </p>
        </div>
      </section>

      {data.minimumRequiredNote && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {data.minimumRequiredNote}
        </div>
      )}

      {data.nextStudyFocus && (
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium text-indigo-800">Recommended Next Step</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              {data.nextStudyFocus}
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigate(data.weakTopics.length > 0 ? 'explainer' : 'quiz')
            }
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 whitespace-nowrap shrink-0"
          >
            <span>Start reviewing</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* Weak Topics / Revision Priorities */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="font-display text-base font-semibold text-slate-900">
          Revision Priorities
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Topics where your average quiz score is below 75%
        </p>

        {data.weakTopics.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            No weak topics flagged yet based on your completed quizzes.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Topic</th>
                  <th className="py-2.5 pr-4">Subject</th>
                  <th className="py-2.5 pr-4">Priority</th>
                  <th className="py-2.5 pr-4 text-right">Avg Score</th>
                  <th className="py-2.5">Suggested Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.weakTopics.map((wt, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{wt.topic}</td>
                    <td className="py-3 pr-4 text-slate-600">{wt.subject}</td>
                    <td className={`py-3 pr-4 font-medium ${PRIORITY_STYLE[wt.priority]}`}>
                      {wt.priority}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {wt.averageScore}%
                    </td>
                    <td className="py-3 text-slate-600">{wt.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Untested Studied Topics */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Studied Without a Quiz Yet
          </h3>
          {data.untestedTopics.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              All recently explained topics have a matching quiz attempt.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {data.untestedTopics.map((t, idx) => (
                <li key={idx} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{t.topic}</p>
                    <p className="text-xs text-slate-500">
                      {t.subject} · {t.level}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('quiz')}
                    className="text-xs font-medium text-indigo-700 hover:text-indigo-800 whitespace-nowrap"
                  >
                    Quiz topic
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Actionable Suggestions */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Improvement Suggestions
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            {data.suggestions.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ul>

          {data.strongTopics.length > 0 && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              <p className="text-xs font-medium text-slate-500">Strong Mastery Topics (≥ 75%)</p>
              <div className="mt-2 space-y-1.5 text-sm">
                {data.strongTopics.slice(0, 4).map((st, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2">
                    <span className="text-slate-800">
                      {st.topic} <span className="text-xs text-slate-500">· {st.subject}</span>
                    </span>
                    <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                      {st.averageScore}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
