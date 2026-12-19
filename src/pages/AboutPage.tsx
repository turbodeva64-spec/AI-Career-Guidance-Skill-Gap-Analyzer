import { ArrowLeft } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import type { PageRoute } from '../types';

interface AboutPageProps {
  isAuthenticated: boolean;
  onNavigate: (route: PageRoute) => void;
}

const CAPSTONE_IMAGE = '/src/assets/images/capstone_research_desk_1797679250192.jpg';

const SCHEMA_TABLES = [
  { name: 'users', purpose: 'Student accounts, salted scrypt password hashes, academic level, and study goals.' },
  { name: 'sessions', purpose: 'Hashed opaque session tokens with expiry for authenticated REST API access.' },
  { name: 'chat_sessions & chat_history', purpose: 'Multi-turn tutor threads isolated per student with full conversation replay.' },
  { name: 'topics_studied', purpose: 'Structured Beginner, Intermediate, and Advanced topic guides saved as JSON.' },
  { name: 'quiz_attempts & quiz_questions', purpose: 'Server-locked answer keys, selected responses, scores, and post-submission explanations.' },
  { name: 'study_summaries', purpose: 'Extracted text metrics, previews, and structured summaries of PDF/TXT documents.' },
  { name: 'learning_activity', purpose: 'Unified chronological feed powering dashboard charts and searchable history.' },
];

export function AboutPage({ isAuthenticated, onNavigate }: AboutPageProps) {
  return (
    <div className={isAuthenticated ? 'space-y-6' : 'min-h-screen bg-slate-50'}>
      {!isAuthenticated && (
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to home</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Sign in
            </button>
          </div>
        </header>
      )}

      <div className={isAuthenticated ? 'space-y-6' : 'mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6 lg:px-8'}>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <ImageWithFallback
            src={CAPSTONE_IMAGE}
            alt="Minimalist engineering research desk with open grid notebook and dark navy hardcover book"
            className="h-56 w-full object-cover sm:h-64"
            fallbackLabel="Capstone Project Overview"
          />
          <div className="p-6 sm:p-8">
            <p className="text-xs font-medium text-indigo-700">
              Lenovo LEAP AICTE Internship · Milestone 8 Capstone Project
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              AI Smart Learning Assistant
            </h2>
            <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-slate-600">
              Designed in alignment with United Nations Sustainable Development Goal 4 (Quality Education), this full-stack web application helps students learn complex subjects through structured explanations, interactive quizzes, validated document summarization, conversational tutoring, and data-driven revision priorities.
            </p>
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Problem Statement
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Students preparing across technical and academic disciplines often struggle to obtain immediate, level-appropriate explanations, practice assessments with clear feedback, and concise revision summaries from lengthy course documents — especially when studying independently outside classroom hours.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Proposed Solution & SDG 4 Alignment
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              By unifying Gemini-powered tutoring with persistent SQLite learning records, every student receives accessible self-paced support grounded in their real quiz scores and studied topics — with zero fabricated statistics or placeholder AI outputs.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Technology Stack (Running Architecture)
          </h3>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div className="border-t border-slate-200 pt-3">
              <dt className="font-medium text-slate-900">Frontend</dt>
              <dd className="mt-1 text-slate-600">React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons</dd>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <dt className="font-medium text-slate-900">Backend & REST API</dt>
              <dd className="mt-1 text-slate-600">Node.js 22, Express, TypeScript, Zod validation, Multer file handling</dd>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <dt className="font-medium text-slate-900">AI & Document Processing</dt>
              <dd className="mt-1 text-slate-600">Google Gemini API (@google/genai Interactions API) & unpdf PDF/TXT text extraction</dd>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <dt className="font-medium text-slate-900">Database</dt>
              <dd className="mt-1 text-slate-600">SQLite (node:sqlite) with WAL mode, foreign keys, and parameterized queries</dd>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <dt className="font-medium text-slate-900">Security</dt>
              <dd className="mt-1 text-slate-600">Salted scrypt password hashing, hashed session tokens, HttpOnly partitioned cookies & server-side API key protection</dd>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <dt className="font-medium text-slate-900">Testing</dt>
              <dd className="mt-1 text-slate-600">Node built-in test runner for quiz scoring, recommendations, file validation, and hashing</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Relational Database Schema
          </h3>
          <div className="mt-4 divide-y divide-slate-100 text-sm">
            {SCHEMA_TABLES.map((t) => (
              <div key={t.name} className="grid gap-1 py-3 sm:grid-cols-12 sm:gap-4">
                <span className="font-mono text-xs font-medium text-indigo-800 sm:col-span-4">
                  {t.name}
                </span>
                <span className="text-slate-600 sm:col-span-8">{t.purpose}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
