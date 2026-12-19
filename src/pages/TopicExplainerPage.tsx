import { Check, Copy, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../services/api';
import type { TopicRecord } from '../types';

type Level = 'Beginner' | 'Intermediate' | 'Advanced';

const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced'];

function formatTopicForCopy(record: TopicRecord): string {
  const c = record.content;
  const sections = [
    `${record.topic} (${record.subject} - ${record.level})`,
    '',
    'OVERVIEW',
    c.overview,
    '',
    'DETAILED EXPLANATION',
    c.detailedExplanation,
    '',
    'IMPORTANT CONCEPTS',
    ...c.importantConcepts.map((item) => `- ${item.title}: ${item.description}`),
    '',
    'PRACTICAL EXAMPLES',
    ...c.practicalExamples.map((item) => `- ${item.title}: ${item.explanation}`),
    '',
    'KEY TAKEAWAYS',
    ...c.keyTakeaways.map((t) => `- ${t}`),
    '',
    'REVISION NOTES',
    ...c.revisionNotes.map((n) => `- ${n}`),
    '',
    'FAQS',
    ...c.faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`),
  ];
  return sections.join('\n');
}

export function TopicExplainerPage() {
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState<Level>('Intermediate');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeRecord, setActiveRecord] = useState<TopicRecord | null>(null);
  const [savedTopics, setSavedTopics] = useState<TopicRecord[]>([]);
  const [copied, setCopied] = useState(false);

  const loadHistory = async () => {
    try {
      const res = await api.explainer.history();
      setSavedTopics(res.items);
      if (!activeRecord && res.items.length > 0) {
        setActiveRecord(res.items[0]);
      }
    } catch {
      // Ignore silent load error
    }
  };

  useEffect(() => {
    void loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (topic.trim().length < 2) {
      setError('Please enter an academic topic to explain.');
      return;
    }

    setLoading(true);
    try {
      const record = await api.explainer.generate({
        topic: topic.trim(),
        subject: subject.trim() || 'General Studies',
        level,
      });
      setActiveRecord(record);
      setSavedTopics((prev) => [record, ...prev]);
      setTopic('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate topic explanation.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!activeRecord) return;
    try {
      await navigator.clipboard.writeText(formatTopicForCopy(activeRecord));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.explainer.remove(id);
      setSavedTopics((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (activeRecord?.id === id) {
          setActiveRecord(next[0] ?? null);
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete topic.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Request Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Generate a structured topic guide
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose your depth level. Each generated guide is saved automatically to your learning history.
        </p>

        <form onSubmit={(e) => void handleGenerate(e)} className="mt-5 grid gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="explainer-topic" className="block text-xs font-medium text-slate-700">
              Topic
            </label>
            <input
              id="explainer-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Dijkstra's Shortest Path Algorithm"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="explainer-subject" className="block text-xs font-medium text-slate-700">
              Subject
            </label>
            <input
              id="explainer-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Computer Science"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <span className="block text-xs font-medium text-slate-700">Explanation level</span>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`rounded-md px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    level === lvl
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 md:col-span-12">
            {error ? (
              <p role="alert" className="text-sm text-rose-700">
                {error}
              </p>
            ) : (
              <span className="text-xs text-slate-500">
                Includes overview, concepts, examples, takeaways, revision notes, and FAQs.
              </span>
            )}
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {loading ? 'Generating...' : 'Explain topic'}
            </button>
          </div>
        </form>
      </section>

      {/* Output + Saved Library */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-8">
          {activeRecord ? (
            <article className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {activeRecord.subject} · {activeRecord.level} level
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
                    {activeRecord.topic}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy guide'}</span>
                </button>
              </div>

              <div>
                <h4 className="font-display text-sm font-semibold text-slate-900">Overview</h4>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
                  {activeRecord.content.overview}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Detailed Explanation
                </h4>
                <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
                  {activeRecord.content.detailedExplanation}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Important Concepts
                </h4>
                <dl className="mt-3 divide-y divide-slate-100">
                  {activeRecord.content.importantConcepts.map((c, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0">
                      <dt className="text-sm font-semibold text-slate-900">{c.title}</dt>
                      <dd className="mt-1 text-sm leading-relaxed text-slate-600">
                        {c.description}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Practical Examples
                </h4>
                <div className="mt-3 space-y-3">
                  {activeRecord.content.practicalExamples.map((ex, idx) => (
                    <div key={idx} className="rounded-lg bg-slate-50 p-4">
                      <p className="text-sm font-semibold text-slate-900">{ex.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {ex.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-6 border-t border-slate-200 pt-5 sm:grid-cols-2">
                <div>
                  <h4 className="font-display text-sm font-semibold text-slate-900">
                    Key Takeaways
                  </h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
                    {activeRecord.content.keyTakeaways.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-display text-sm font-semibold text-slate-900">
                    Revision Notes
                  </h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
                    {activeRecord.content.revisionNotes.map((n, idx) => (
                      <li key={idx}>{n}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Frequently Asked Questions
                </h4>
                <div className="mt-3 space-y-3">
                  {activeRecord.content.faqs.map((faq, idx) => (
                    <div key={idx} className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
                      <p className="text-sm font-medium text-slate-900">{faq.question}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ) : (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <h3 className="font-display text-base font-semibold text-slate-900">
                No explanation selected yet
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Enter any academic topic above to generate and save a structured study guide tailored to your preferred difficulty level.
              </p>
            </div>
          )}
        </section>

        <aside className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 lg:h-fit">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Saved Topics ({savedTopics.length})
          </h3>
          {savedTopics.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Your generated explanations will appear here for quick revision.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {savedTopics.map((item) => {
                const active = activeRecord?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-start justify-between gap-2 py-2.5 ${
                      active ? 'text-indigo-800' : 'text-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveRecord(item)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className={`truncate text-sm font-medium ${active ? 'text-indigo-700' : 'text-slate-900'}`}>
                        {item.topic}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.subject} · {item.level}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      aria-label={`Delete topic ${item.topic}`}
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
