import {
  ArrowRight,
  BookOpenCheck,
  Compass,
  FileText,
  GraduationCap,
  MessageSquare,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { ActivityItem, DashboardStats, PageRoute, RecommendationsResponse } from '../types';

interface DashboardPageProps {
  onNavigate: (route: PageRoute) => void;
}

const ACTIVITY_LABELS: Record<string, string> = {
  chat: 'Chat',
  topic: 'Topic',
  quiz: 'Quiz',
  summary: 'Summary',
};

function formatDate(iso: string): string {
  const d = new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [recs, setRecs] = useState<RecommendationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [statsRes, activityRes, recsRes] = await Promise.all([
          api.dashboard.stats(),
          api.dashboard.activity(6),
          api.recommendations.get(),
        ]);
        if (!active) return;
        setStats(statsRes);
        setActivity(activityRes.items);
        setRecs(recsRes);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const breakdownData = [
    { name: 'Chat', count: stats?.activityBreakdown.find((b) => b.type === 'chat')?.count ?? 0 },
    { name: 'Topics', count: stats?.activityBreakdown.find((b) => b.type === 'topic')?.count ?? 0 },
    { name: 'Quizzes', count: stats?.activityBreakdown.find((b) => b.type === 'quiz')?.count ?? 0 },
    { name: 'Summaries', count: stats?.activityBreakdown.find((b) => b.type === 'summary')?.count ?? 0 },
  ];
  const hasAnyBreakdown = breakdownData.some((item) => item.count > 0);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-7" />
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-5" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.fullName.split(' ')[0] || 'Student'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {user?.studyGoal
              ? user.studyGoal
              : `${user?.academicLevel || 'Undergraduate'} workspace · Every figure below comes directly from your saved learning records.`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('chatbot')}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 whitespace-nowrap shrink-0"
        >
          <span>Ask AI Tutor</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* KPI Grid (actual DB counts only) */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Learning statistics">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Questions Asked</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {stats?.totalQuestions ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Saved tutor messages</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Quizzes Completed</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {stats?.totalQuizzesCompleted ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Submitted assessments</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {stats?.averageQuizScore !== null && stats?.averageQuizScore !== undefined
              ? `${stats.averageQuizScore}%`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats?.averageQuizScore !== null && stats?.averageQuizScore !== undefined
              ? 'Across completed quizzes'
              : 'Complete a quiz to calculate'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Topics Studied</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {stats?.topicsStudiedCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats?.documentsSummarizedCount ?? 0} documents summarized
          </p>
        </div>
      </section>

      {/* Quick Module Access */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { route: 'chatbot' as PageRoute, label: 'AI Chatbot', desc: 'Step-by-step Q&A', icon: MessageSquare },
          { route: 'explainer' as PageRoute, label: 'Topic Explainer', desc: '3 academic levels', icon: BookOpenCheck },
          { route: 'quiz' as PageRoute, label: 'Quiz Generator', desc: 'Test your recall', icon: GraduationCap },
          { route: 'summarizer' as PageRoute, label: 'Summarizer', desc: 'Upload PDF or TXT', icon: FileText },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <Icon className="h-5 w-5 shrink-0 text-indigo-700" strokeWidth={1.75} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                <p className="text-xs text-slate-500">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Charts */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Quiz Score Trend
              </h3>
              <p className="text-xs text-slate-500">Percentage score by completed quiz attempt</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="text-xs font-medium text-indigo-700 hover:text-indigo-800"
            >
              Start quiz
            </button>
          </div>

          {stats && stats.scoreTrend.length > 0 ? (
            <div className="mt-5 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.scoreTrend} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Score']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#4338ca"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#4338ca' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-5 flex h-60 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
              <GraduationCap className="h-7 w-7 text-slate-400" strokeWidth={1.5} />
              <p className="mt-3 text-sm font-medium text-slate-900">No quiz attempts yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Complete your first quiz to plot your real score progression over time.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Generate a quiz
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Activity Distribution
            </h3>
            <p className="text-xs text-slate-500">Logged actions across learning modules</p>
          </div>

          {hasAnyBreakdown ? (
            <div className="mt-5 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdownData} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="count" fill="#0f172a" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-5 flex h-60 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
              <Compass className="h-7 w-7 text-slate-400" strokeWidth={1.5} />
              <p className="mt-3 text-sm font-medium text-slate-900">No recorded activity yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Use the chatbot, topic explainer, quiz generator, or summarizer to populate your activity chart.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Recent Activity & Recommendations */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Learning Activity
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-indigo-700 hover:text-indigo-800"
            >
              View full history
            </button>
          </div>

          {activity.length > 0 ? (
            <div className="mt-4 divide-y divide-slate-200">
              {activity.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {ACTIVITY_LABELS[item.type] || item.type} · {item.subject} · {formatDate(item.createdAt)}
                    </p>
                  </div>
                  {item.scorePercentage !== null && (
                    <span className="shrink-0 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {item.scorePercentage}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm font-medium text-slate-900">Your activity timeline is empty</p>
              <p className="mt-1 text-xs text-slate-500">
                Completed sessions will appear here automatically with timestamps.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Study Recommendations
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="text-xs font-medium text-indigo-700 hover:text-indigo-800"
            >
              Open analysis
            </button>
          </div>

          {recs?.hasSufficientData ? (
            <div className="mt-4 space-y-4">
              {recs.nextStudyFocus && (
                <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 p-4">
                  <p className="text-xs font-medium text-indigo-800">Next Study Focus</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{recs.nextStudyFocus}</p>
                </div>
              )}
              <ul className="space-y-2.5 text-sm text-slate-600">
                {recs.suggestions.slice(0, 3).map((s, i) => (
                  <li key={i} className="leading-relaxed">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm font-medium text-slate-900">Insufficient data yet</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {recs?.minimumRequiredNote ||
                  'Complete a quiz or explain a topic so recommendations reflect your real performance.'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('explainer')}
                className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Explain a topic
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
