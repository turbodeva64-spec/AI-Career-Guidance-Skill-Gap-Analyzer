import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpenCheck,
  Compass,
  FileText,
  GraduationCap,
  History,
  MessageSquare,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import type { PageRoute } from '../types';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigate: (route: PageRoute) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_learning_workspace_1797679253978.jpg';
const SDG4_IMAGE = '/src/assets/images/sdg4_education_impact_1797679254083.jpg';

const MODULES = [
  {
    number: '01',
    title: 'AI Learning Chatbot',
    description:
      'Ask academic questions, explore step-by-step derivations, request code examples, and keep multi-turn conversations saved to your account.',
    icon: MessageSquare,
  },
  {
    number: '02',
    title: 'Topic Explainer',
    description:
      'Generate structured study guides calibrated to Beginner, Intermediate, or Advanced depth with concepts, examples, revision notes, and FAQs.',
    icon: BookOpenCheck,
  },
  {
    number: '03',
    title: 'Quiz Generator',
    description:
      'Build multiple-choice practice assessments across any subject and difficulty. Answers stay hidden until submission, with full explanations afterward.',
    icon: GraduationCap,
  },
  {
    number: '04',
    title: 'Study Material Summarizer',
    description:
      'Upload PDF or TXT notes for validated server-side extraction, executive summaries, chapter breakdowns, revision bullets, and practice prompts.',
    icon: FileText,
  },
  {
    number: '05',
    title: 'Study Recommendations',
    description:
      'Analyze your actual quiz attempts and studied topics to pinpoint weak areas, set revision priorities, and suggest your next study step.',
    icon: Compass,
  },
  {
    number: '06',
    title: 'Learning History',
    description:
      'Search and filter every conversation, explanation, quiz attempt, and document summary stored privately in your persistent SQLite workspace.',
    icon: History,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Create your student account',
    detail:
      'Register with your academic level and study focus. Every record is isolated per student inside the relational database.',
  },
  {
    step: '02',
    title: 'Study with focused AI modules',
    detail:
      'Ask tutor questions, unpack complex topics across three levels, upload PDF or TXT notes, and complete timed-style practice quizzes.',
  },
  {
    step: '03',
    title: 'Measure real progress over time',
    detail:
      'Your dashboard charts, score trends, and revision priorities update directly from stored quiz submissions and saved sessions.',
  },
];

export function LandingPage({ isAuthenticated, onNavigate }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Strict 3-zone top bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="font-display text-[17px] font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AI Smart Learning Assistant
          </button>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex" aria-label="Primary navigation">
            <a href="#features" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              How it Works
            </a>
            <a href="#sdg4" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              SDG 4
            </a>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              About
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'login')}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Sign in'}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col justify-center lg:col-span-6"
              >
                <p className="text-xs font-medium text-indigo-700">
                  Lenovo LEAP AICTE Internship · Milestone 8 Capstone · UN SDG 4
                </p>
                <h1 className="mt-4 font-display text-[clamp(2.1rem,3.3vw,2.95rem)] font-bold leading-[1.14] tracking-tight text-slate-900 [text-wrap:balance]">
                  A calm, structured workspace for independent academic learning.
                </h1>
                <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-slate-600">
                  Combine Gemini-powered tutoring, multi-level topic explanations, interactive quizzes, PDF note summarization, and database-backed study analytics inside one focused platform.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'register')}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 whitespace-nowrap"
                  >
                    <span>{isAuthenticated ? 'Go to Dashboard' : 'Create Student Account'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  {!isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                    >
                      Sign in
                    </button>
                  )}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-6"
              >
                <ImageWithFallback
                  src={HERO_IMAGE}
                  alt="Sunlit modern university study desk with laptop and open notebook"
                  className="h-full min-h-[280px] w-full object-cover lg:min-h-[380px]"
                  fallbackLabel="Academic Study Workspace"
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* Architecture & Features */}
        <section id="features" className="py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-slate-500">Integrated Learning Suite</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Six connected modules backed by real persistence.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                Every chat message, explained topic, quiz score, and document summary writes directly to your private SQLite workspace — no simulated dashboards or placeholder activity.
              </p>
            </div>

            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <article key={mod.number} className="flex flex-col bg-white p-7">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-medium text-slate-400 tabular-nums">
                        {mod.number}
                      </span>
                      <Icon className="h-5 w-5 text-indigo-700" strokeWidth={1.6} />
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold text-slate-900">
                      {mod.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {mod.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works + Workspace preview */}
        <section id="how-it-works" className="border-y border-slate-200 bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-slate-500">Workflow</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  Built around how students actually prepare for exams.
                </h2>
                <div className="mt-8 space-y-8 border-t border-slate-200 pt-8">
                  {WORKFLOW_STEPS.map((item) => (
                    <div key={item.step} className="flex gap-4">
                      <span className="font-mono text-sm font-semibold text-indigo-700 tabular-nums">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-900">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Clean structural UI preview representing the actual dashboard architecture */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6 lg:col-span-7">
                <div className="rounded-lg border border-slate-200 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                    <span className="font-display text-sm font-semibold text-slate-900">
                      Student Workspace Preview
                    </span>
                    <span className="text-xs text-slate-500">Live schema structure</span>
                  </div>
                  <div className="grid divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    <div className="p-5">
                      <p className="text-xs text-slate-500">Quiz Integrity</p>
                      <p className="mt-1.5 font-display text-base font-semibold text-slate-900">
                        Server-side grading
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Answers stay locked until submission, then scores write to SQLite.
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">Document Pipeline</p>
                      <p className="mt-1.5 font-display text-base font-semibold text-slate-900">
                        PDF & TXT validation
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Rejects empty, oversized, or unsupported uploads with clear feedback.
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">Data Isolation</p>
                      <p className="mt-1.5 font-display text-base font-semibold text-slate-900">
                        Private per account
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Salted scrypt passwords and protected REST endpoints for every learner.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-slate-200 px-5 py-4">
                    <p className="text-xs font-medium text-slate-500">Core Relational Tables</p>
                    <p className="mt-2 font-mono text-xs leading-relaxed text-slate-700">
                      users · sessions · chat_sessions · chat_history · topics_studied · quiz_attempts · quiz_questions · study_summaries · learning_activity
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SDG 4 Section */}
        <section id="sdg4" className="py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-6">
                <ImageWithFallback
                  src={SDG4_IMAGE}
                  alt="University students collaborating over laptops and textbooks in a bright campus library"
                  className="h-full min-h-[280px] w-full object-cover"
                  fallbackLabel="Quality Education (UN SDG 4)"
                />
              </div>

              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-medium text-indigo-700">
                  UN Sustainable Development Goal 4
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  Advancing equitable, inclusive quality education.
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
                  Many learners lack timely access to individualized academic mentoring and structured revision feedback. By adapting explanations across three proficiency levels and analyzing real assessment gaps, this capstone lowers barriers to effective self-paced study.
                </p>
                <dl className="mt-6 space-y-3 border-t border-slate-200 pt-6 text-sm">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
                    <dt className="w-36 shrink-0 font-medium text-slate-900">Adaptive Depth</dt>
                    <dd className="text-slate-600">Beginner, Intermediate, and Advanced explanations tailored to student readiness.</dd>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
                    <dt className="w-36 shrink-0 font-medium text-slate-900">Active Recall</dt>
                    <dd className="text-slate-600">Immediate post-submission feedback with clear pedagogical explanations.</dd>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
                    <dt className="w-36 shrink-0 font-medium text-slate-900">Transparent Data</dt>
                    <dd className="text-slate-600">Honest empty states and verifiable scores rather than fabricated progress indicators.</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-slate-200 bg-slate-900 text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center lg:px-8">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold tracking-tight">
                Start your structured study workspace.
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Create an account to begin asking questions, explaining topics, generating quizzes, and summarizing study materials.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'register')}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <span>{isAuthenticated ? 'Open Dashboard' : 'Get Started'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            AI Smart Learning Assistant · Lenovo LEAP AICTE Internship Milestone 8 Capstone
          </p>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-slate-900">
              About Project
            </button>
            <button type="button" onClick={() => onNavigate('login')} className="hover:text-slate-900">
              Sign in
            </button>
            <button type="button" onClick={() => onNavigate('register')} className="hover:text-slate-900">
              Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
