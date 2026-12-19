# System Architecture

## Overview

AI Smart Learning Assistant uses a clean single-service full-stack architecture running on Node.js 22:

- **Frontend (`src/`)**: React 19 single-page application bundled with Vite, styled with Tailwind CSS v4, animated with Framer Motion, and charted with Recharts.
- **Backend (`server.ts` & `server/`)**: Express REST API server handling authentication, validation (Zod), document upload extraction (Multer + `unpdf`), Gemini API calls (`@google/genai`), and SQLite persistence (`node:sqlite`).
- **Database (`data/learning_assistant.db`)**: Embedded SQLite database initialized automatically on server boot in WAL mode with foreign key constraints enabled.

## Directory Responsibilities

| Path | Responsibility |
| --- | --- |
| `src/pages/` | 12 screen modules (Landing, Auth, Dashboard, Chatbot, Explainer, Quiz, Summarizer, Recommendations, History, Profile, About) |
| `src/layouts/` | Responsive workspace shell (`AppShell.tsx`) with desktop sidebar and mobile drawer |
| `src/components/` | Reusable safe markdown renderer (`RichText.tsx`) and resilient image component (`ImageWithFallback.tsx`) |
| `src/context/` | Session authentication state (`AuthContext.tsx`) |
| `src/services/` | Typed fetch API client (`api.ts`) sending credentials and CSRF header |
| `server/routes/` | Express routers for authentication (`/api/auth/*`) and learning modules (`/api/*`) |
| `server/services/` | Server-side Google Gemini Interactions API wrapper (`gemini.ts`) |
| `server/middleware/` | Session authentication and CSRF origin check middleware (`auth.ts`) |
| `server/utils/` | Decoupled pure modules for analytics/scoring, document extraction, and cryptography, each with unit tests |

## Trust Boundaries & Security Controls

1. **API Credentials**: `GEMINI_API_KEY` is read strictly on the server inside `server/services/gemini.ts` and never sent to the browser bundle.
2. **Passwords & Sessions**: Passwords are hashed with `crypto.scryptSync` + per-user random salt and compared with `crypto.timingSafeEqual`. Session tokens are CSPRNG values hashed with SHA-256 before storage.
3. **Quiz Integrity**: Generated quiz answer keys (`correct_index`) and explanations remain stored in SQLite and are excluded from the client response until `POST /api/quiz/submit` completes.
4. **Per-User Data Isolation**: Every query on protected routes filters strictly by `req.user.id`.
5. **Safe Rendering**: AI markdown output is rendered via React elements in `src/components/RichText.tsx` without raw HTML injection.
