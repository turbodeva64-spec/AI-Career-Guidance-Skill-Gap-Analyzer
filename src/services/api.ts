import type {
  ActivityItem,
  ChatMessage,
  ChatSession,
  DashboardStats,
  ExtractedUpload,
  QuizGeneratedResponse,
  QuizHistoryItem,
  QuizSubmitResponse,
  RecommendationsResponse,
  SummaryRecord,
  TopicRecord,
  User,
} from '../types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');

  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status, typeof data?.code === 'string' ? data.code : undefined);
  }

  return data as T;
}

export const api = {
  auth: {
    register: (payload: {
      fullName: string;
      email: string;
      password: string;
      academicLevel: string;
      institution: string;
    }) =>
      request<{ user: User; token: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string }) =>
      request<{ user: User; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    logout: () =>
      request<{ ok: boolean }>('/api/auth/logout', {
        method: 'POST',
      }),
    me: () => request<{ user: User }>('/api/auth/me'),
    session: () => request<{ authenticated: boolean; user: User | null }>('/api/auth/session'),
    updateProfile: (payload: {
      fullName: string;
      academicLevel: string;
      institution: string;
      studyGoal: string;
      targetSubjects: string[];
    }) =>
      request<{ user: User }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    changePassword: (payload: { currentPassword: string; newPassword: string }) =>
      request<{ ok: boolean }>('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },

  dashboard: {
    stats: () => request<DashboardStats>('/api/dashboard/stats'),
    activity: (limit = 8) => request<{ items: ActivityItem[] }>(`/api/dashboard/activity?limit=${limit}`),
  },

  chat: {
    sessions: () => request<{ sessions: ChatSession[] }>('/api/chat/sessions'),
    history: (sessionId?: string) =>
      request<{ sessionId?: string; title?: string; messages: ChatMessage[] }>(
        sessionId ? `/api/chat/history?sessionId=${encodeURIComponent(sessionId)}` : '/api/chat/history'
      ),
    send: (message: string, sessionId?: string) =>
      request<{
        sessionId: string;
        title: string;
        userMessage: ChatMessage;
        assistantMessage: ChatMessage;
      }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ message, sessionId }),
      }),
    clear: (sessionId?: string) =>
      request<{ ok: boolean }>(
        sessionId ? `/api/chat/history?sessionId=${encodeURIComponent(sessionId)}` : '/api/chat/history',
        { method: 'DELETE' }
      ),
  },

  explainer: {
    generate: (payload: { topic: string; subject: string; level: 'Beginner' | 'Intermediate' | 'Advanced' }) =>
      request<TopicRecord>('/api/explain', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    history: () => request<{ items: TopicRecord[] }>('/api/explain/history'),
    remove: (id: string) => request<{ ok: boolean }>(`/api/explain/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },

  quiz: {
    generate: (payload: {
      subject: string;
      topic: string;
      difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
      questionCount: number;
    }) =>
      request<QuizGeneratedResponse>('/api/quiz/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    submit: (payload: {
      attemptId: string;
      answers: Array<{ questionId: string; selectedIndex: number | null }>;
    }) =>
      request<QuizSubmitResponse>('/api/quiz/submit', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    history: () => request<{ items: QuizHistoryItem[] }>('/api/quiz/history'),
    get: (id: string) => request<QuizSubmitResponse>(`/api/quiz/${encodeURIComponent(id)}`),
  },

  summarizer: {
    upload: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<ExtractedUpload>('/api/summarizer/upload', {
        method: 'POST',
        body: formData,
      });
    },
    summarize: (payload: { fileName: string; fileType: string; text: string }) =>
      request<SummaryRecord>('/api/summarizer/summarize', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    history: () => request<{ items: SummaryRecord[] }>('/api/summarizer/history'),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/api/summarizer/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },

  recommendations: {
    get: () => request<RecommendationsResponse>('/api/recommendations'),
  },

  history: {
    list: (type = 'all', q = '') => {
      const params = new URLSearchParams();
      if (type && type !== 'all') params.set('type', type);
      if (q.trim()) params.set('q', q.trim());
      const qs = params.toString();
      return request<{ items: ActivityItem[] }>(`/api/history${qs ? `?${qs}` : ''}`);
    },
    clear: (scope = 'all') =>
      request<{ ok: boolean }>(`/api/history?scope=${encodeURIComponent(scope)}`, {
        method: 'DELETE',
      }),
  },
};
