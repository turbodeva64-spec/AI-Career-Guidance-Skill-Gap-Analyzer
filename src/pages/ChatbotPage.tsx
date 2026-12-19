import { Check, Copy, Plus, Send, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { RichText } from '../components/RichText';
import { api } from '../services/api';
import type { ChatMessage, ChatSession } from '../types';

const STARTER_PROMPTS = [
  'Explain dynamic programming step by step with a simple example.',
  'Compare TCP and UDP for a computer networks exam.',
  'Walk through backpropagation using plain intuition and an example.',
  'How do database indexes improve query performance?',
];

export function ChatbotPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadSessions = async () => {
    try {
      const res = await api.chat.sessions();
      setSessions(res.sessions);
    } catch {
      // Quiet initial failure; surface on user actions
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    void loadSessions();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSelectSession = async (sessionId: string) => {
    setError('');
    setActiveSessionId(sessionId);
    try {
      const res = await api.chat.history(sessionId);
      setMessages(res.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load conversation.');
    }
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setError('');
    setInput('');
  };

  const handleSend = async (e?: FormEvent, overridePrompt?: string) => {
    e?.preventDefault();
    const text = (overridePrompt ?? input).trim();
    if (!text || sending) return;

    setError('');
    setSending(true);

    try {
      const res = await api.chat.send(text, activeSessionId ?? undefined);
      setActiveSessionId(res.sessionId);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      if (!overridePrompt) {
        setInput('');
      }
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive a response from the AI tutor.');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await api.chat.clear(sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        setMessages([]);
      }
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete conversation.');
    }
  };

  const handleClearAll = async () => {
    try {
      await api.chat.clear();
      setActiveSessionId(null);
      setMessages([]);
      setSessions([]);
      setConfirmClearAll(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear chat history.');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Chat Sessions Sidebar */}
      <aside className="flex flex-col rounded-xl border border-slate-200 bg-white lg:col-span-4 xl:col-span-3 lg:h-[calc(100vh-9rem)]">
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <h2 className="font-display text-sm font-semibold text-slate-900">Conversations</h2>
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {loadingSessions ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs leading-relaxed text-slate-500">
              No saved conversations yet. Ask your first academic question to start a thread.
            </p>
          ) : (
            <div className="space-y-1">
              {sessions.map((s) => {
                const active = s.id === activeSessionId;
                return (
                  <div
                    key={s.id}
                    className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                      active ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleSelectSession(s.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-medium text-slate-900">{s.title}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {s.messageCount} messages
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSession(s.id)}
                      aria-label={`Delete conversation ${s.title}`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {sessions.length > 0 && (
          <div className="border-t border-slate-200 p-3">
            {confirmClearAll ? (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-600">Clear all chats?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleClearAll()}
                    className="rounded bg-rose-700 px-2.5 py-1 font-medium text-white hover:bg-rose-800"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-700"
              >
                Clear conversation history
              </button>
            )}
          </div>
        )}
      </aside>

      {/* Main Chat Panel */}
      <section className="flex min-h-[540px] flex-col rounded-xl border border-slate-200 bg-white lg:col-span-8 xl:col-span-9 lg:h-[calc(100vh-9rem)]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              AI Learning Chatbot
            </h2>
            <p className="text-xs text-slate-500">
              Gemini-powered academic tutoring with saved multi-turn context
            </p>
          </div>
          {activeSessionId && (
            <button
              type="button"
              onClick={handleNewChat}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              New topic
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <h3 className="font-display text-xl font-semibold text-slate-900">
                What would you like to understand today?
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Ask conceptual questions, request step-by-step problem walkthroughs, or paste code for explanation.
              </p>
              <div className="mt-7 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleSend(undefined, prompt)}
                    disabled={sending}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-left text-xs leading-relaxed text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 disabled:opacity-60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-4 py-3 ${
                        isUser
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-900'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-4">
                        <span
                          className={`text-xs font-medium ${
                            isUser ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {isUser ? 'You' : 'AI Tutor'}
                        </span>
                        {!isUser && (
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                            aria-label="Copy AI response"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                          </button>
                        )}
                      </div>
                      {isUser ? (
                        <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                          {msg.content}
                        </p>
                      ) : (
                        <RichText content={msg.content} />
                      )}
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    Preparing step-by-step response...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {error && (
          <div role="alert" className="mx-5 mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSend(e)} className="border-t border-slate-200 p-4">
          <div className="flex items-end gap-3">
            <label htmlFor="chat-input" className="sr-only">
              Ask an academic question
            </label>
            <textarea
              id="chat-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Ask an academic question or follow up on the previous explanation..."
              className="flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-700 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:opacity-50 whitespace-nowrap shrink-0"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
