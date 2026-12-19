export type PageRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'chatbot'
  | 'explainer'
  | 'quiz'
  | 'summarizer'
  | 'recommendations'
  | 'history'
  | 'profile'
  | 'about';

export interface User {
  id: string;
  fullName: string;
  email: string;
  academicLevel: 'High School' | 'Undergraduate' | 'Postgraduate' | 'Self-Learner';
  institution: string;
  targetSubjects: string[];
  studyGoal: string;
  createdAt: string;
}

export interface ScoreTrendPoint {
  index: number;
  label: string;
  topic: string;
  subject: string;
  score: number;
  difficulty: string;
  date: string;
}

export interface ActivityBreakdownItem {
  type: 'chat' | 'topic' | 'quiz' | 'summary';
  count: number;
}

export interface DashboardStats {
  totalQuestions: number;
  totalQuizzesCompleted: number;
  averageQuizScore: number | null;
  topicsStudiedCount: number;
  documentsSummarizedCount: number;
  scoreTrend: ScoreTrendPoint[];
  activityBreakdown: ActivityBreakdownItem[];
}

export interface ActivityItem {
  id: string;
  type: 'chat' | 'topic' | 'quiz' | 'summary';
  title: string;
  subject: string;
  summary: string;
  referenceId: string | null;
  scorePercentage: number | null;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface TopicExplanationContent {
  overview: string;
  detailedExplanation: string;
  importantConcepts: Array<{ title: string; description: string }>;
  practicalExamples: Array<{ title: string; explanation: string }>;
  keyTakeaways: string[];
  revisionNotes: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export interface TopicRecord {
  id: string;
  topic: string;
  subject: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  content: TopicExplanationContent;
  createdAt: string;
}

export interface QuizQuestionClient {
  id: string;
  index: number;
  question: string;
  options: string[];
}

export interface QuizGeneratedResponse {
  attemptId: string;
  subject: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  totalQuestions: number;
  questions: QuizQuestionClient[];
}

export interface QuizReviewQuestion {
  id: string;
  index: number;
  question: string;
  options: string[];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizSubmitResponse {
  attemptId: string;
  subject: string;
  topic: string;
  difficulty: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercentage: number;
  feedback: string;
  review: QuizReviewQuestion[];
  completedAt?: string;
}

export interface QuizHistoryItem {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercentage: number;
  feedback: string;
  createdAt: string;
  completedAt: string;
}

export interface ExtractedUpload {
  fileName: string;
  fileType: string;
  pageCount: number | null;
  wordCount: number;
  charCount: number;
  preview: string;
  extractedText: string;
}

export interface StudySummaryContent {
  executiveSummary: string;
  importantPoints: string[];
  chapterSummaries: Array<{ heading: string; summary: string }>;
  revisionNotes: string[];
  practiceQuestions: Array<{ question: string; hint: string }>;
}

export interface SummaryRecord {
  id: string;
  fileName: string;
  fileType: string;
  wordCount: number;
  charCount: number;
  preview: string;
  summary: StudySummaryContent;
  createdAt: string;
}

export interface RecommendationsResponse {
  hasSufficientData: boolean;
  minimumRequiredNote: string | null;
  overallAverageScore: number | null;
  totalQuizzesAnalyzed: number;
  totalTopicsAnalyzed: number;
  weakTopics: Array<{
    topic: string;
    subject: string;
    averageScore: number;
    attempts: number;
    priority: 'High' | 'Medium' | 'Low';
    action: string;
  }>;
  strongTopics: Array<{
    topic: string;
    subject: string;
    averageScore: number;
    attempts: number;
  }>;
  untestedTopics: Array<{
    topic: string;
    subject: string;
    level: string;
  }>;
  suggestions: string[];
  nextStudyFocus: string | null;
}
