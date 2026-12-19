import { MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './layouts/AppShell';
import { AboutPage } from './pages/AboutPage';
import { AuthPage } from './pages/AuthPage';
import { ChatbotPage } from './pages/ChatbotPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import { ProfilePage } from './pages/ProfilePage';
import { QuizGeneratorPage } from './pages/QuizGeneratorPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { SummarizerPage } from './pages/SummarizerPage';
import { TopicExplainerPage } from './pages/TopicExplainerPage';
import type { PageRoute } from './types';

const ROUTE_PATHS: Record<PageRoute, string> = {
  landing: '/',
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  chatbot: '/chatbot',
  explainer: '/explainer',
  quiz: '/quiz',
  summarizer: '/summarizer',
  recommendations: '/recommendations',
  history: '/history',
  profile: '/profile',
  about: '/about',
};

const PATH_TO_ROUTE = new Map<string, PageRoute>(
  Object.entries(ROUTE_PATHS).map(([route, path]) => [path, route as PageRoute])
);

const PROTECTED_ROUTES = new Set<PageRoute>([
  'dashboard',
  'chatbot',
  'explainer',
  'quiz',
  'summarizer',
  'recommendations',
  'history',
  'profile',
]);

const PAGE_META: Record<PageRoute, { title: string; subtitle: string }> = {
  landing: { title: 'AI Smart Learning Assistant', subtitle: '' },
  login: { title: 'Sign in', subtitle: '' },
  register: { title: 'Register', subtitle: '' },
  dashboard: { title: 'Student Dashboard', subtitle: 'Overview of your actual learning progress and quiz performance' },
  chatbot: { title: 'AI Learning Chatbot', subtitle: 'Ask questions, walk through concepts, and save conversations' },
  explainer: { title: 'Topic Explainer', subtitle: 'Structured guides across Beginner, Intermediate, and Advanced levels' },
  quiz: { title: 'Quiz Generator', subtitle: 'Generate, take, and review practice assessments' },
  summarizer: { title: 'Study Material Summarizer', subtitle: 'Extract and summarize PDF or TXT study notes' },
  recommendations: { title: 'Study Recommendations', subtitle: 'Revision priorities derived from your real quiz and topic records' },
  history: { title: 'Learning History', subtitle: 'Search and filter every saved learning activity' },
  profile: { title: 'Profile & Settings', subtitle: 'Manage your student profile and account security' },
  about: { title: 'About Project', subtitle: 'Lenovo LEAP AICTE Internship Milestone 8 Capstone · UN SDG 4' },
};

function getInitialRoute(): PageRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_ROUTE.get(path) ?? 'landing';
}

function AppRouter() {
  const { user, loading } = useAuth();
  const [route, setRoute] = useState<PageRoute>(getInitialRoute);

  const navigate = useCallback((next: PageRoute) => {
    setRoute(next);
    const targetPath = ROUTE_PATHS[next];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Guard protected routes once auth check completes
  useEffect(() => {
    if (!loading && !user && PROTECTED_ROUTES.has(route)) {
      navigate('login');
    }
  }, [loading, user, route, navigate]);

  if (loading && PROTECTED_ROUTES.has(route)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading your workspace...
      </div>
    );
  }

  if (route === 'landing') {
    return <LandingPage isAuthenticated={Boolean(user)} onNavigate={navigate} />;
  }

  if (route === 'login' || route === 'register') {
    return <AuthPage mode={route} onNavigate={navigate} />;
  }

  if (route === 'about' && !user) {
    return <AboutPage isAuthenticated={false} onNavigate={navigate} />;
  }

  const activeRoute: PageRoute = user ? route : 'login';
  const meta = PAGE_META[activeRoute];

  return (
    <AppShell
      currentRoute={activeRoute}
      onNavigate={navigate}
      title={meta.title}
      subtitle={meta.subtitle}
    >
      {activeRoute === 'dashboard' && <DashboardPage onNavigate={navigate} />}
      {activeRoute === 'chatbot' && <ChatbotPage />}
      {activeRoute === 'explainer' && <TopicExplainerPage />}
      {activeRoute === 'quiz' && <QuizGeneratorPage />}
      {activeRoute === 'summarizer' && <SummarizerPage />}
      {activeRoute === 'recommendations' && <RecommendationsPage onNavigate={navigate} />}
      {activeRoute === 'history' && <HistoryPage />}
      {activeRoute === 'profile' && <ProfilePage />}
      {activeRoute === 'about' && <AboutPage isAuthenticated onNavigate={navigate} />}
    </AppShell>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </MotionConfig>
  );
}
