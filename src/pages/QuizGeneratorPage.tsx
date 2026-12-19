import { CheckCircle2, ChevronLeft, ChevronRight, XCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../services/api';
import type {
  QuizGeneratedResponse,
  QuizHistoryItem,
  QuizSubmitResponse,
} from '../types';

type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export function QuizGeneratorPage() {
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Intermediate');
  const [questionCount, setQuestionCount] = useState(5);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [activeQuiz, setActiveQuiz] = useState<QuizGeneratedResponse | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizSubmitResponse | null>(null);
  const [history, setHistory] = useState<QuizHistoryItem[]>([]);

  const loadHistory = async () => {
    try {
      const res = await api.quiz.history();
      setHistory(res.items);
    } catch {
      // Ignore silent load error
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (subject.trim().length < 2 || topic.trim().length < 2) {
      setError('Please enter both a subject and a topic.');
      return;
    }

    setGenerating(true);
    try {
      const quiz = await api.quiz.generate({
        subject: subject.trim(),
        topic: topic.trim(),
        difficulty,
        questionCount,
      });
      setActiveQuiz(quiz);
      setResult(null);
      setAnswers({});
      setCurrentIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate quiz questions.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeQuiz) return;
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        attemptId: activeQuiz.attemptId,
        answers: activeQuiz.questions.map((q) => ({
          questionId: q.id,
          selectedIndex: answers[q.id] !== undefined ? answers[q.id] : null,
        })),
      };
      const graded = await api.quiz.submit(payload);
      setResult(graded);
      setActiveQuiz(null);
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenHistoryItem = async (id: string) => {
    setError('');
    try {
      const details = await api.quiz.get(id);
      setResult(details);
      setActiveQuiz(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quiz details.');
    }
  };

  const currentQuestion = activeQuiz?.questions[currentIndex];
  const answeredCount = activeQuiz
    ? activeQuiz.questions.filter((q) => answers[q.id] !== undefined).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Generator Form */}
      {!activeQuiz && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Create a practice quiz
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Correct answers remain hidden on the server until you submit your attempt.
          </p>

          <form onSubmit={(e) => void handleGenerate(e)} className="mt-5 grid gap-4 md:grid-cols-12">
            <div className="md:col-span-3">
              <label htmlFor="quiz-subject" className="block text-xs font-medium text-slate-700">
                Subject
              </label>
              <input
                id="quiz-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Operating Systems"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="quiz-topic" className="block text-xs font-medium text-slate-700">
                Topic
              </label>
              <input
                id="quiz-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Deadlock Prevention"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="quiz-difficulty" className="block text-xs font-medium text-slate-700">
                Difficulty
              </label>
              <select
                id="quiz-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="quiz-count" className="block text-xs font-medium text-slate-700">
                Questions
              </label>
              <select
                id="quiz-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={8}>8</option>
                <option value={10}>10</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-4 md:col-span-12">
              {error ? (
                <p role="alert" className="text-sm text-rose-700">
                  {error}
                </p>
              ) : (
                <span className="text-xs text-slate-500">
                  4 options per question · Automatic scoring & review saved to database.
                </span>
              )}
              <button
                type="submit"
                disabled={generating}
                className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {generating ? 'Generating quiz...' : 'Start quiz'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Active Quiz Runner */}
      {activeQuiz && currentQuestion && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs text-slate-500">
                {activeQuiz.subject} · {activeQuiz.difficulty}
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                {activeQuiz.topic}
              </h3>
            </div>
            <p className="font-mono text-sm font-medium text-slate-600 tabular-nums">
              {answeredCount}/{activeQuiz.totalQuestions} answered
            </p>
          </div>

          {/* Progress bar */}
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-indigo-700 transition-all"
              style={{
                width: `${((currentIndex + 1) / activeQuiz.totalQuestions) * 100}%`,
              }}
            />
          </div>

          {/* Question navigation dots */}
          <div className="mt-4 flex flex-wrap gap-2">
            {activeQuiz.questions.map((q, idx) => {
              const answered = answers[q.id] !== undefined;
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to question ${idx + 1}`}
                  className={`h-9 w-9 rounded-lg border font-mono text-xs font-medium tabular-nums transition-colors ${
                    isCurrent
                      ? 'border-indigo-700 bg-indigo-700 text-white'
                      : answered
                        ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            <p className="text-xs font-medium text-slate-500 tabular-nums">
              Question {currentIndex + 1} of {activeQuiz.totalQuestions}
            </p>
            <h4 className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900">
              {currentQuestion.question}
            </h4>

            <div className="mt-5 space-y-2.5">
              {currentQuestion.options.map((option, optIdx) => {
                const selected = answers[currentQuestion.id] === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }))
                    }
                    className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                        selected
                          ? 'bg-indigo-700 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="leading-relaxed">{option}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 text-sm text-rose-700">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-2.5">
              {currentIndex < activeQuiz.totalQuestions - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(activeQuiz.totalQuestions - 1, prev + 1))
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={submitting}
                  className="rounded-lg bg-indigo-700 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit quiz'}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Results & Answer Review */}
      {result && !activeQuiz && (
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs text-slate-500">
                {result.subject} · {result.difficulty} · Completed Quiz Review
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-slate-900">
                {result.topic}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                {result.feedback}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-display text-4xl font-bold text-slate-900 tabular-nums">
                {result.scorePercentage}%
              </p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {result.correctAnswers} of {result.totalQuestions} correct
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {result.review.map((q) => (
              <div key={q.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {q.index + 1}. {q.question}
                  </p>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${
                      q.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {q.isCorrect ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    <span>{q.isCorrect ? 'Correct' : 'Incorrect'}</span>
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-sm">
                  {q.options.map((opt, idx) => {
                    const isAnswer = idx === q.correctIndex;
                    const isSelected = idx === q.selectedIndex;
                    return (
                      <div
                        key={idx}
                        className={`rounded-md px-3 py-2 ${
                          isAnswer
                            ? 'bg-emerald-50 font-medium text-emerald-900'
                            : isSelected
                              ? 'bg-rose-50 text-rose-900'
                              : 'text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}. {opt}
                        {isAnswer && <span className="ml-2 text-xs font-normal">(Correct answer)</span>}
                        {!isAnswer && isSelected && <span className="ml-2 text-xs font-normal">(Your answer)</span>}
                      </div>
                    );
                  })}
                </div>

                <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
                  <span className="font-semibold text-slate-900">Explanation: </span>
                  {q.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Attempt History */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="font-display text-base font-semibold text-slate-900">
          Past Quiz Attempts ({history.length})
        </h3>

        {history.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No completed quizzes recorded yet. Your graded attempts and scores will appear here.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Topic</th>
                  <th className="py-2.5 pr-4">Subject</th>
                  <th className="py-2.5 pr-4">Difficulty</th>
                  <th className="py-2.5 pr-4 text-right">Score</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-medium text-slate-900">{item.topic}</td>
                    <td className="py-3 pr-4 text-slate-600">{item.subject}</td>
                    <td className="py-3 pr-4 text-slate-600">{item.difficulty}</td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {item.scorePercentage}%
                      <span className="ml-1.5 text-xs font-normal text-slate-500">
                        ({item.correctAnswers}/{item.totalQuestions})
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleOpenHistoryItem(item.id)}
                        className="text-xs font-medium text-indigo-700 hover:text-indigo-800"
                      >
                        Review
                      </button>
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
