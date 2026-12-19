# REST API Reference

Base URL: `http://localhost:3000/api`

Protected endpoints require either the `aisla_session` `HttpOnly` cookie (with `X-Requested-With: XMLHttpRequest` on state-changing requests) or `Authorization: Bearer <token>`.

## Health

- `GET /api/health` — Public health check returning `{ ok: true, service: "ai-smart-learning-assistant" }`.

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create student account, hash password, issue session |
| `POST` | `/api/auth/login` | Public | Verify credentials, issue session cookie & bearer token |
| `POST` | `/api/auth/logout` | Required | Delete active session and clear cookie |
| `GET` | `/api/auth/session` | Public | Silent boot check returning `{ authenticated, user }` (`200 OK`) |
| `GET` | `/api/auth/me` | Required | Return authenticated student profile (`401` if unauthenticated) |
| `PUT` | `/api/auth/profile` | Required | Update name, academic level, institution, study goal, and subjects |
| `PUT` | `/api/auth/password` | Required | Change password and revoke other active sessions |

## Dashboard

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/stats` | Required | Aggregate counts, average quiz score, score trend, and module breakdown |
| `GET` | `/api/dashboard/activity?limit=8` | Required | Recent activity feed ordered by timestamp |

## AI Learning Chatbot

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/chat/sessions` | Required | List saved conversation threads for current user |
| `GET` | `/api/chat/history?sessionId=...` | Required | Fetch messages for a session (or recent history) |
| `POST` | `/api/chat` | Required | Send prompt with conversation context to Gemini and persist both turns |
| `DELETE` | `/api/chat/history?sessionId=...` | Required | Delete one conversation or clear all chat history |

## Topic Explainer

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/explain` | Required | Generate structured guide (`Beginner`, `Intermediate`, `Advanced`) and save |
| `GET` | `/api/explain/history` | Required | List saved topic explanations |
| `DELETE` | `/api/explain/:id` | Required | Delete a saved topic explanation |

## Quiz Generator

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/quiz/generate` | Required | Generate 3–15 MCQs; returns options only (answers withheld) |
| `POST` | `/api/quiz/submit` | Required | Grade attempt server-side, store scores, return explanations |
| `GET` | `/api/quiz/history` | Required | List completed quiz attempts |
| `GET` | `/api/quiz/:id` | Required | Fetch detailed quiz attempt review |

## Study Material Summarizer

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/summarizer/upload` | Required | Multipart upload (`file` field) for `.pdf`/`.txt` validation and text extraction (max 10 MB) |
| `POST` | `/api/summarizer/summarize` | Required | Generate structured summary, revision notes, and practice questions |
| `GET` | `/api/summarizer/history` | Required | List saved document summaries |
| `DELETE` | `/api/summarizer/:id` | Required | Delete a saved summary |

## Recommendations & Learning History

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/recommendations` | Required | Analyze quiz attempts and studied topics for weak areas and priorities |
| `GET` | `/api/history?type=all&q=...` | Required | Search and filter chronological learning records |
| `DELETE` | `/api/history?scope=all` | Required | Clear history for all modules or a single scope |
