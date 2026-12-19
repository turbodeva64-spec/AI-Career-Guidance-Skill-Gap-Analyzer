import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useAuth } from '../context/AuthContext';
import type { PageRoute } from '../types';

interface AuthPageProps {
  mode: 'login' | 'register';
  onNavigate: (route: PageRoute) => void;
}

const AUTH_IMAGE = '/src/assets/images/auth_study_editorial_1797679252203.jpg';

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const { login, register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [academicLevel, setAcademicLevel] = useState('Undergraduate');
  const [institution, setInstitution] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (isRegister) {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({
          fullName: fullName.trim(),
          email: trimmedEmail,
          password,
          academicLevel,
          institution: institution.trim(),
        });
      } else {
        await login(trimmedEmail, password);
      }
      onNavigate('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-12">
      {/* Form Column */}
      <div className="flex flex-col justify-between px-6 py-6 sm:px-10 lg:col-span-6 lg:px-16 lg:py-8">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to home</span>
          </button>
          <span className="font-display text-sm font-bold text-slate-900">
            AI Smart Learning
          </span>
        </div>

        <div className="mx-auto my-6 w-full max-w-md">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            {isRegister ? 'Create your student account' : 'Sign in to your workspace'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isRegister
              ? 'All conversations, quiz attempts, and saved notes are stored privately under your account.'
              : 'Enter your registered email and password to access your study dashboard.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-6 space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="full-name" className="block text-sm font-medium text-slate-700">
                  Full name
                </label>
                <input
                  id="full-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Nair"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            {isRegister && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="academic-level" className="block text-sm font-medium text-slate-700">
                    Academic level
                  </label>
                  <select
                    id="academic-level"
                    value={academicLevel}
                    onChange={(e) => setAcademicLevel(e.target.value)}
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="High School">High School</option>
                    <option value="Undergraduate">Undergraduate</option>
                    <option value="Postgraduate">Postgraduate</option>
                    <option value="Self-Learner">Self-Learner</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="institution" className="block text-sm font-medium text-slate-700">
                    Institution (optional)
                  </label>
                  <input
                    id="institution"
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="College or school"
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? 'Minimum 8 characters' : 'Enter your password'}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {isRegister && (
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-700">
                  Confirm password
                </label>
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-60"
            >
              {submitting
                ? isRegister
                  ? 'Creating account...'
                  : 'Signing in...'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {isRegister ? 'Already have an account? ' : "Don't have an account yet? "}
            <button
              type="button"
              onClick={() => {
                setError('');
                onNavigate(isRegister ? 'login' : 'register');
              }}
              className="font-medium text-indigo-700 hover:text-indigo-800"
            >
              {isRegister ? 'Sign in' : 'Create one'}
            </button>
          </p>
        </div>

        <p className="text-xs text-slate-500">
          UN SDG 4 · Quality Education · Passwords hashed with salted scrypt
        </p>
      </div>

      {/* Editorial Image Column */}
      <div className="relative hidden overflow-hidden bg-slate-900 lg:sticky lg:top-0 lg:col-span-6 lg:block lg:h-screen">
        <ImageWithFallback
          src={AUTH_IMAGE}
          alt="Serene contemporary university library atrium bathed in daylight"
          className="h-full w-full object-cover"
          fallbackLabel="University Study Atrium"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
        <div className="absolute right-10 bottom-10 left-10 text-white">
          <p className="font-display text-xl font-semibold leading-snug">
            Focused revision built on your actual coursework and quiz performance.
          </p>
          <p className="mt-2 text-sm text-slate-200">
            Ask questions, review structured explanations, summarize uploaded PDFs, and track mastery over time.
          </p>
        </div>
      </div>
    </div>
  );
}
